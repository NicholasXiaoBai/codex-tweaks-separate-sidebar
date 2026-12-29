export const modes = { local: "本地项目", chatgpt: "ChatGPT", all: "全部" };
export const groups = { local: "CODEX 本地项目", cloud: "ChatGPT 云端项目", linked: "关联的本地项目" };
export const storageKey = "ct-separate-sidebar:v1";

export function readSettings(raw) {
  let value;
  try { value = JSON.parse(raw); } catch { /* Invalid data uses the defaults. */ }
  const mode = typeof value?.mode === "string" && Object.hasOwn(modes, value.mode) ? value.mode : "local";
  const folded = Object.keys(groups).filter(k => Array.isArray(value?.folded) && value.folded.includes(k));
  return { mode, folded, chatsFolded: value?.chatsFolded === true };
}

const valid = v => typeof v === "string" && v.trim() !== "";
const origin = value => value === "codex" || value === "chatgpt" ? value : null;

export function threadSource(entry) {
  // A ChatGPT list can render a Codex target. Prefer a specific kind to a list source.
  return origin(entry.kind) || origin(entry.target?.kind) || origin(entry.target?.source)
    || origin(entry.source) || (entry.kind === "local" ? "codex" : null);
}

export function projectSource(entry) {
  const group = entry.group ?? entry;
  const project = entry.project ?? entry;
  const id = project.gizmo?.id ?? project.id ?? entry.projectId;
  const source = origin(entry.source) || origin(entry.kind) || (project.gizmo ? "chatgpt" : null);
  const hasLink = [entry, project, group].some(p =>
    valid(p.linkedLocalProjectId) || valid(p.localProject?.id) || valid(p.linkedLocalProject?.id)
    || (valid(p.localProjectId) && p.localProjectId !== id)
    || valid(p.linkedChatGptProjectId) || (source === "codex" && valid(p.chatGptProjectId))
    || (p.chatGptBacking != null && p.chatGptBacking !== false)
    || (Array.isArray(p.localThreadKeys) && p.localThreadKeys.length > 0));
  const kind = group.projectKind ?? entry.projectKind;
  const remote = kind === "remote";
  const hasPath = [entry, project, group, entry.localProject].filter(Boolean).some(p =>
    [p.cwd, p.path, p.workingDirectory, p.workspaceRoot].some(valid)
    || (Array.isArray(p.rootPaths) && p.rootPaths.some(valid)));
  if (hasLink) return "linked";
  if (remote) return "remote";
  if (hasPath || kind === "local") return source === "chatgpt" ? "linked" : "local";
  if (source === "chatgpt" || kind === "chatgpt") return "cloud";
  return source === "codex" ? "local" : null;
}

export function toggleChats(settings) {
  if (settings.mode === "local") {
    // Reveal conversations without expanding the previously hidden cloud projects.
    return { mode: "all", folded: [...new Set([...settings.folded, "cloud"])], chatsFolded: false };
  }
  return { ...settings, chatsFolded: !settings.chatsFolded };
}

export function showThread(mode, source, chatsFolded = false) {
  if (source === "chatgpt" && chatsFolded) return false;
  return !source || mode === "all" || source === (mode === "local" ? "codex" : "chatgpt");
}

export function projectGroup(mode, source) {
  if (source === "cloud") return "cloud";
  if (source === "linked") return mode === "chatgpt" ? "linked" : "local";
  if (source === "local") return mode === "chatgpt" ? null : "local";
  return null;
}

export function isFolded(settings, group) {
  return (settings.mode === "local" && group === "cloud") || settings.folded.includes(group);
}
