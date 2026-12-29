# Codex 侧边栏分离

[English](README.en.md) · [下载 ZIP](https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar/releases/latest/download/codex-tweaks-separate-sidebar.zip) · [版本记录](https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar/releases)

一键收起侧边栏里的 ChatGPT 对话，保留本地 Codex 对话和已关联的项目。这是为 [Codex Tweaks](https://github.com/codex-tweaks/codex-tweaks) 开发的独立社区功能包，界面为简体中文。

<p align="center">
  <img src="docs/expanded.png" width="46%" alt="示意图，展开 ChatGPT 对话">
  <img src="docs/collapsed.png" width="46%" alt="示意图，收起 ChatGPT 对话">
</p>

两张图均使用虚构数据演示。左图展开 ChatGPT 对话，右图收起。

## 安装

在 Codex Tweaks 中连接桌面客户端，确认已检测到 Node.js。打开「功能包」，任选一种方式安装。

- **从 Git 安装**　需要 Git。粘贴 `https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar.git`，选择最新正式版标签。
- **本地安装**　下载 [codex-tweaks-separate-sidebar.zip](https://github.com/NicholasXiaoBai/codex-tweaks-separate-sidebar/releases/latest/download/codex-tweaks-separate-sidebar.zip)，直接选择该文件。

检查源码和权限，按提示编译并启用 `ct-separate-sidebar`。停用后恢复原生侧边栏。

## 使用

| 模式 | 项目 | 对话 |
| --- | --- | --- |
| 本地项目（默认） | 本地项目，包括已关联 ChatGPT 的项目。云端组折叠 | Codex |
| ChatGPT | 云端项目和已关联的本地项目分组显示 | ChatGPT |
| 全部 | 同时显示本地和云端项目，关联项目归入本地组 | 两种来源 |

**v1.1.1** 修复了切换到「全部」后本地对话容易被淹没的问题。「最近对话」优先显示本地 Codex 对话，各来源内部保留客户端原有顺序。

- 点击 **ChatGPT 对话** 可收起或恢复最近、置顶及项目内的 ChatGPT 对话。收起后，新加载的 ChatGPT 对话也会隐藏。在「本地项目」下展开会切换到「全部」，云端项目组仍折叠。
- 点击项目分组标题可折叠或展开。重新选择模式会恢复该模式的默认展开状态。当前模式和折叠偏好会自动保存。
- 蓝色终端图标表示 Codex，绿色气泡表示 ChatGPT，链环表示关联项目。数字仅统计已加载的条目。

## 隐私与兼容性

功能包使用 Codex Tweaks API v3，仅在渲染进程运行，无 Node 后端、第三方依赖或网络请求。它只读查看侧边栏的 DOM 和必要的 React 属性，根据会话来源、工作目录和项目关联调整显示。不会删除、迁移或修改历史会话。仅将显示偏好保存在本地 `localStorage` 的 `ct-separate-sidebar:v1` 键中。

开发时参考了 macOS 上的桌面侧边栏和 Codex Tweaks 3.5.13，并使用模拟侧边栏测试。客户端更新可能改变界面结构。功能包只处理已加载的条目，更多内容需要使用客户端的「显示更多」。原生键盘导航和拖动顺序可能与视觉排序不同。

## 开发

运行 `npm test` 检查筛选和偏好逻辑。若要测试界面，在仓库根目录运行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开 [DOM 测试页](http://127.0.0.1:8080/test/dom.html)。Codex Tweaks 负责打包 `src/index.js` 及其导入的样式。

[MIT 许可证](LICENSE)
