# pipeline / 05-global-audit.json

审计覆盖、重复、映射和体验负担，输出findings数组；每个发现有稳定id。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
