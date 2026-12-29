import { groups, modes, storageKey, readSettings, projectGroup, isFolded, showThread, toggleChats } from "./model.js";
import { collectRows, groupLayout, scrollSelector, sectionSelector, watched } from "./native.js";

function button(label, action) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  el.addEventListener("click", event => {
    event.stopPropagation();
    action();
  });
  return el;
}

function isRecent(row) {
  return row.closest(sectionSelector)?.dataset.appActionSidebarSectionHeading === "Recents";
}

function visibleRecent(scroll, threads) {
  const bounds = scroll.getBoundingClientRect();
  for (const { row, box, source } of threads) {
    if (source !== "codex" || !isRecent(row)) continue;
    const rect = box.getBoundingClientRect();
    if (rect.height && rect.top >= bounds.top && rect.bottom <= bounds.bottom) {
      return { box, top: rect.top };
    }
  }
  return null;
}

function createView(scroll, change) {
  const toolbar = document.createElement("div");
  toolbar.className = "ctss-toolbar";
  const bar = document.createElement("div");
  bar.className = "ctss-bar";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "筛选项目和对话来源");
  for (const [key, label] of Object.entries(modes)) {
    const option = button(label, () => change({ mode: key, folded: [], chatsFolded: false }));
    option.dataset.mode = key;
    bar.append(option);
  }

  const disclosure = button("ChatGPT 对话", () => change(toggleChats(settings)));
  disclosure.className = "ctss-toggle";
  const total = document.createElement("span");
  const action = document.createElement("span");
  total.className = "ctss-count";
  action.className = "ctss-action";
  disclosure.append(total, action);
  toolbar.append(bar, disclosure);

  const headings = new Map();
  let marks = new Map();
  let settings;
  function toggle(key) {
    if (key === "cloud" && settings.mode === "local") {
      change({ mode: "all", folded: settings.folded.filter(k => k !== "cloud"), chatsFolded: false });
      return;
    }
    const folded = new Set(settings.folded);
    if (folded.has(key)) folded.delete(key);
    else folded.add(key);
    change({ ...settings, folded: [...folded] });
  }

  function heading(parent, key, count) {
    let el = headings.get(key);
    if (!el) {
      el = button(groups[key], () => toggle(key));
      el.className = "ctss-heading";
      el.dataset.group = key;
      el.append(document.createElement("span"));
      headings.set(key, el);
    }
    const folded = isFolded(settings, key);
    el.setAttribute("aria-expanded", String(!folded));
    el.title = key === "cloud" && settings.mode === "local"
      ? "切换到全部，展开云端项目" : (folded ? "展开" : "折叠") + groups[key];
    const counter = el.lastElementChild;
    if (counter.textContent !== String(count)) counter.textContent = String(count);
    if (el.parentElement !== parent) parent.prepend(el);
  }

  // Commit only differences, including removal of stale flags on recycled or detached rows.
  function commit(next) {
    for (const [node, attrs] of marks) {
      for (const name of Object.keys(attrs)) {
        if (!next.get(node)?.[name]) node.removeAttribute("data-ctss-" + name);
      }
    }
    for (const [node, attrs] of next) {
      for (const [name, value] of Object.entries(attrs)) {
        const attr = "data-ctss-" + name;
        if (node.getAttribute(attr) !== value) node.setAttribute(attr, value);
      }
    }
    marks = next;
  }

  function render(state) {
    const previous = settings;
    settings = state;
    const { mode } = settings;
    // In the desktop shell, the scroller is a flex child of the navigation column.
    // Keep our controls outside the scroll area and its top/bottom fade masks.
    if (scroll.parentElement.matches('nav, [role="navigation"], [data-sidebar-navigation-root]')) {
      if (scroll.previousElementSibling !== toolbar) scroll.before(toolbar);
    } else if (toolbar.parentElement !== scroll) scroll.prepend(toolbar);
    for (const el of bar.children) el.setAttribute("aria-pressed", String(el.dataset.mode === mode));
    const next = new Map();
    function mark(node, name, value = "") {
      if (!next.has(node)) next.set(node, {});
      next.get(node)[name] = value;
    }

    const { projects, threads } = collectRows(scroll);
    const returning = mode === "all" && previous?.mode === "local";
    const anchor = returning ? visibleRecent(scroll, threads) : null;
    // Recently loaded wrappers can be copies of hidden rows, outside the previous Map.
    // No filtering may survive an explicit switch back to the fully expanded view.
    if (mode === "all" && !state.chatsFolded && !state.folded.length) {
      for (const el of scroll.querySelectorAll("[data-ctss-hidden]")) el.removeAttribute("data-ctss-hidden");
    }
    let count = 0;
    for (const { row, box, source } of threads) {
      if (source === "chatgpt") count++;
      mark(row, "source", source);
      if (mode === "all" && source === "codex" && isRecent(row)) {
        // Style only direct list entries. Never move a native node or a date section.
        const list = box.closest('[role="list"], [data-sidebar-nav-list]');
        if (list && list !== box && !list.closest('[data-app-action-sidebar-section-collapsed="true"]')) {
          let slot = box;
          while (slot.parentElement !== list) slot = slot.parentElement;
          if (slot === box || !slot.querySelector('[data-ctss-source="chatgpt"], [data-sidebar-chatgpt-conversation-key], [data-sidebar-archive-chatgpt-id]')) {
            mark(list, "recents", "true");
            mark(slot, "recent", "codex");
            mark(box, "recent", "codex");
          }
        }
      }
      // Only reserve space inside the title, leaving native selection and menus untouched.
      const title = row.querySelector("[data-thread-title-trigger]") ?? row.querySelector("[data-thread-title]");
      if (title) mark(title, "icon", source);
      else mark(row, "fallback", source);
      if (!showThread(mode, source, state.chatsFolded)) mark(box, "hidden", "true");
    }
    const expanded = showThread(mode, "chatgpt", state.chatsFolded);
    const verb = expanded ? "收起" : "展开";
    const number = count ? String(count) : "";
    if (total.textContent !== number) total.textContent = number;
    if (action.textContent !== verb) action.textContent = verb;
    disclosure.setAttribute("aria-expanded", String(expanded));
    disclosure.setAttribute("aria-label", verb + "所有 ChatGPT 对话");
    disclosure.title = mode === "local" ? "切换到全部并展开 ChatGPT 对话，保留云端项目折叠状态"
      : verb + "所有 ChatGPT 对话，包括置顶和项目内对话。数字为已加载的条目数";

    // Preserve pinned and custom sections. Only the main project list gets group controls.
    const main = projects.filter(p => p.row.closest(sectionSelector)?.dataset.appActionSidebarSectionHeading === "Projects");
    const parent = groupLayout(main);
    const counts = new Map();
    for (const p of projects) {
      if (!p.source) continue;
      const source = p.source === "local" && p.hasChat ? "linked" : p.source;
      mark(p.row, "source", source);
      mark(p.row, "project", source);
      if (source === "remote") {
        if (mode !== "all") mark(p.box, "hidden", "true");
        continue;
      }
      const key = projectGroup(mode, source);
      const grouped = parent && p.slot;
      if (grouped && key) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
        mark(p.slot, "slot", key);
        mark(p.box, "item", key);
      }
      if (!key || (mode === "local" && key === "cloud") || (grouped && isFolded(settings, key))) {
        mark(grouped ? p.slot : p.box, "hidden", "true");
      }
    }
    if (counts.size) mark(parent, "list", "true");
    for (const [key, el] of headings) if (!counts.has(key)) el.remove();
    for (const [key, count] of counts) heading(parent, key, count);
    commit(next);
    if (anchor) {
      // Re-expanding projects above Recents can push even the first local row offscreen.
      const { top, bottom } = scroll.getBoundingClientRect();
      const after = anchor.box.getBoundingClientRect();
      if (after.height && (after.top < top || after.bottom > bottom)) {
        scroll.scrollTop += after.top - anchor.top;
      }
    }
  }
  return {
    render,
    dispose() {
      toolbar.remove();
      for (const el of headings.values()) el.remove();
      commit(new Map());
    }
  };
}

export function mount() {
  let settings = readSettings(null);
  try { settings = readSettings(localStorage.getItem(storageKey)); } catch { /* memory only */ }
  const views = new Map();
  let frame = 0;

  function change(state) {
    settings = state;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* memory only */ }
    refresh();
  }

  function refresh() {
    cancelAnimationFrame(frame);
    frame = 0;
    const targets = new Set(document.querySelectorAll(scrollSelector));
    for (const [scroll, view] of views) {
      if (!targets.has(scroll)) {
        view.dispose();
        views.delete(scroll);
      }
    }
    for (const scroll of targets) {
      if (scroll.closest("[data-plugin-contextual-navigation]")) continue;
      if (!views.has(scroll)) views.set(scroll, createView(scroll, change));
      views.get(scroll).render(settings);
    }
    observer.takeRecords();
  }

  function sync(event) {
    if (event.key === storageKey) {
      settings = readSettings(event.newValue);
      refresh();
    }
  }

  const observer = new MutationObserver(records => {
    if (frame) return;
    for (const record of records) {
      if (record.type === "attributes" || record.target.closest?.(scrollSelector)
          || [...record.removedNodes].some(node => node.classList?.contains("ctss-toolbar"))
          || [...views.keys()].some(node => !node.isConnected)
          || [...record.addedNodes].some(node => node.matches?.(scrollSelector) || node.querySelector?.(scrollSelector))) {
        frame = requestAnimationFrame(refresh);
        return;
      }
    }
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, attributeFilter: watched });
  window.addEventListener("storage", sync);
  refresh();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("storage", sync);
    for (const view of views.values()) view.dispose();
    views.clear();
  };
}
