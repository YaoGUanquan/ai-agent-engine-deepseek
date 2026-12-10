# v0.2.13 — 同步上游 0.6.0 最终版，新增 Obscura 浏览器验收

本版本同步 AI Agent Engine for Codex 0.6.0 最终版（固定提交 `1ceb95d7323a22a0e9903be8abbaa07b21c85ed7`），并新增可版本管理的 Obscura 浏览器验收；保留 DSH 原生团队协作和自定义角色覆盖机制。

## 更新内容

- 前后端默认 Lint：`ae-backend` 与 `ae-frontend` 在 `dev`/`fix` 修改代码后默认运行项目检查，按本次文件或模块补齐缺项；纯文档修改跳过代码 Lint。
- 新增后端 Python/Go/Rust/Java/C/C++/C# lint 模板与入口，新增前端 JavaScript/TypeScript/Vue ESLint 模板与入口；项目已有阈值、关闭、忽略和行内抑制优先。
- 六个交付 gate 记录 `lintScope`、cwd、命令、参数或 blocked 原因，新违规修复后复跑，缺失工具时标记阻塞。
- 同步上游原型验收修复：Windows realpath/RUNNER_TEMP 启动、workspace 响应校验、错误响应日志。
- 新增设置 → **浏览器验收**：查看插件内置、已安装副本、用户自装和当前生效的 Obscura 版本；支持自动/仅用户/强制内置、安装/更新、重启 MCP。
- 插件通过宿主 `mcpManager` 注册 `obscura` MCP（`obscura mcp`），工具以 `mcp__obscura__*` 出现；用户已有同名配置时复用，不重复注册。
- `browser.mjs` 增加 Obscura MCP provider；`auto` 顺序为 Obscura → Slipwing → Playwright，仍输出 `browser-report.json` 与截图。
- Windows x64 发行包携带 Obscura `0.2.8` ZIP 与 Apache-2.0 许可证；插件升级时按包内 manifest 更新内置副本，用户自装文件不被覆盖。

## 验证与兼容

- Host/Client 类型检查、公开资源校验、单元测试与构建通过；新增 gate Lint、浏览器配置/解析/安装/服务/设置页、浏览器 MCP 场景测试。
- Obscura 浏览器验收使用本地合成数据与 MCP stdio；未在真实项目数据或生产环境执行。
- 内置副本快速验证覆盖 Windows x64；其他平台只支持用户自装，未验证。
- 允许加载的 DSH 版本仍为 `>=0.2.1-rc.5`；本轮未重新执行所有宿主版本的真实模型团队流程。

## 通过更新按钮升级

打开 **设置 → 插件更新 → 检查更新**，确认发布版本为 **0.2.13**，再点击 **立即更新**。安装成功后按页面提示完全退出并重新打开 Desktop，核对已安装版本。

0.2.13 安装包体积约增加 73MB（内置 Obscura）。源码 Git 检出不包含该 ZIP，发布前由 `npm run fetch:obscura` 获取并校验。

手动安装地址：`github:YaoGUanquan/ai-agent-engine-deepseek#v0.2.13`
