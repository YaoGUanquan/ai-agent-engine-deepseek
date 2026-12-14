# v0.3.0 — 适配 DeepSeek Harness 0.3.0、修复永久删除、同步上游 0.8.0

本版本让插件在 **DeepSeek Harness 0.3.0-rc.1** 上恢复「永久删除」可用，并同步 Codex 上游的技能更新，同时新增按角色配置模型与推理档位。

## 修复内容

- **永久删除在 0.3.0 显示「不可用：存储或搜索引擎不受支持」**：0.3.0 移除了 JSONL 持久化服务的 `name` 标签（服务行改为 `session-persistence-jsonl-service`），旧能力检查因此判定失败。现在按「配置根目录 + JSONL 专有的定位能力」识别后端，并优先使用持久化快照报告的实际文件位置清理；旧目录算法仅作未物化会话与 0.2.x 的回退。越界路径与非 JSONL 后端仍被拒绝。
- 0.3.0 移除了创建/恢复代理的 `parentAgent` 字段，删除守卫改为兼容读取 `meta.parentSession` 与旧字段，保留队友归属保护。
- 团队模块按宿主代际选择：0.3.0 优先官方 `dsh-agent-team` / `dsh-tool-agent-team`，失败再回退 0.2.x 实验包；宿主已提供服务或工具行时不重复挂载。
- 开发依赖对齐 `0.3.0-rc.1`，客户端按 React 19 编译并启用压缩构建；peer 窗口放宽为 `>=0.2.1-rc.5 <0.4.0-0`。

## 上游技能同步

- 同步到上游 v0.8.0 与 main `59a2d1c`（固定提交 `59a2d1c65442ddc50a8ef99113537df0b274a171`）。
- 新增后端架构与 Java、Python、Go、Rust、C、C++、C# 参考，新增前端 JS/TS、Vue、React、设计、性能参考；`SKILL.md` 改为按未决问题选读。
- 补充高推理反例与停止条件：优先验证会推翻当前方案的并发、重试、部分失败与状态组合；结论有据且必跑项覆盖后停止扩查。
- 同步 Lint 退出码语义（1 为违规、2 为无法验证）、Java 双层循环放宽、前端按缺失规则分组补跑；保留 DSH 的 `--artifacts-root` 外置证据与统一交付门禁说明。

## 角色模型与提示词

- 工程角色新增可选 `provider` / `model` / `reasoning`，可在设置页「工程角色」或 `roles.json` 配置；`model` 必须配 `provider`，`reasoning` 必须配 `model`，非法组合拒绝写入。
- Lead 策略增加 Model / Reasoning 列：只在 `subagent` 工具提供对应参数时下发角色路由；路由被拒时回退继承会话模型并如实报告，不猜模型 id；`subagent_fork` 不下发模型参数。
- Lead 提示词与技能文案按当前模型收敛：结果与范围优先、只引用实际可用的工具与 schema、区分只读分析 / Lint / 实现、显式停止条件。

## 验证

- `npm run check:all` 通过：Host/Client 类型检查、公开资源与 Obscura manifest 校验、41 个测试文件的 227 项测试、构建与体积预算（客户端 gzip 44880 字节）。
- 永久删除新增回归：无 `name` 的 0.3.0 JSONL 后端被识别、旧后端仍可用、非 JSONL 仍拒绝、快照文件位置清理与越界拒绝。
- `npm run test:stock` 在 0.2.1-rc.5 官方源码宿主/Chromium 上 10 项全部通过，覆盖真实删除、原生队友、官方 Team 共存与 owner 限制。

## 通过更新按钮升级

打开 **设置 → 插件更新 → 检查更新**，确认发布版本为 **0.3.0**，再点击「立即更新」。安装成功后完全退出并重新打开 Desktop（Windows 含托盘实例）。

手动安装地址：`github:YaoGUanquan/ai-agent-engine-deepseek#v0.3.0`

安装包：`ai-agent-engine-deepseek-0.3.0.tgz`。
