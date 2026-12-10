# v0.2.15 — 修复浏览器设置文件路径不可用

本版本修复 0.2.14 在 Desktop 上显示“设置文件: (不可用)”、无法保存 Obscura 路径的问题。

## 修复内容

- Host 未导出 `DSH_HOME` 时，改用宿主 `profileContext.home` 解析 `<home>/ai-agent-engine/browser.json`；仍保留 `DSH_HOME` 回退。
- 设置页现在可以正常保存 `obscuraPath`，从而使用用户自装的 Obscura。
- 插件不会扫描任意磁盘目录：如果 `D:\obscura` 或 `D:\obscura\mcp` 不在 `PATH`，请在设置页填写完整可执行文件路径，例如 `D:\obscura\obscura.exe`。

## 验证

- 新增 profile home 解析回归测试；`npm run check:all` 通过（41 个文件 217 项测试）。
- 安装 0.2.15 后，设置页应显示可写的设置文件路径，保存路径后“当前生效”应指向该 Obscura。

## 通过更新按钮升级

打开 **设置 → 插件更新 → 检查更新**，确认发布版本为 **0.2.15**，再点击 **立即更新**。安装成功后完全退出并重新打开 Desktop。

手动安装地址：`github:YaoGUanquan/ai-agent-engine-deepseek#v0.2.15`
