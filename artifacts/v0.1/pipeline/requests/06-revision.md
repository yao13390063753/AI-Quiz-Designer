# pipeline / 06-revision.json

返回{quiz,changes}。每个修改记录itemId、已有findingIds、before、after、reason；改变题目与题卷必须增加version，保留评分契约。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
