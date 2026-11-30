# pipeline / 01-blueprint.json

记录蓝图：维度定义、槽位、结果/评分依据和设计约束。不能改变brief中的评分契约。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
