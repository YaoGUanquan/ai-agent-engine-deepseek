# 来源与第三方声明

本项目以 GPL-2.0-only 分发，完整许可证见 [LICENSE](LICENSE)。

## 直接参考项目

本项目基于 [AI Agent Engine for Codex](https://github.com/YaoGUanquan/codex-ai-agent-engine)
的工程技能设计，适配 DeepSeek Harness 的原生插件和 Agent Teams。
八项工程技能参考并改编自该项目的 `0.8.0` 版本与 main `59a2d1c`，固定参考提交为
`59a2d1c65442ddc50a8ef99113537df0b274a171`。包含 SQL 按引擎审查
（`8da70dc`）、关联数据去重与批量组装（`cb0bbab`）、前后端默认 Lint、
交付门槛、浏览器验收、Spring Boot 画像及可编辑需求原型；v0.8.0 起补充
Java、Python、Go、Rust、C、C++、C# 与前端 JS/TS、Vue、React、设计、性能专题，
以及高推理反例和停止条件，并保留 DSH 专用协作约定。

后端数据说明链接到 PlanetScale database-skills 的固定公开版本
`f6ed002d03084cb39c01d1d58904d47a36f5322a`，仅作资料引用；未复制其代码。
原型模板声明的第三方依赖在生成工作区单独安装，依赖版本及来源随模板锁文件提供。

Codex 版项目将 [jiangqiang1996/ai-agent-engine](https://gitee.com/jiangqiang1996/ai-agent-engine)
列为能力划分的灵感来源，并声明其指令为独立实现。此处保留该历史来源，
不将它描述为本插件的直接适配项目。

## DeepSeek Harness

插件运行时基于 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
的原生插件、Agent Teams 和持久化能力。JSONL 目录编码参考官方提交
`1f81c047fc48fa190a683e469daa699857e9afe8`，上游版权归 DeepSeek，
许可证为 MIT，全文见 [上游许可证](compat/harness/LICENSE.upstream)。

浏览器产物包含 MIT 许可的团队界面工厂：内联 `0.2.2-rc.1` 的
`@deepseek-ai/dsh-experimental-client-ui-agent-team`（与 0.2.x 宿主浏览器模块表一致），
缺少该包时改用官方 `@deepseek-ai/dsh-client-ui-agent-team`；正常 0.3.0 宿主由自身
团队界面行提供 UI，插件不重复挂载。构建基线为 `dsh 0.3.0-rc.1`，在插件自己的
可释放模块范围内延迟挂载，以隔离初始化失败。上游版权和许可同上。

`compat/harness` 保留了 `0.1.x` 使用的历史兼容补丁，其中包含 MIT
许可的上游代码上下文。当前插件安装包不包含该补丁，
无需修改用户的 Desktop。

## Zod

浏览器构建产物包含 MIT 许可的 Zod，全文见 [Zod 许可证](licenses/zod.txt)。

## Obscura

浏览器验收可选使用 [Obscura](https://github.com/h4ckf0r0day/obscura) `0.2.8`
（Apache-2.0），全文见 [Obscura 许可证](assets/obscura/LICENSE)。Windows x64
压缩包作为独立可执行文件随插件发行包分发，安装到用户数据目录后由插件调用；
它不与插件代码合并，也不改变 Obscura 自身的许可证。用户自装的 Obscura
优先使用，插件不会覆盖或修改用户文件。

## 补充设计参考

工程角色指令由本项目编写。2026-10-27 开发时也查阅过以下公开的
Grok Bot 市场介绍与模板，作为任务分工和协作约定的补充参考：

- Engineering Lead: https://x.ai/bot/marketplace/bots/engineering-lead
- Lingxi's Engineer Bot: https://x.ai/bot/marketplace/bots/engineer-bot
- Nightly Audit Engineer: https://x.ai/bot/marketplace/bots/nightly-audit-engineer
- Projects Manager: https://x.ai/bot/marketplace/bots/projects-manager

采用的设计要点包括任务归属、限定委派范围、按证据验收、复用队友和根因调查。
没有逐字复制这些模板，也没有引入其外部任务板、定时任务、云端代理、
自动合并或自动部署机制。

本项目不代表 DeepSeek 或 xAI，也不表示获得其官方背书。
