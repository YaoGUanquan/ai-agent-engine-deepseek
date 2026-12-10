# 浏览器验收

先由主代理发现并优先使用现有 DSH 宿主浏览器、画板和预览能力；按返回的工具 schema 调用，不猜工具名，不为预览另起画板或替代宿主服务。也可复用目标项目已有的测试 runner。宿主和项目都无合适入口时再使用以下 CLI 回退。交互验收可用本技能的 browser.mjs，参数为场景 JSON 和输出报告路径。在本机使用临时数据及隔离会话。选择 auto、obscura、slipwing 或 playwright。auto 先探测 Obscura（用户自装优先，其次 DSH_HOME 内置副本），再按 Windows x64、Node.js 22.13+ 探测 Slipwing 0.5.0，最后尝试 Playwright CLI。若本会话存在 `mcp__obscura__*` 工具，交互验收优先直接调用；否则用 browser.mjs 的 `tool=obscura`。Obscura 路径可用 `scenario.obscuraPath` 或 `AE_OBSCURA_BIN` 指定；设置 → 浏览器验收可查看用户自装、插件内置、已安装副本和当前生效版本。其他宿主可直接用可用的浏览器工具。工具缺失时报告阻塞，静态检查只提供对应级别的证据。

```json
{
  "tool": "auto",
  "url": "http://127.0.0.1:5173/",
  "syntheticEvidence": true,
  "steps": [
    {"action": "expectText", "text": "提交"},
    {"action": "fill", "target": "input[name=title]", "value": "测试标题"},
    {"action": "click", "target": "button[type=submit]"},
    {"action": "expectText", "text": "已保存"},
    {"action": "screenshot", "name": "saved.png"}
  ]
}
```

浏览器会使用测试专用会话。可分别用 AE_OBSCURA_BIN、AE_SLIPWING_BIN 和 AE_PLAYWRIGHT_CLI_BIN 指定已安装 CLI 的受信任绝对入口；AE_BROWSER_CONFIG 可指定 browser.json 路径。Playwright CLI 使用循环地址，离线文件可用项目中的 Playwright runner 验证。远程目标需明确授权和验证数据隔离后，才可设置 authorizedRemote。截图限定在合成测试数据中。报告保留步骤类型、结果和附件名，输入值与页面快照内容留在本地浏览器会话中。页面行为失败后保留原结果。

可选 `--artifacts-root <docsRoot>` 将相对场景路径、报告与截图放到外部产物目录；不带时保持当前目录行为。先解析项目 docsRoot，再调用 `node browser.mjs scenario.json out/browser-report.json --artifacts-root <docsRoot>`。产物路径须在该根目录内，符号链接越界同样拒绝。
