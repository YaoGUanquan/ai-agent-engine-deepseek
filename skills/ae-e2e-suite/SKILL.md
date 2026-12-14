---
name: ae-e2e-suite
description: 用户明确要求 ae-e2e-suite 或 AE 项目级 E2E 工程时，组织端到端基础设施、套件和 CI。Use when explicitly asked for ae-e2e-suite or AE project-wide end-to-end infrastructure and CI.
license: GPL-2.0-only
compatibility: Instructions and optional Node.js 20+ verification scripts; uses the target project's browser framework, application lifecycle and CI provider.
---

# 项目级端到端工程

面向项目级测试组织和持续运行；单个用例执行不需要此规模的工程改动。在 AI Agent Engine 工程模式中，主控可按职责调用本技能；普通会话仍须用户点名。作为队友时先读 [队友任务约定](references/teammate.md)。

围绕必须通过真实界面验证的业务路径，复用已有 runner、fixture 和 CI。按风险、项目规模和可用资源确定冒烟范围、套件组织、并发、超时和附件保留。不重复覆盖在更低测试层已充分验证的行为。

按[套件设计](references/suite-design.md)检查隔离、启动和清理、会话、证据及失败退出。保留现有 CI 检查名，按授权接入。验证代表性链路和受影响的失败路径：断言失败、setup 失败、零用例、缺配置或清理失败都不能误报成功。

只在复杂决策尚未批准且影响契约时澄清；复用用户已经批准的计划，不重复阶段确认。不得因调用技能扩大为全流程或全项目生产扫描。

独立调查可并行，共享资源的冲突写入串行处理。缺浏览器、测试依赖或隔离条件时继续可独立完成的检查，明确运行缺口。只执行时不修改套件或产品。

失败分类为产品、测试、规格、环境；根据证据修复获准范围，不放宽断言、重写快照或堆重试掩盖问题。真实外部副作用、Git 写入和部署不由测试基建请求自动授权。没有实际运行就不宣称套件、覆盖率或真实宿主行为已经通过。

有新证据、不同方案或环境变化时复验相关路径。日常任务在会话中报告入口、覆盖范围、命令、结果、隔离机制和维护方式。交付涉及跨模块契约、权限或持久化行为的变更，或用户、项目要求门禁时，用[交付检查](references/delivery-gate.md)执行必跑项并生成报告。

交互验收先发现并优先使用现有 DSH 宿主浏览器、画板及预览能力，按实际工具 schema 调用，不猜工具名。若本会话存在 `mcp__obscura__*` 工具，优先用 Obscura MCP；否则再用本机浏览器。项目已有 runner 可复用；宿主与项目均无合适入口时可用本技能的 [本机浏览器验收](references/browser.md)。

宿主支持且符合用户指令时，可在当前任务范围内使用原生子代理，并遵守队友任务约定。简单任务直接完成，独立子任务可并行；同一文件或共享资源上的冲突写入串行处理。主代理负责协调、整合结果和最终验收；委派不扩大授权范围。
