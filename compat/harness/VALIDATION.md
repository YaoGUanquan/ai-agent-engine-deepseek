# 本地验收记录

## 2026-12-14：0.3.1 修复工程协作初始化失败（Include 固定 1.1.0）

- 现象：安装 0.3.0 后，「工程协作」宿主显示“不可用：初始化失败”，工程角色、浏览器验收、永久删除与版本更新均可用。
- 根因：桌面 profile 的 `cordis.patch.yml`/`pnpm-workspace.yaml` 将 `@deepseek-ai/cordis-plugin-include` 覆盖为 1.1.0；该版本没有 `parseEntryYaml`，而 0.3.0 的工程模块用 1.2.0 的该函数解析宿主标准预设，初始化抛错。其余模块不依赖该函数。
- 修复：新增 `src/preset-yaml.ts`，用 `yaml` 依赖解析 Include 方言（含 `!!js` → `{ __jsExpr }` 标记），运行时不再依赖宿主 Include 版本；`@deepseek-ai/cordis-plugin-include` 仅保留为开发依赖。模块状态新增 `detail`，初始化失败时在设置 →「插件状态」显示具体错误。
- 回归：新增 `tests/preset-yaml.test.ts`（普通条目、嵌套组、`!!js`、损坏文档）与 `module-runtime` 的 detail 断言。
- `npm run check:all`：42 个测试文件的 230 项测试、Host/Client 类型检查、资源校验、构建与体积预算通过；`npm run test:stock` 在 rc.5 官方源码宿主上 10 项全部通过。
- 实机复现：用内置 `0.3.0-rc.1` CLI 创建临时 web profile，安装 0.3.1 包并显式固定 `@deepseek-ai/cordis-plugin-include@1.1.0`，启动后设置 →「插件状态」五项模块的宿主与界面均为 `Available`，宿主无插件初始化警告。临时 profile 用后删除。

验证边界：本轮未在用户当前桌面会话中再次重启验证，需用户安装 0.3.1 后复核；未重新执行付费模型组队流程。

## 2026-12-14：0.3.0 永久删除修复、上游 0.8.0 同步与 DSH 0.3.0-rc.1 验证

- 0.3.0 宿主移除了 JSONL 持久化服务的 `name` 标签（服务行改为 `session-persistence-jsonl-service`，抽象基类只剩 `identity`），插件的 `supportsConversationDeletionPersistence()` 因此恒为 false，状态页显示「不可用：存储或搜索引擎不受支持」。源码核对同时确认 `SESSION_FORMAT_VERSION` 仍为 4、搜索索引 `application_id`/`user_version`/表名、`session.lock`、投影缓存键、`workspace.detachSession` 与相关事件均未变。
- 改为按「配置根目录 + JSONL 专有的 `locate` 能力（0.2.x 也具备）」识别后端；清理优先使用 `stat()` 快照的 `location.path`（越界仍拒绝），旧目录算法仅用于未物化会话和 0.2.x。0.3.0 移除的 `parentAgent` 字段改为结构兼容读取，`meta.parentSession` 链路保留。新增回归覆盖无 `name` 后端启动、快照位置清理、越界拒绝与旧目录回退。
- 开发依赖对齐 `0.3.0-rc.1` 与 React 19；团队服务/工具按宿主代际选择：0.3.0 用官方 `dsh-agent-team` / `dsh-tool-agent-team`（`maxMembers` 已不被官方服务接受），0.2.x 用实验包并携带 `maxMembers`，失败再尝试另一代。客户端改为压缩构建（gzip 44880 字节，低于 60000 预算）；内联团队界面保持与 0.2.x 浏览器模块表一致的 `0.2.2-rc.1` 实验包，正常 0.3.0 宿主由自身团队界面行提供 UI。
- 上游技能同步到 v0.8.0 与 main `59a2d1c`：新增 13 个参考文件（后端架构与 7 种语言、前端 5 个专题），重写 8 个 `SKILL.md` 入口并补充高推理反例与停止条件；同步 Lint 退出码、Java 双层循环、前端分组补跑；保留 `teammate.md`、Obscura 浏览器适配、`--artifacts-root` 与统一 `delivery-gate.md`。`node tools/validate.mjs` 通过。
- 角色新增可选 `provider` / `model` / `reasoning`，设置页与 RPC 校验组合，Lead 策略按列下发并带失败回退。新增回归覆盖合并/清除、非法组合拒绝、设置页保存与策略文本。
- `npm run check:all`：41 个测试文件的 227 项测试、Host/Client 类型检查、公开资源与 Obscura manifest 校验、构建和体积预算通过；`npm run test:stock` 在官方 rc.5 源码宿主/Chromium 上 10 项全部通过（含真实删除、原生队友、官方 Team 共存与 owner 限制）。`npm pack` 生成 `ai-agent-engine-deepseek-0.3.0.tgz`（161 个文件）。
- 真实宿主验证：用当前 Desktop 内置 CLI（`0.3.0-rc.1`）从 web 模板创建临时 profile，安装 0.3.0 安装包后启动 `127.0.0.1:3080`。设置 →「插件状态」显示工程协作、工程角色、浏览器验收、永久删除、版本更新五项**宿主与界面均 Available**；「工程角色」页显示每个角色的 Skill / Responsibility / Provider / Model / Reasoning 输入；宿主 stderr 没有插件初始化警告。临时 profile 用后删除。

验证边界：本轮没有为临时 profile 新建一次性对话执行真实删除（避免付费模型调用），删除功能由单元回归与宿主状态页的 `Available` 证明；未重新跑完整真实模型组队流程；临时 profile 使用 npm 安装是因为该 CLI 环境的 `pnpm` 不在 PATH，与插件运行时无关；未替换用户当前 Desktop profile。

## 2026-12-10：0.2.15 Desktop 设置文件路径与 Obscura 自装路径

- 0.2.14 在 Desktop 设置页显示“设置文件: (不可用)”，原因是 Host 进程没有导出 `DSH_HOME`，浏览器服务只从该环境变量解析配置路径。用户自装的 `D:\obscura\obscura.exe` 与 `D:\obscura\mcp\obscura.exe` 也不在 Host 的 `PATH`，按设计不会被任意磁盘扫描发现。
- 改为优先读取宿主 `profileContext.home`，再回退 `DSH_HOME`；修复后设置页可写入 `<home>/ai-agent-engine/browser.json`，用户可在“Obscura 路径”显式填写 `D:\obscura\obscura.exe` 或 `D:\obscura\mcp\obscura.exe`。
- `npm run check:all`：41 个测试文件的 217 项测试、Host/Client 类型检查、公开资源与 Obscura manifest 校验和构建通过；客户端产物 266336 字节，gzip 53218 字节。
- 新增 `profileContext.home` 回归（不依赖 `DSH_HOME`）和显式 home 覆盖测试。
- 插件仍不做任意目录扫描；只按配置路径、`AE_OBSCURA_BIN`、`PATH`、内置副本顺序解析。

验证边界：本节尚未在安装 0.2.15 后的真实 Desktop 上完成设置保存与 MCP 导航验收；该项留到更新后复核。

## 2026-12-10：0.2.14 浏览器验收设置页解包修复

- 0.2.13 的设置页把 Host RPC 的 `{ ok, value }` 当成状态对象，`draft` 始终为空，页面停在“正在读取浏览器验收状态…”。宿主诊断日志显示 `aeBrowser/getStatus` 每次约 8ms 完成，确认问题只在前端消费层。
- 修复 `src/browser-settings.tsx`，对 `getStatus`、`saveConfig`、`installBundled`、`restartMcp` 统一解包；`ok:false` 进入现有错误状态，不再无限 loading。
- `npm run check:all`：41 个测试文件的 215 项测试、Host/Client 类型检查、公开资源与 Obscura manifest 校验和构建通过；客户端产物 266336 字节，gzip 53218 字节，在 320000/60000 字节预算内。
- 新增包装返回和拒绝返回回归测试；remote mock 返回 `{ ok: true, value }`，去掉解包会失败；错误包装会显示具体消息。
- 宿主端接口、`{ ok, value }` 协议、Obscura 0.2.8 资产和兼容范围不变。

验证边界：本节只记录单元测试与宿主日志证据；真实 Desktop 设置页需在安装 0.2.14 后复核，当前未把该构建替换为用户正在使用的 profile。

## 2026-12-10：0.2.13 上游 0.6.0 最终版与 Obscura 浏览器验收

- 同步上游 `5944143..1ceb95d` 的 6 个提交、36 个文件：前后端默认 Lint、六个 gate 的 Lint 命令/范围记录、原型浏览器验收 realpath/RUNNER_TEMP 与 workspace 响应校验。保留本仓库的 `--artifacts-root`、DSH 文案和宿主适配。
- `npm run check:all`：Host/Client 类型检查、公开资源与 Obscura manifest 校验、41 个测试文件的 214 项测试和构建通过；构建产物客户端 266051 字节，gzip 53205 字节，在 320000/60000 字节预算内。
- 真实 Obscura `0.2.8`：从官方 `obscura-x86_64-windows.zip` 下载并校验 SHA-256（`467bce9c…a54417`，72738380 字节），安装到临时 `DSH_HOME` 后 `obscura.exe --version` 返回 0.2.8；`browser.mjs` 通过真实 MCP stdio 完成本地合成页面的 navigate、fill、click、expectText 和 PNG 截图，报告状态 `passed`。
- 浏览器设置模块用 fake `mcpManager` 验证注册参数、用户路径优先、配置写入和宿主无 MCP 时的降级；未把本构建安装到当前 Desktop profile，也未在真实模型会话中触发 `mcp__obscura__*` 工具。
- Lint 真实样本：前端 ESLint 报 `no-unsafe-finally`，后端 Ruff 报 `too-many-nested-blocks`，Java Checkstyle 报 `NestedIfDepth`，退出码均为 1；本机未安装 `golangci-lint`，Go 检查按阻塞处理。
- 打包资产已生成：`assets/obscura/manifest.json`、Apache-2.0 `LICENSE` 与 73MB ZIP；ZIP 不进入 Git，发布前由 `npm run fetch:obscura` 获取。`npm pack` 清单包含 ZIP、LICENSE、manifest 和四份浏览器脚本，包大小 72862130 字节。

验证边界：真实 Obscura 验收只覆盖 Windows x64、本地合成页面和当前 MCP 客户端；非 Windows 内置资产、复杂 SPA/WebGL、真实用户数据、完整模型团队流程和当前 profile 的实际插件更新均未验证。设置页的宿主/界面热更新需要在隔离 profile 中重新加载后才能作为运行证据。

## 2026-11-16：0.2.8 安装依赖与 Desktop 运行时恢复

- 实际用户安装 0.2.7 后，Host 日志为 `Unknown agent preset: standard`，当前预设列表为空。profile 的依赖覆盖将插件带入的 `dsh-agent-preset` 固定为 0.2.2-rc.1，遮蔽 0.2.2-rc.3 内置包，导致标准等四个预设被兼容门禁禁用。此前 0.2.7 源码链接冒烟未覆盖这一安装依赖差异。
- 从正式 0.2.7 包和候选 0.2.8 包分别创建独立 profile，使用与用户相同的依赖覆盖、hoisted 布局、禁用自动 peer 安装，真实执行 pnpm 安装；没有复制用户配置、凭据或会话。0.2.7 启动可复现工程协作初始化失败及空预设列表；0.2.8 不再安装冲突的预设包，标准、PTC、minimal、cordis 和工程预设均可见。
- 在上述已有 0.2.7 的独立目录通过 pnpm 直接升级到 0.2.8 后，冲突的根目录预设包消失；重启隔离宿主，标准和工程预设均成功注册。Chromium 在独立安装与升级两种路径的状态页均确认四个模块的宿主/界面共八项可用。
- `npm run check:all`：25 个测试文件的 155 项测试、Host/Client 类型、公开资源及构建均通过。新增 10 项运行时目录恢复测试与 3 项更新流程测试；预设启动回归额外验证直接注册的预设随插件卸载清理。
- `npm run test:stock`：旧版官方 rc.5 宿主/Chromium 全套 10 项通过。
- Windows 运行时恢复仅发生于所有者请求安装、包身份及 SHA-256 校验成功后；核对当前 Host 指定的固定路径和本机官方运行时元数据/必要文件，仅新建缺失的目录映射。正常路径、其他命令、非 Windows 环境和已存在的不完整目录均不覆盖；恢复失败阻止安装并使用专用 RPC 原因码与中英文提示。

验证边界：0.2.2-rc.3 验证的是实际安装/升级后的启动与状态页，并非完整模型协作回归；没有修改用户 Desktop 插件安装、批准构建脚本、调用付费模型或删除用户历史。新恢复代码无法在尚未安装前运行；旧安装器已经损坏时仍需一次性修复 Desktop。目录映射需目标位置写权限，恢复成功后保留，即使后续安装因其他原因失败也不撤销该修复。兼容元数据保持此前完整验证的版本记录。

## 2026-11-16：0.2.7 团队模块改名兼容

- `npm run check:all` 通过：Host/Client 类型检查、公开内容校验、24 个测试文件的 142 项测试与构建。新增 4 项宿主及 2 项界面启动用例，覆盖官方模块新旧名称、服务已就绪和稍后就绪；用会抛错的旧模块 mock 确认复用路径不会导入旧实现。
- `npm run test:stock`：Windows 官方 rc.5 源码宿主/Chromium 全套 10 项通过。首次与构建并行执行时出现设置页定位超时，留下的弹窗随后阻挡其他操作；对应单用例及构建结束后的整套重跑均通过。未为通过测试修改产品逻辑或放宽断言。
- 使用当前 Desktop 内置的官方 0.2.2-rc.3 运行时，独立 Home/profile 启动真实宿主，加载本地构建与官方新团队模块；四个模块的宿主状态均为 `ready`，工程预设与技能注册成功。
- Chromium 访问该隔离宿主，在插件状态页确认工程协作、工程角色、永久删除和版本更新的宿主/界面共八项均为 `Available`。此检查没有替换用户 Desktop 中的安装，也未调用付费模型或删除既有会话。

验证边界：0.2.2-rc.3 本轮只验证启动和状态页，不等同于完整的模型协作、删除或升级安装验收；`verifiedThrough` 与 `verifiedRuntimes` 保持先前完整验证的版本记录。最终用户安装与重启后的确认留给实际更新步骤。

## 2026-11-13：0.2.6 候选源码可靠性与体积回归

- `npm run check:all` 通过：Host/Client 两套类型检查、公开资源检查、22 个测试文件的 136 项测试，以及构建和包体积预算。
- `node tools/harness-integration.mjs <fixture>`：Windows 原版 rc.5 与 0.2.2-rc.1 隔离宿主/Chromium 两组各 10 项测试通过。测试使用合成会话和 MockAdapter，不调用付费模型，不删除既有用户对话。
- 0.2.2-rc.1 使用官方 `dsh-v0.2.2-rc.1` / `66491b05e3f05ad35bcdd4f6cd7ed26041d9e3db`，Node 24.21.0 / pnpm 11.28.5 全新冻结锁安装；官方完整串行构建 10 项门禁全部通过，366 个 Client 产物的构建记录摘要已重算核验。
- 跨版本运行发现并修复了原生菜单布局下旧桥接误点归档的问题。原生行保留宿主自己的右键行为；缺少明确旧菜单触发器时不会点击贡献区的快捷操作。新版 Loader 等待卸载引发的测试屏障自锁已按生命周期顺序修正，没有增加超时。
- 删除回归覆盖独立 fork 在删除主对话后关闭并恢复、重新启动隔离 Host 后恢复，以及在途创建完成后重验删除范围。所有者限制、首次启用生命周期保护和官方 Team 共存均通过。
- 角色回归覆盖配置事件所属作用域、首次读取期间切换开关、过期刷新、卸载、严格编辑读取、禁用时保留 overlay、加载失败禁写、保存失败保留草稿。
- 更新回归使用临时 Git 仓库和合成包，覆盖 Host 各类返回结果、强制摘要与包身份校验、隔离构建失败、依赖/产物替换中断、HEAD 已快进且 origin 离线、服务重建恢复、并发 apply、worktree 与相对链接。
- 前端完整产物由 645468 字节降至 240576 字节；gzip 由 100725 字节降至 48976 字节。构建预算分别为 320000 和 60000 字节。这是包体积测量，不等同于页面耗时改善比例。
- `npm pack --ignore-scripts` 实际文件清单包含 65 项，仅分发插件产物、技能、提示词与正式说明；实际 tarball 通过只读清单身份解析及命名 SHA-256 摘要匹配。
- 生成用例、临时配置和截图通过 `AE_HARNESS_TEST_DIR`、`AE_HARNESS_TEST_TEMP`、`AE_HARNESS_OUTPUT_ROOT` 外置；安装包也保存在外部验证目录。本次未安装、发布或切换当前 Desktop 的插件。

验证边界：本轮新构建在 Windows 官方源码宿主与 Chromium 中验证，未安装到当前运行的 Desktop，也未重新执行付费模型实机用例。`verifiedThrough` 更新为 0.2.2-rc.1，`verifiedRuntimes` 仅记录上述两个实际版本，不代表所有中间版本和平台。删除日志 I/O 故障触发模块隔离时无法依赖墓碑保护，原日志保留供正常重载恢复。检出更新若已快进但激活失败，源码、依赖和产物可能尚未一致切换，需完成保留任务后再重启；测试不构成跨目录或断电原子升级保证。

## 2026-10-30：0.2.4 后续 RC 自动兼容

- 允许加载范围为 `>=0.2.1-rc.5 <0.2.2-0`，开发依赖仍固定 rc.5。
  官方兼容性检查器覆盖 engines 和 peer 回退：放行 rc.5、模拟 rc.6/rc.7、
  `0.2.1` 正式版，拒绝 rc.3 及 `0.2.2` 系列（含预发布）。
- `npm run check:all`：类型、公开内容检查、44 项单元测试和构建通过。
  覆盖缺失服务/方法、初始化失败后的作用域清理、RPC 单次注册、
  只读状态接口的所有者限制，以及未知索引在写入/包装前被拒绝。
- 官方 rc.5 宿主/Chromium 集成 9 项通过，包含宿主和界面六项状态、
  角色设置、并发队友、合成会话完整浏览器删除，以及工程开关两种状态下
  与官方 Team 界面的共存。独立安装的 `.tgz` 也通过同一套 9 项检查。
- 原版 Windows Desktop rc.5 实机确认：宿主和界面六项状态可用，
  工程角色显示 7 项。既有会话的删除菜单可打开预览并取消，
  未确认删除既有会话；合成会话使用所有者 RPC 删除并回读确认不存在，
  临时工作区注册与空测试目录随后移除。测试未调用模型。
- Desktop 已有官方团队界面时复用该界面，避免重复注册 `agent-team`
  语言包；未配置时由插件在独立作用域中延迟挂载打包的官方工厂。
- 通过 Desktop 自带官方管理器替换插件；其他插件直接依赖、启用顺序、
  用户 Cordis 配置及兼容性豁免回读一致。四项 DSH 运行依赖回读均为 rc.5。

模拟未来版本只证明版本门禁放行，不代表已在未来宿主上完成运行验证。
以下为此前固定 rc.5 适配及更早 rc.3 的历史记录。

## 2026-10-30：rc.5 兼容修复

当前源码的 `engines.dsh`、DSH peer、运行及开发依赖均固定为
`0.2.1-rc.5`。旧版 `dsh-agent-preset` 会遮蔽宿主内置预设并被兼容性检查
拒绝，造成 `Unknown agent preset: standard` 和角色 RPC 定义撤回；
此次同步依赖消除了该启动失败，没有添加版本豁免。

- `npm run check:all`：Host/Client 类型、公开内容校验、39 项单元测试及构建通过。
- 未修改的官方 `dsh-v0.2.1-rc.5`，提交
  `b830ec950faba0a46dda564be3e2d854afed94f1`：`npm run build:artifacts`
  的 7 项门禁及 `npm run build:check` 的 2 项类型检查通过；
  `npm run test:stock` 的 8 项真实宿主/Chromium 集成用例通过。
- 最终 `.tgz` 使用 `npm install --ignore-scripts` 安装到独立目录后，
  对该安装产物运行同一套 rc.5 集成用例，8 项通过。
  直接把 Desktop profile 目录接入隔离宿主的尝试因缺少 Desktop 加载器提供的
  Cordis peer 而失败，不能作为可移植安装环境；没有为此修改实际 profile。
- 集成用例使用官方兼容性检查器验证 rc.5 无豁免通过，其他未声明版本被拒绝；
  测试入口也会在启动前拒绝版本不匹配的官方源码目录。
- Windows 原版 Desktop rc.5：通过安装自带的官方 CLI 卸载旧插件、安装本地新构建，
  完整重启后主插件及团队界面组件均为 active，标准预设及工程预设均可读取。
  “工程角色”页显示 7 项角色，无错误提示；四项 DSH 运行依赖回读均为 rc.5。
- 实机验证后恢复普通启动，临时调试端口已关闭，没有新增崩溃日志。
  本次未调用付费模型或删除既有对话；删除验收使用隔离集成环境。

以下为历史 rc.3 验收记录，不代表当前源码仍支持 rc.3。

日期：2026-10-27。环境：Windows、Node.js 24.18.0。

本次使用独立克隆的官方 `dsh-v0.2.1-rc.3`，提交
`1f81c047fc48fa190a683e469daa699857e9afe8`，未应用 `compat/harness`
中的历史补丁。测试启动时额外断言宿主没有 `agents.disposeForDeletion`、
`sessions.reserveDeletion` 和 `sessionPersistence.deleteSessions`。

## 已执行的检查

| 层次 | 检查 | 结果 |
| --- | --- | --- |
| 插件静态与构建 | `npm run check:all` | Host/Client 类型检查、七技能与公开内容校验、19 项单元测试、构建通过 |
| 原版宿主产物 | `npm run build:artifacts` | 7 个产物门禁通过 |
| 原版宿主类型 | `npm run build:check` | Client 与 Host 两个聚合检查通过 |
| 原版隔离运行时与浏览器 | `node tools/harness-integration.mjs .harness/stock` | 6 项通过，使用真实官方 Agent、Team、持久化、Gateway 和 Chromium |
| 无脚本安装产物 | `npm pack --ignore-scripts`，随后 `pnpm add <tgz> --ignore-scripts --offline` | 安装通过；使用安装目录运行同一套 6 项用例，全部通过 |
| Git 安装产物 | `pnpm add git+file:///<repo>#a1e421b --ignore-scripts --offline` | 安装通过，产物与提交一致；6 项集成用例全部通过 |
| Windows 原版 Desktop | 官方 `0.2.1-rc.3` / `be72761ee1a6736ebcdf4f3739363b083ae53c98` | 插件管理器从 GitHub `#v0.2.0` 安装、启用及重启通过 |

## Windows Desktop 实机补充验收

已恢复替换前保留的原版程序，仅恢复安装文件，没有回滚现有配置及历史。
原版 `app.asar` 的 SHA-256 为
`04B32E3A872826BA15CFB2081C6A929A8D4ECAA65E09A2543E5A6B30E2EFF1F0`；
安装插件与测试后的回读校验值不变。

通过 Desktop 插件管理器卸载旧插件，再安装
`github:YaoGUanquan/ai-agent-engine-deepseek#v0.2.0`，
显示版本 `0.2.0`，启用后正常重启。没有替换或修改原版安装包。

新建有明确验收标题的测试会话，使用真实 `deepseek-account / deepseek-flash`
完成简单回复，并实际创建 `backend`、`frontend` 两个官方 Team 队友，
分别收到 `BACKEND_OK` 和 `FRONTEND_OK`。
团队面板显示工程负责人、后端工程师、前端工程师。
测试提示禁止读写工程文件；未要求或执行真实业务修改。

右键删除确认框识别出两个所属队友，取消后完整保留。
确认删除后，三份测试日志在磁盘上消失，公共会话列表移除，
页面刷新及 Desktop 完整重启后均不再出现；删除身份记录已完成。
删除对象仅为本次创建的测试树。

本机补丁构建、测试版及备份的清理命令被执行策略拒绝。
本记录不将磁盘清理标为完成，也不把它当作插件运行依赖。

## 0.2.1 原版 Desktop 升级验证

通过同一 Windows 原版 Desktop 的插件管理器卸载 `0.2.0`，
从 `github:YaoGUanquan/ai-agent-engine-deepseek#v0.2.1`
安装并启用 `0.2.1`，完整重启后验证插件接口正常响应。

升级前后逐项核对，已有会话日志仍在，其他插件依赖及组合顺序保持不变，
用户配置文件和原版 `app.asar` 的校验值不变。
已安装的三个运行入口与发布产物逐字节一致。

本次升级验证没有重新调用付费模型或删除既有对话。
完整双队友和永久删除功能的实机证据沿用上文的 `0.2.0`，
两个版本的运行文件完全一致。测试后恢复正常启动方式，不保留调试端口。

## 对话删除

浏览器覆盖当前打开、归档及包含两个运行中队友的主对话。右键不改变当前选择，
取消保留数据，确认停止任务并删除所属子会话。删除后投影缓存与搜索结果移除，
第二客户端同步更新，页面刷新后不再出现。独立分叉仍能读取继承的历史。

测试还把删除前的合成记录和未完成的已提交删除日志放入新的独立 Host 数据目录，
重新启用插件，验证初始化完成清理、日志文件消失、旧身份恢复被拒绝，
独立分叉仍被保留。只等待 Loader 并不足以证明子服务已初始化；
恢复测试额外等待删除服务实际可用。

接口验证所有者限制、明确确认、伪造范围拒绝、晚创建子会话导致确认过期、
并发确认、首次启用前已存在 Agent 的生命周期保护，以及删除中卸载时先排空操作再恢复接口。
首次安装后需要正常重启一次 Desktop，无需定制构建。

禁用搜索时的索引清理另有 SQLite 测试：只删除指定身份，保留无关记录；
不认识的数据库被拒绝且内容不变。

## 工程协作

Standard 和可选工程 Preset 均能使用工程策略，默认 Preset 不变。
简单任务不会创建队友；两个真实 Team 成员同时运行；任务依赖未完成时不能认领。
既有官方 Team bundle 的人数限制被保留，工程模块可独立关闭。
另通过真正安装产物验证：官方 Team 服务仍在启动时，插件不会注册竞争服务。
该场景不能仅用源码直连证明，因为独立安装的模块类身份与宿主不同。

团队面板与任务负责人按职责显示，支持中英文切换，工具寻址标识不变。
桌面及 390px 窄屏的角色面板、删除确认框已截图检查，
截图在本地 `output/playwright/`，不包含于安装包。

## 证据边界

自动化测试使用原版宿主源码构建及隔离浏览器运行时；上文另记录了
Windows 原版 Desktop 与真实 DeepSeek Flash 的实机补充验证。
未删除既有真实历史；仅按授权更新了插件安装来源和启用配置。
其他平台 Desktop 安装包及任意其他模型的角色选择仍未验收。

安装包随附 `lib/`，不包含宿主补丁及应用补丁工具。
Git 提交、标签、隔离安装及远端发布状态以本次交付结果为准。
当时正式标签 `v0.2.1` 指向 `e46128b`；当时 `main` tip 为 `2db8954`（相对该标签多 1 个文档提交：补齐最新版安装确认与 Desktop 升级验收）。正文中 `a1e421b` / `v0.2.0` 相关条目仍为当时验收证据，予以保留。
这份记录不代表官方全量回归或所有平台、所有模型均已验收。
