---
name: ae-e2e-test
description: 用户明确要求 ae-e2e-test 或 AE 用例级端到端测试时，执行已有浏览器用例或编写后执行。Use when explicitly asked for ae-e2e-test or AE browser-case execution, authoring and evidence.
license: GPL-2.0-only
compatibility: Instructions and optional Node.js 20+ verification scripts; requires the target project's browser test runner, browser and isolated application.
---

# 用例级端到端测试

在 AI Agent Engine 工程模式中，主控可按职责调用本技能；普通会话仍须用户点名。作为队友时先读 [队友任务约定](references/teammate.md)。

| 模式 | 行为 |
| --- | --- |
| `mode=test-only` | 运行明确选择的现有脚本和配置，只收集证据，不改脚本或产品代码 |
| `mode=script` | 在项目现有测试目录编写或更新目标用例，然后执行并核验结果 |

显式模式优先；“只跑已有脚本”使用前者，“编写并运行”使用后者。缺省且已有对应脚本时先执行；需要新建时先确认请求已包含编写范围。

按目标用户动作和预期结果选择相关用例。编写时复用项目 fixture、选择器和认证封装，按[用例与证据](references/cases-and-evidence.md)断言实际行为。运行前证明应用使用测试拥有的临时数据源或明确授权的隔离环境。登录态、URL 和服务健康不能证明隔离。

优先使用项目 runner。检查实际报告，必要时读取截图或 trace 核对画面和断言。记录命令、收集和各状态数量、退出状态与附件位置。零用例或全局 setup 失败不得报通过。

区分产品、测试、规格与环境原因。只执行模式仅报告；编写模式可修有证据支持的测试问题。仅在出现新证据、不同方案或环境变化时复验受影响用例，复用其余有效证据。超出授权的产品修复只报告根因与边界。

不得删除断言、无理由跳过、加重试或擅自更新视觉基线掩盖失败。缺少浏览器、认证或隔离条件时标记阻塞，不声称实际验收通过。敏感认证与取证材料保持本地私密；Git 写入和外部发布另需授权。

日常任务在会话中汇报。交付涉及跨模块契约、权限或持久化行为的变更，或用户、项目要求门禁时，用[交付检查](references/delivery-gate.md)执行必跑项并生成报告。

交互验收先发现并优先使用现有 DSH 宿主浏览器、画板及预览能力，按实际工具 schema 调用，不猜工具名。若本会话存在 `mcp__obscura__*` 工具，优先用 Obscura MCP；否则再用本机浏览器。项目已有 runner 可复用；宿主与项目均无合适入口时可用本技能的 [本机浏览器验收](references/browser.md)。
