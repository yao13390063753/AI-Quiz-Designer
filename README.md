# AI Quiz Designer · V0.1

把一个趣味测试创意，变成设计依据可追溯、可以试答和修订的测试。当前已有可离线体验的原型与最小 Quiz Design Engine，暂不做注册、数据库、支付或正式部署。

**先体验：直接打开 [dist/index.html](dist/index.html)。** Windows 也可双击仓库内的 **打开原型.cmd**。页面、两份题库和评分逻辑都已内嵌，不需要 API、安装依赖或启动服务器。GitHub 网页会显示文件源码，请先下载仓库 ZIP 并解压，再打开文件。

## 你会体验到什么

主题是 **“如果你接管一家午夜奇遇旅行社”**。两套测试各 10 题，分别由直接生成与多阶段流程创作。每套包含 4 道情境题、4 道取舍题、2 道程度题；不是把所有题写成四档量表。

1. 随机安排两套测试的顺序，答题时只显示“测试一 / 测试二”。
2. 正常作答、返回改选或跳过，完成后查看本次选择的结果；回答不足或倾向接近时不强行分类。
3. 每套结束后二遍回看，标记多个选项都合适、没有合适答案、题意不清、无聊或映射明显，并可补充文字和趣味性评分。
4. 完成两套反馈后揭晓来源与具体修改，下载完整 JSON 反馈。

反馈尽力保存在当前浏览器；浏览器禁用本地存储时仍可体验，但关闭前应导出。未评价与“没有问题”分别保存。页面不发送反馈、不调用网络服务。源代码可以查看来源，属于体验层面的隐藏，不能视为严格实验盲法。

## 样例与自动化边界

本次没有配置或调用外部模型 API。两套内容由当前 Codex 会话实际创作：Baseline 是一次完整创作，Pipeline 独立按蓝图、初稿、单题审计、8 个合成场景、全局审计、修订和复审依次保存。初稿没有被最终版本覆盖。

`examples/` 保存的是这些真实的会话产物。`run` 命令导入并重放它们，**不会生成新题**。`prepare/respond` 可为新的手动 Codex 创作输出阶段请求、逐步导入新响应。这些都不是自动模型 API 工作流；准确 API 模型编号、token 与单份成本未知，不能把没有外部 API 账单写成“模型成本为零”。

本次保留实际产物、创作说明与提示摘要；引擎生成的 `requests/` 属于重放/手动流程请求模板，不声称是原始 API 请求。未来 API provider 需另行实现预算、价格记录、限额和失败处理，**付费调用前先明确预算**。

这是一套主题、每种流程一份样例的开发验证。模型自审和 8 个合成场景不等于真人反馈；目前不能报告 Pipeline 胜出。原 [18 卷 / 36 人方案](EVALUATION.md) 保留，V0.1 不执行。详见 [V0.1_REPORT.md](V0.1_REPORT.md)。

## 运行和开发

直接体验无需 Node。开发与运行引擎使用 **Node.js 22 或更高版本**，运行时无第三方依赖。

```sh
# 重新打包离线网页
npm run build

# 可选：本机 HTTP 服务，默认 http://127.0.0.1:4173
npm start

# 评分、数据结构、追溯、工作流和本地服务测试
npm test

# 重放已保存的 Codex 样例到新的 runs/ 目录，不调用模型
npm run samples

# 重算评分可达性检查，不是真人题项分析
node scripts/analyze-samples.mjs
```

可选的浏览器开发验收：

```sh
npm ci
npm run test:browser
```

浏览器脚本默认使用本机 Chrome，无需另下载浏览器；PowerShell 可用 `$env:BROWSER_CHANNEL='msedge'` 选择已安装的 Edge。测试产物进入忽略的 `test-results/`，自动填入的测试反馈不作为真人数据发布。

## 为新创意分阶段创作

复制并修改 [brief.json](examples/midnight/brief.json) 的主题、情境、题槽与结果文案。V0.1 评分实现仅支持 `novelty` / `structure` 两维；其他构念需要扩展并测试评分模块，不会被静默兼容。

```sh
node cli.mjs prepare --flow pipeline --brief examples/midnight/brief.json --out runs/my-new-quiz
node cli.mjs status --out runs/my-new-quiz
```

读取命令返回的阶段请求文件，将它交给 Codex 或自行编写响应，保存为 JSON 后导入：

```sh
node cli.mjs respond --out runs/my-new-quiz --response path/to/new-stage-response.json
```

重复到完成；每次返回下一阶段请求路径。Baseline 用 `--flow baseline`，只需要完整题卷响应。两种流程共用 brief、校验和评分契约。输出目录不得重名，防止覆盖历史；被拒绝的响应也保留到 `attempts/`。异常强制终止若留下 `.writer.lock`，应先确认没有运行中的写进程，再处理该运行目录。

## 简单架构

| 位置 | 职责 |
| --- | --- |
| `engine/scoring.js` / `validation.js` | 严格数据检查、固定评分；网页与 CLI 共用 |
| `engine/workflow.js` | 阶段编排、手动导入、原始响应、哈希与修订关系检查 |
| `engine/providers.js` | 已录制 Codex 产物适配器；未配置 API 明确失败 |
| `cli.mjs` | `run`、`prepare`、`respond`、`status` |
| `examples/midnight/` | 共用简报、Baseline、Pipeline 七阶段与来源说明 |
| `artifacts/v0.1/` | 本次运行清单、原始响应与确定性检查结果 |
| `web/` → `scripts/build.mjs` → `dist/index.html` | 原生 HTML/CSS/JS，输出可直接打开的单文件 |
| `tests/` / `scripts/browser-test.mjs` | 单元、工作流与真实浏览器软件验收 |

每题仅对一个主维度计分，选项权重 −2 到 +2；维度分是已答权重的均值除以 2。每维至少 3 个有效答案才能分类；归一分数落在 ±0.2 内保留混合倾向。跳过不按中点计分。权重和阈值是透明设计约定，未经心理测量校准，结果不是概率。

## 保留的研究

- [RESEARCH.md](RESEARCH.md)：理论、产品、开源与题例，区分证据、推断和待验证假设。
- [DESIGN_PRINCIPLES.md](DESIGN_PRINCIPLES.md)：设计、审计和追溯原则。
- [EVALUATION.md](EVALUATION.md)：原完整实验，当前暂缓。
- [ROADMAP.md](ROADMAP.md)：长期路线；当前优先低成本验证可用体验。

趣味分类不作心理诊断或稳定人格承诺。下一步先收集实际试答卡点，再决定哪些审计环节值得自动化、是否扩展模型 API 和维度。公开仓库暂未指定开源许可证；正式复用前需明确许可。不要提交真人原始反馈、联系方式或密钥。
