# 浏览器验收

先检查本会话实际可用的宿主浏览器/预览工具及其 schema，再优先用目标项目已有的测试 runner。文件展示不等于交互验收。交互验收可用本技能的 browser.mjs，参数为场景 JSON 和输出报告路径。工程模式先解析登记的 docsRoot，并使用 `node <技能目录>/scripts/browser.mjs scenario.json browser-report.json --artifacts-root <docsRoot>`；此时场景、报告与截图均限定在该真实目录下，参数中的相对路径相对此目录解析，越界路径或链接会被拒绝。省略选项保留上游 CLI。报告拒绝覆盖已有文件。在本机使用临时数据及隔离会话。选择 auto、obscura、slipwing 或 playwright。auto 先探测 Obscura（用户自装优先，其次 DSH_HOME 内置副本），再按 Windows x64、Node.js 22.13+ 探测 Slipwing 0.5.0，最后尝试 Playwright CLI。若本会话存在 `mcp__obscura__*` 工具，交互验收优先直接调用；否则用 browser.mjs 的 `tool=obscura`。Obscura 路径可用 `scenario.obscuraPath` 或 `AE_OBSCURA_BIN` 指定；设置 → 浏览器验收可查看用户自装、插件内置、已安装副本和当前生效版本。其他宿主可直接用可用的浏览器工具。工具缺失时报告阻塞，静态检查只提供对应级别的证据。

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
