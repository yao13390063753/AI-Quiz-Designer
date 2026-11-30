# pipeline / 04-simulation.json

输出synthetic:true和scenarios数组，使用多样行为情境试答、记录难选/无适合选项。仅为模型合成压力测试，不是真人或代表性人群。

读取同名 JSON 中的 brief、contract 和全部 previous。只输出该阶段 JSON，并保存为外部响应文件，然后使用 cli.mjs respond 导入。这个请求不是一次 API 调用。
