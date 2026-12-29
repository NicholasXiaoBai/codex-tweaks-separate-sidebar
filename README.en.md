# Separate Sidebar for Codex

[简体中文](README.md) · [Download ZIP](https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar/releases/latest/download/codex-tweaks-separate-sidebar.zip) · [Releases](https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar/releases)

Collapse ChatGPT conversations in one click while keeping local Codex conversations and linked projects visible. This independent community package for [Codex Tweaks](https://github.com/codex-tweaks/codex-tweaks) has a Simplified Chinese interface.

<p align="center">
  <img src="docs/expanded.png" width="46%" alt="Illustration with ChatGPT conversations expanded">
  <img src="docs/collapsed.png" width="46%" alt="Illustration with ChatGPT conversations collapsed">
</p>

Both illustrations use fictional data. The left view shows ChatGPT conversations expanded and the right shows them collapsed.

## Install

Connect Codex Tweaks to your desktop app and check that it detects Node.js. Open **Packages** and choose either method.

- **Install from Git** requires Git. Paste `https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar.git` and select the latest stable release tag.
- **Local install** accepts [codex-tweaks-separate-sidebar.zip](https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar/releases/latest/download/codex-tweaks-separate-sidebar.zip) directly.

Review the source and permissions, compile if prompted, then enable `ct-separate-sidebar`. Disabling the package restores the native sidebar.

## Use

| Mode | Projects | Conversations |
| --- | --- | --- |
| 本地项目 · Local (default) | Local projects including those linked to ChatGPT. The cloud group starts collapsed. | Codex |
| ChatGPT | Cloud projects and linked local projects in separate groups | ChatGPT |
| 全部 · All | Both sources, with linked projects in the local group | Both |

**v1.1.1** keeps local conversations in sight when switching to All. Recents now lists local Codex conversations first and preserves the native order within each source.

- Click **ChatGPT 对话** to collapse or restore ChatGPT conversations in Recents, pinned items and projects. Newly loaded conversations follow the same setting. Expanding from Local switches to All and keeps cloud projects collapsed.
- Click a project group heading to collapse or expand it. Selecting a mode resets its groups to their default state. The package remembers your mode and collapse settings.
- A blue terminal marks Codex, a green speech bubble marks ChatGPT and a chain marks a linked project. Counts include only loaded entries.

## Privacy and compatibility

This renderer-only package uses Codex Tweaks API v3. It has no Node backend, third-party dependencies or network requests. It reads sidebar DOM attributes and relevant React properties to identify conversation sources, working directories and project links. It never deletes, moves or edits conversation history. Only display preferences are stored in `localStorage` under `ct-separate-sidebar:v1`.

Development used the macOS desktop sidebar and Codex Tweaks 3.5.13 as references. Tests use a simulated sidebar. Desktop updates may change the UI structure. Use the native **Show more** control to load additional entries. Keyboard navigation and drag order may differ from the visual order.

## Development

Run `npm test` to check filtering and preferences. For the [DOM tests](http://127.0.0.1:8080/test/dom.html), run `python3 -m http.server 8080 --bind 127.0.0.1` from the repository root. Codex Tweaks bundles `src/index.js` and its imported styles.

[MIT License](LICENSE)
