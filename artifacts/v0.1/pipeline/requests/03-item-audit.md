# pipeline / 03-item-audit.json

审计初版每道题，输出findings数组：id、itemId、severity、具体证据/反例、建议。允许无发现，不能宣称真人验证。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
