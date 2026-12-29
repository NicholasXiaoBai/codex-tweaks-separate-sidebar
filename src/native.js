import { projectSource, threadSource } from "./model.js";

export const scrollSelector = "[data-app-action-sidebar-scroll]";
export const sectionSelector = "[data-app-action-sidebar-section-heading]";
const projectSelector = "[data-app-action-sidebar-project-row], [data-sidebar-project-mode]";
const threadSelector = "[data-app-action-sidebar-thread-row], [data-app-action-sidebar-thread-kind], [data-sidebar-archive-chatgpt-id], [data-sidebar-archive-thread-id]";
const chatKey = "[data-sidebar-chatgpt-conversation-key]";
const listItem = '[role="listitem"]';
const container = "[data-sidebar-project-container-id]";
const excluded = "[data-sidebar-thread-drag-overlay], [data-plugin-contextual-navigation]";

export const watched = [
  "data-app-action-sidebar-scroll", "data-app-action-sidebar-section-heading",
  "data-app-action-sidebar-project-row", "data-app-action-sidebar-thread-row",
  "data-app-action-sidebar-section-collapsed", "data-app-action-sidebar-project-id", "data-sidebar-project-mode", "data-sidebar-project-kind",
  "data-sidebar-linked-project-id", "data-sidebar-project-cwd", "data-cwd",
  "data-app-action-sidebar-thread-kind", "data-app-action-sidebar-thread-id",
  "data-sidebar-chatgpt-conversation-key", "data-sidebar-archive-chatgpt-id",
  "data-sidebar-archive-thread-id", "data-sidebar-archive-key"
];

// Read only the row's metadata, never invoke handlers or subscribe to the app store.
// The alternate renderer may expose only DOM attributes.
function rowEntry(row, type) {
  const key = Object.keys(row).find(k => k.startsWith("__reactFiber$"));
  let fiber = key && row[key];
  const project = type === "project";
  const pattern = project ? /^(codex|chatgpt):project:/ : /^(codex:thread|chatgpt:conversation):/;
  let item = row.closest("[data-sidebar-archive-key]")?.dataset.sidebarArchiveKey;
  let fallback;
  for (let i = 0; fiber && i < 36; i++, fiber = fiber.return) {
    const props = fiber.memoizedProps ?? fiber.pendingProps;
    if (!props) continue;
    if (i && fiber.stateNode instanceof Element &&
        fiber.stateNode.matches(sectionSelector + (project ? "" : ", " + container))) break;
    if (project) {
      if (props.group?.projectId) return { group: props.group, source: "codex" };
      if (props.project?.source) return props.project;
      if (props.project?.gizmo) fallback = props;
    } else {
      for (const x of [props.item, props.thread, props.conversation, props.entry, props]) {
        if (x?.kind === "codex" || x?.kind === "chatgpt") return x;
      }
    }
    if (typeof props.item === "string" && pattern.test(props.item)) item = props.item;
    if (!pattern.test(item)) continue;
    const map = project ? props.projectByKey : props.conversationByKey;
    if (map instanceof Map && map.has(item)) return map.get(item);
  }
  return fallback ?? (pattern.test(item) ? { source: item.split(":")[0] } : {});
}

function projectInfo(row) {
  const data = row.dataset;
  const entry = rowEntry(row, "project");
  const source = data.sidebarProjectMode || entry.source;
  // The ChatGPT drop target also advertises project-kind=local. It is not a local link.
  const kind = data.sidebarProjectKind ?? (source === "chatgpt" ? undefined :
    row.closest(container)?.dataset.sidebarProjectKind ?? row.querySelector("[data-sidebar-project-kind]")?.dataset.sidebarProjectKind);
  return projectSource({
    ...entry, source,
    projectKind: kind ?? entry.projectKind,
    cwd: data.sidebarProjectCwd || data.cwd || entry.cwd,
    linkedLocalProjectId: data.sidebarLinkedProjectId || entry.linkedLocalProjectId
  });
}

function threadInfo(row) {
  const data = row.dataset;
  const kind = data.appActionSidebarThreadKind;
  if (kind === "codex" || kind === "chatgpt") return kind;
  const entry = rowEntry(row, "thread");
  if (entry.kind === "codex" || entry.kind === "chatgpt") return entry.kind;
  if (kind === "local" || data.sidebarArchiveThreadId) return "codex";
  if (data.sidebarArchiveChatgptId || row.closest(chatKey)) return threadSource(entry) || "chatgpt";
  return threadSource(entry);
}

// Use the smallest independently hideable wrapper. A thread must never hide its project.
export function collectRows(scroll) {
  const projects = [];
  const boxes = new Map();
  for (const row of scroll.querySelectorAll(projectSelector)) {
    if (row.closest(excluded) || row.parentElement.closest(projectSelector)) continue;
    let box = row.closest(listItem) ?? row.closest(container) ?? row;
    if (box.querySelectorAll(projectSelector).length > 1) box = row.closest(container) ?? row;
    const project = { row, box, source: projectInfo(row), hasChat: false };
    projects.push(project);
    boxes.set(box, project);
  }

  const threads = [];
  const rows = new Set(scroll.querySelectorAll(threadSelector));
  for (const trigger of scroll.querySelectorAll("[data-thread-title-trigger], [data-thread-title]")) {
    const row = trigger.closest(threadSelector) ?? trigger.closest('[data-sidebar-cycle-item], [role="button"], [role="listitem"]');
    if (row && !row.matches(projectSelector) && !boxes.has(row)) rows.add(row);
  }
  for (const item of scroll.querySelectorAll(chatKey)) {
    if (!item.querySelector(threadSelector + ", [data-thread-title-trigger], [data-thread-title]")) rows.add(item);
  }
  for (const row of rows) {
    if (row.closest(excluded) || row.parentElement.closest(threadSelector)) continue;
    const source = threadInfo(row);
    if (!source) continue;
    let box = row.closest(listItem) ?? row;
    if (boxes.has(box) || box.querySelector(projectSelector)) box = row;
    threads.push({ row, box, source });
    if (source === "chatgpt") {
      for (let el = row.parentElement; el && el !== scroll; el = el.parentElement) {
        const project = boxes.get(el);
        if (project) { project.hasChat = true; break; }
      }
    }
  }
  return { projects, threads };
}

// Avoid moving React-owned nodes. Apply CSS order only when each sibling is one project.
export function groupLayout(projects) {
  if (!projects.length) return null;
  let parent = projects[0].box.parentElement;
  while (parent && !projects.every(p => parent.contains(p.box))) parent = parent.parentElement;
  if (!parent || parent.matches(scrollSelector) || parent.closest('[data-app-action-sidebar-section-collapsed="true"]')) return null;
  // Do not reorder the native title or its menu if the section is also the row parent.
  if (parent.matches(sectionSelector) && parent.querySelector("[data-app-action-sidebar-section-toggle]")) return null;
  const slots = new Set();
  for (const p of projects) {
    let slot = p.box;
    while (slot.parentElement !== parent) slot = slot.parentElement;
    if (slots.has(slot)) return null;
    slots.add(slot);
    p.slot = slot;
  }
  return parent;
}
