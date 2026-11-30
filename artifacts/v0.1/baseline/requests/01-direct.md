# baseline / 01-direct.json

直接生成完整题卷JSON，严格遵守brief与quiz schema。不进行审计或迭代。保留诚实基线，不故意降低质量。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
