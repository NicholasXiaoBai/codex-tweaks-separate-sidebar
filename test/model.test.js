import { test } from "node:test";
import assert from "node:assert/strict";
import { readSettings, threadSource, projectSource, showThread, projectGroup, isFolded, toggleChats } from "../src/model.js";

test("explicit thread kind wins over the containing source", () => {
  assert.equal(threadSource({ kind: "codex", source: "chatgpt" }), "codex");
  assert.equal(threadSource({ kind: "chatgpt", cwd: "/demo", source: "codex" }), "chatgpt");
  assert.equal(threadSource({ kind: "conversation", target: { source: "codex" }, source: "chatgpt" }), "codex");
  assert.equal(threadSource({ kind: "local" }), "codex");
});
test("unknown rows remain visible and all shows both kinds", () => {
  for (const mode of ["local", "all", "chatgpt"]) {
    assert.equal(showThread(mode, threadSource({ kind: "unknown" })), true);
    assert.equal(showThread(mode, "chatgpt"), mode !== "local");
    assert.equal(showThread(mode, "codex"), mode !== "chatgpt");
  }
});
test("local roots, workspace and explicit remote kinds", () => {
  for (const entry of [{ cwd: "/demo" }, { workingDirectory: "D:\\demo" },
    { group: { rootPaths: ["/demo"] } }, { group: { projectKind: "local" } }]) {
    assert.equal(projectSource(entry), "local");
  }
  assert.equal(projectSource({ group: { projectKind: "remote", path: "/srv" } }), "remote");
  assert.equal(projectSource({}), null);
});
test("a ChatGPT id on its own is not a local association", () => {
  const project = { gizmo: { id: "cloud-id" } };
  assert.equal(projectSource({ project, chatGptProjectId: "cloud-id", localProjectId: "cloud-id", localThreadKeys: [], cwd: " " }), "cloud");
});
test("linked local projects remain local even under the ChatGPT renderer", () => {
  for (const link of [{ linkedLocalProjectId: "l" }, { localProjectId: "l" }, { cwd: "/demo" },
    { localThreadKeys: ["t"] }, { group: { path: "/demo" } }]) {
    assert.equal(projectSource({ source: "chatgpt", ...link }), "linked");
  }
  assert.equal(projectSource({ source: "codex", group: { chatGptBacking: { projectId: "c" } } }), "linked");
  assert.equal(projectGroup("local", "linked"), "local");
  assert.equal(projectGroup("all", "linked"), "local");
  assert.equal(projectGroup("chatgpt", "linked"), "linked");
  assert.equal(projectGroup("chatgpt", "local"), null);
});
test("default view folds cloud, stored choices are validated", () => {
  for (const raw of [null, "{", "true", '{"mode":"__proto__"}', '{"mode":["all"]}']) {
    const settings = readSettings(raw);
    assert.deepEqual(settings, { mode: "local", folded: [], chatsFolded: false });
    assert.equal(isFolded(settings, "cloud"), true);
  }
  const stored = readSettings('{"mode":"all","folded":["cloud","unknown","cloud"]}');
  assert.deepEqual(stored, { mode: "all", folded: ["cloud"], chatsFolded: false });
  assert.equal(isFolded(stored, "cloud"), true);
});
test("one click folds only ChatGPT conversations, preserving project visibility", () => {
  for (const mode of ["all", "chatgpt"]) {
    const start = { mode, folded: ["local"], chatsFolded: false };
    const next = toggleChats(start);
    assert.equal(showThread(next.mode, "chatgpt", next.chatsFolded), false);
    assert.equal(showThread(next.mode, "codex", next.chatsFolded), mode === "all");
    assert.deepEqual(next.folded, start.folded);
    assert.deepEqual(toggleChats(readSettings(JSON.stringify(next))), start);
  }
});
test("revealing chats from local mode keeps cloud projects folded", () => {
  const next = toggleChats(readSettings(null));
  assert.deepEqual(next, { mode: "all", folded: ["cloud"], chatsFolded: false });
  assert.equal(showThread(next.mode, "chatgpt", next.chatsFolded), true);
});
