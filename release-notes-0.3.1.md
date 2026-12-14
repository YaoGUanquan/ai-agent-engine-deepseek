# v0.3.1 — 修复工程协作初始化失败

本版本修复 0.3.0 在部分 profile 上「工程协作」宿主显示“不可用：初始化失败”的问题。

## 原因

桌面 profile 的 `pnpm-workspace.yaml` 把 `@deepseek-ai/cordis-plugin-include` 固定在 **1.1.0**。0.3.0 的工程模块读取宿主标准预设时调用了 1.2.0 才提供的 `parseEntryYaml`，在固定 1.1.0 的环境里该函数不存在，工程模块初始化失败；其余模块不依赖它，所以只有「工程协作」不可用。

## 修复

- 插件改为自带 `!!js` 感知的 YAML 解析器（复用已有的 `yaml` 依赖），不再在运行时依赖宿主 Include 版本；`@deepseek-ai/cordis-plugin-include` 只保留为开发依赖。
- 模块状态新增 `detail`：初始化失败时会在 设置 →「插件状态」对应模块下方显示具体错误，后续排查不用再猜。
- 新增预设解析回归：普通条目、嵌套组、`!!js` 表达式标记、损坏文档。

## 验证

- `npm run check:all`：42 个测试文件的 230 项测试、Host/Client 类型检查、资源校验、构建与体积预算通过。
- 用内置 `0.3.0-rc.1` CLI 创建临时 profile，**把 `@deepseek-ai/cordis-plugin-include` 固定为 1.1.0** 复现原故障条件后安装 0.3.1：设置 →「插件状态」五项模块的宿主与界面均为 `Available`，宿主无插件初始化警告。
- `npm run test:stock` 继续覆盖 rc.5 官方源码宿主/Chromium 回归。

## 通过更新按钮升级

打开 **设置 → 插件更新 → 检查更新**，确认发布版本为 **0.3.1**，再点击「立即更新」。安装成功后完全退出并重新打开 Desktop（Windows 含托盘实例）。

手动安装地址：`github:YaoGUanquan/ai-agent-engine-deepseek#v0.3.1`

安装包：`ai-agent-engine-deepseek-0.3.1.tgz`。
