# pipeline / 07-final-audit.json

对最终题卷输出findings数组及未解决问题。区分自评与真人证据；不可宣称已证实提升，不再修改quiz。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
