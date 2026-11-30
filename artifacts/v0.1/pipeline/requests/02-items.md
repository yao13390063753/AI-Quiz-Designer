# pipeline / 02-items.json

根据冻结brief与蓝图生成初版quiz JSON，原样保留初版。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
