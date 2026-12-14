---
name: ae-spec
description: 用户明确要求 ae-spec 或 AE 可编辑需求原型时，把需求变成可编辑和评审的原型，优先复用宿主工具，并在确认修订后导出。Use only when explicitly asked for ae-spec or AE editable prototypes, annotations and offline delivery.
license: GPL-2.0-only
compatibility: Initializer needs Node.js 20 or newer. The optional Vue and Vite editor needs Node.js 20.19+ on the 20.x line or Node.js 22.12+. Image export needs local Chromium. Windows Slipwing verification is optional.
---

# 可编辑需求原型

仅在用户明确要求 `ae-spec`、AE 可编辑需求原型，或负责人明确委派该技能时触发。一般需求讨论、画图或文件展示不自动启动独立编辑器。工程团队中的职责、交接与能力检查见 [队友任务约定](references/teammate.md)。

围绕要验证的用户决策设计可编辑、可操作的本地原型。依据现有设计、目标设备和操作路径选择页面拆分、布局、组件和交互。仅评审时检查已有版本并反馈问题。制作或修订时复用工作区，首次创建才从项目根运行 [初始化脚本](scripts/init.mjs)，传入工作区名和可选标题。按需查阅 [编辑与导出](references/editor.md)。

## 宿主优先与工程模式

先检查本会话实际可调用工具及其 schema，再使用 DeepSeek Harness 已有的画板、文档预览和文件交付能力。不能根据插件启用状态推断存在可调用工具，也不能猜 canvas API、工具名或 Service 方法。宿主能覆盖需求时直接复用，不重复实现 DSH 插件画板。

可用 `present` 时，按其实际 schema 交付已生成的本地 HTML 或文件；文档预览能力以本会话实际可用入口为准。文件展示不等于交互浏览器验收。报告时分别说明已生成、已展示、静态检查和真实浏览器验证的范围。

仅在需要拖拽编辑、批注、修订保存或离线导出等当前宿主不能覆盖的能力时使用保留的上游独立编辑器，并先说明具体能力差异。首次从目标项目根运行 [初始化脚本](scripts/init.mjs)，传入工作区名和可选标题；已有工作区直接复用。默认兼容上游 `ae/spec/<name>`；工程模式遵循目标项目文档外置规则，先解析登记的 docsRoot，再用 `--output-root <docsRoot下的原型父目录>`，生成 `<父目录>/<name>`，不在仓库生成过程产物。按 [编辑与导出](references/editor.md) 启动和验收。

- 在规格中记录页面、主流程、发现入口和适用的异常状态。把校验、权限和数据口径写进对应页面规则，按按钮添加热区。待确认问题留在页面批注里。
- 交付编辑链接、起始页及可复查操作路径。修订号以保存或检查命令为准；用户确认当前修订后执行正式导出。
- 优先使用项目已有浏览器 runner。若本会话存在 `mcp__obscura__*` 工具，优先用 Obscura MCP；否则用 [浏览器验收](references/browser.md) 中的 Obscura/Slipwing/Playwright 适配器。仅在临时数据或明确授权的隔离目标执行 browser 流程。无浏览器时进行 UI/UX 静态审查，不声称视觉通过。
- 用户项目中的目录扩展须信任具体文件版本后启用。保留资源来源；批注和截图只含准备交付的信息。
