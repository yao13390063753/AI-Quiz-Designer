# 研究：方法、题例、产品与 AI 工作流

研究快照：**2026-12-01**。本次范围是官方方法指南、原论文、产品官网和 GitHub 源码/许可证的定向调研，不是系统综述或产品排名。未购买服务、未运行第三方项目、未开展本项目生成实验和真人研究。

阅读约定：**[证据] / 已有证据** 为可追查材料；产品材料只证明厂商披露了功能。**[推断] / 设计建议** 为迁移判断。**[假设] / 待验证** 为未检验效果。**[方案]** 为本项目提出的操作规则。每条研究证据的适用范围与局限随结论说明。

## 研究结论概览

- 方法基础较成熟：先定义解释与用途，再做题项、预试和证据收集。但没有现成标准能自动保证一套 AI 中文趣味测试高质量。
- 优质题项的可借鉴部分是清楚的任务、相容的选项和可核对的评分依据；翻译、改写或娱乐化后不能继承原测量工具的效度。
- 现有产品已覆盖 AI 人格测试、结果先行设计和迭代；部分教育工具已做题项缺陷检查。差异化仍待实测。
- LLM 审计与模拟有方法依据，也有已知偏差；下一步以独立人工和真人体验检验实际收益。

具体评价与实验见 [EVALUATION.md](EVALUATION.md)，设计规则见 [DESIGN_PRINCIPLES.md](DESIGN_PRINCIPLES.md)。

# 第一部分：理论与题例

## 1. 先区分三种产品承诺

| 类型 | 用户实际获得什么 | 质量评价重点 | 本项目边界 |
|---|---|---|---|
| 叙事娱乐分类 | 按公开规则获得角色、风格或故事路线 | 可理解、选择顺畅、结果解释与答案相符、体验有趣 | 首期主范围；标签不代表真实人格类型 |
| 偏好画像 | 在限定情境中的自陈倾向 | 维度定义、选项到维度的解释、跨题覆盖、真人理解 | 可探索，但不把短测结果宣称为稳定特质 |
| 严肃心理测量 | 对特定人群、用途作可检验的分数解释 | 内容、作答过程、内部结构、与其他变量关系等证据；可靠性与公平性 | 另设验证项目；不由本娱乐工作流自动升级 |

**[证据]**《Standards for Educational and Psychological Testing》强调，效度针对特定分数解释与用途；应先说明人群、构念、场景与使用方式，并为相关解释收集证据。来源 TH1，2014 版，印刷页 11–31，尤其标准 1.0–1.2。

**[推断/方案]**「你是哪种咖啡」可以只是偏好到角色的规则映射，不必假定咖啡类型是人的潜在心理实体。反映式量表则假定同一潜在特质会影响多个题项，项目间相关才具有相应理论意义。娱乐分类可以混合若干偏好输入；不能因此对整套题机械计算一个 alpha 并宣称「科学」。不要未经建模就把所有娱乐题库称为形成式量表。

## 2. 从成熟方法中迁移什么

### 2.1 构念与内容蓝图

**[证据]**Boateng 等（2018）的量表开发方法综述将工作区分为题项开发、量表构建与评价，强调先界定领域，再预试、收集数据和检查结构。文章不是系统综述，也不是针对 AI 趣味题的实验。来源 [TH2](https://www.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2018.00149/full)。

**[推断/方案]**每个测试先建立一页蓝图：目标体验、目标人群、可以解释的内容、不能解释的内容、维度定义及反例、结果原型、题项覆盖表、缺失答案规则。每个维度既写「是什么」，也写「不是什么」；例如探索偏好不等于智力或经济能力。题目数量应从覆盖需求产生，不先定十题再事后找理由。

### 2.2 问卷措辞与选项结构

**[证据]**Pew 的方法说明指出选项应覆盖合理答案，避免重叠、双重问题与诱导措辞；题序、选项顺序及措辞都会影响答案。有序刻度的顺序本身传递信息，不应像无序类别一样逐项打乱。来源 [TH3](https://www.pewresearch.org/writing-survey-questions/)。

**[推断/方案]**区分两种互斥：年龄区间等事实类别应逻辑上不重叠；行为偏好通常能同时成立，不能靠单选按钮制造互斥。后者应增加明确的时间、资源和「首先／最接近」规则，或改用分别评分、多选或排序。即使写了「最接近」，仍要用真人检查是否存在严重两难。多维强制选择可以是有意设计，但要声明比较任务和评分模型；「所有题都必须单维」不宜成为机械规则。

**[假设]**有限选项的覆盖程度、社会赞许偏差及中文措辞的理解一致性，均不能从英文指南或 AI 审核直接推定。

### 2.3 认知访谈

**[证据]**CDC CCQDER 用认知访谈了解理解、回忆、判断、选择答案的过程；通常目的性招募，目标是发现问题而非估计总体发生率。其方法页给出的常见研究规模为 20–50 人。来源 [TH4](https://www.cdc.gov/nchs/ccqder/question-evaluation/cognitive-interviewing.html)。

**[推断/方案]**正式试点前可先做 6–8 人的预算内方法试跑（可选；正式试点采用 EVALUATION.md 的 12 人访谈计划），明确不代表达到饱和或完成正式验证；按不同生活经历、语言理解和题材熟悉度招募，至少保留反例。先让参与者独立答题，再中性追问，避免主持人提前解释「正确理解」。访谈提纲：

1. 用自己的话说这题在问什么。
2. 回答时想到哪件事、哪个时间段？没有相关经历时如何处理？
3. 哪两个选项最接近？为何最终选这个？
4. 有没有没有被覆盖的答案？可以怎样表述？
5. 你认为这个答案会把结果带向哪里？这是你的猜测还是题面直接告诉你的？

记录原话或经同意的摘要、问题位置、理解类型、严重度、建议修改、修改版本与复核结果。先编码「误解／回忆困难／无法判断／选项映射困难」，再归纳新问题；允许「没有发现问题」。这份提纲是本项目草案，不是照搬或获得认证的 CDC 工具。

### 2.4 题项分析：什么时候用哪些指标

**[证据]**量表开发文献讨论题间相关、校正后的题目—总分相关、结构检验与重测等方法；这些工具依赖对所测构念和数据结构的假设。来源 [TH2](https://www.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2018.00149/full)。Sijtsma（2009）说明 alpha 不能用来证明题库的内部结构或单维性。来源 [TH5](https://pubmed.ncbi.nlm.nih.gov/20037639/)。

**[推断/方案]**首期先分析单题跳过率、无适合答案率、多个同样适合率、回答耗时分布、选项使用率、访谈中的误解，以及题库覆盖。对耗时须区分页面闲置、阅读困难和认真思考；高熵、选项均匀或均衡的结果类型分布都不天然等于好题。不要为了分布均衡制造虚假权重。

只有在明确测同一特质的分量表、真人数据充足且模型适用时，才考虑题目—分量表相关、因子分析、可靠性等；校正相关必须从总分中去掉该题，避免自相关。删除低相关题前检查是否删掉了必要内容。不要把整库不同维度强行汇成一个总分。无正确答案的偏好题不能套用知识题的「答对率＝难度」或「错误选项效率」。IRT、测量不变性与差异题项功能属于以后有明确测量承诺和适当样本时的工作，不是初期短题库小样本试跑的合格证。

### 2.5 强制选择与抗猜测

**[证据]**Ng 等（2021；2020 年在线发表）报告多维强制选择量表的研究；传统强制选择评分会产生个体内相对分数的限制，其研究中的新格式也没有显示比 Likert 格式更抗伪装。来源 [TH6](https://pubmed.ncbi.nlm.nih.gov/32208939/)。这是特定量表与样本的结果，不能推导出所有强制选择都无效或都有效。

**[推断/方案]**不能声称「选项都很好」「不同 AI 扮演角色」就消除了社会赞许偏差。避免直接把结果名放进选项，采用等尊重的行为描述；仍须保证用户知道这是一项娱乐偏好测试。结果标签不显眼只是体验目标，不能为了隐藏意图加入与目标无关、无法解释的诱饵题。可分开记录「能猜测映射」和「能有意操控结果」；后者需要独立测试条件，不能由猜测率替代。

## 3. 真实公开题项：可以借鉴，但不能移植效度

下表是有出处的小型教学样本，并非系统抽样的「优质题排行榜」。IPIP 样例来自有明确量表与计分键的项目库，不能说其中每个单题在任何语言和人群都已单独验证。TH7 原站题项引用合计 10 个英文词；TH3 坏题引用 15 个英文词。

| 来源与原题节选 | 观察 | 本项目可学什么及局限 |
|---|---|---|
| IPIP Big-Five Factor Markers：`Start conversations.` | 外向性正向计分；短小且聚焦具体行为 | 一题只表达一个主要行为；仍要核查「主动开口」在文化、职责和场景下的差别 |
| 同一 IPIP 页面：`Don't talk a lot.` | 外向性反向计分 | 计分方向明确可追踪；反向措辞并非自动消除偏差，中文否定可能增加理解负担 |
| 同一 IPIP 页面：`Pay attention to details.` | 尽责性正向计分 | 与前两题分属不同维度；不能因为都听起来积极就加进同一个总分 |
| Pew 明确用于说明双重问题的示例：`How much confidence do you have in President Obama to handle domestic and foreign policy?` | 对内政与外交的信心可能不同，却只要求一个答案 | 拆成两个问题后才可分别解释；这是方法页展示的缺陷例，不能说 Pew 当前问卷普遍存在该错误 |
| Interact 官网营销演示：`What type of work environment energizes you the most?`；`Solo / Collaborative / Creative` | 前两项区分合作方式，后一项描述创造性；创造性工作也可能独自或协作完成 | 本项目审读认为存在维度混杂与可同时符合的风险；只是官网演示，不代表产品内每套测试或该公司的整体质量。来源 TH10 |
| Questgen.ai 开源 README 的 MCQ 输出：`What is Sachin Ramesh Tendulkar's career?`；答案 `cricketer`，干扰选项 `Brett Lee / Footballer / International Cricket` | 干扰项混有人名、职业和运动类别，不能在同一语义层级比较；README 另将正确答案存于 answer 字段，所以不把 options 单独缺正确项误判成发布题无正确答案 | 属于知识问答实例，可展示生成后审核的必要性；不能外推为该项目所有输出，更不代表今天商业站点的模型质量。固定 README 版本见 TH11 |

IPIP 的计分说明把五档准确程度按正反键转换后求和，提供可核对的规则；这里仅学习规则透明性，不直接使用它给本项目原型结果背书。来源 [TH8](https://ipip.ori.org/newScoringInstructions.htm)。IPIP 官方声明其题项和量表属于公有领域；这不意味着其他商业测试或题库也可直接复制。来源 [TH9](https://ipip.ori.org/newPermission.htm)。翻译、改写、缩题、改选项或改用途之后，需要重新评估相应解释，不能继承原量表的全部证据。

## 4. 原创低质／改写对照：仅为设计假设，尚未真人验证

以下坏题与改写均由本项目为教学创作，不冒充市场产品中的真实坏题。改写仅减少已识别的缺陷，不等于已证明高质量。每一组都保留尚待验证的问题。

| 缺陷 | 原创低质题 | 原创改写与初步映射 | 仍需验证 |
|---|---|---|---|
| 选项重叠、缺时间范围 | 「你多爱主动聊天？A 偶尔 B 有时 C 经常 D 很多时候」 | 「过去 7 天中，你有几天主动向熟人发起非工作／学习必需的聊天？A 0 天 B 1–2 天 C 3–4 天 D 5–7 天；另设记不清／不愿答。」可暂作主动联系频率 0–3 分；特殊项不计分 | 机会、时差与忙碌程度影响答案；不能直接推断外向性。区间改写并没有解决构念混杂 |
| 双重问题 | 「你会提前安排周末而且从不迟到吗？」 | 拆分；若只测事前规划，可问「最近一次你可以自行安排的半天休闲活动，出发前安排到了什么程度？A 未定活动 B 只定主要活动 C 主要活动和大致时间 D 活动和具体时序；另设无相关经历。」暂作规划详细程度 0–3 分 | 「详细」是否被误解成「更好」；活动复杂度是否影响选项。守时应另题处理 |
| 混合维度、标签暗示 | 「陌生城市里你会怎样？A 好奇探索 B 温柔陪伴 C 理性计算 D 懒得出门」 | 「在安全、预算和时间相近、且你愿意出门的前提下，空出的 1 小时你更想 A 重访很喜欢的地点 B 去一个没去过但已了解的地点 C 随走随决定；另设都不合适。」拟比较熟悉偏好与探索方式；映射暂不锁定 | B 与 C 是否同一条连续轴并不确定，应先访谈；无证据时不要强行按 A/B/C 计成 0/1/2 的单维分数 |
| 场景不适用、选项漏人 | 「周末你喜欢 A 派对 B 酒吧 C 大型聚餐 D KTV」 | 若目标是社交休闲形式，先问是否愿意在可支配休息时间社交；愿意者分别回答人数规模（一对一／3–5 人／6 人以上／无明确偏好）与媒介（线下／线上／两者结合／无明确偏好）；保留其他答案入口。记录不愿社交与无可支配时间为不同情况，不默认低社交分 | 分支和拆题是否增加负担；人数区间如何被理解、是否遗漏常见情况。增加「其他」只是发现缺口，不是覆盖合格的保证 |
| 道德诱导、理想答案明显 | 「队友遇到问题，你会 A 无私帮助 B 自私地不管吗？」 | 「你与队友各有一项今晚截止的任务；对方提出求助。你通常最先会 A 问清具体卡点 B 说明自己可用的时间 C 一起确认任务优先级；另设没有相似经历／以上均不合适。」拟观察第一沟通动作，不推断善良程度 | 三项仍可能依次全部执行；需验证『最先』是否确实可回答，以及能否支持任何有意义的结果区分 |
| 任意映射、过度解释 | 「选红色说明你具有领袖人格，选蓝色说明你理性冷静」 | 若坚持用颜色，明确只按配色偏好分配故事徽章，结果写「你这次选了偏暖的配色，因此获得火焰徽章」；若要测决策方式，则换成有理论依据的行为题并另行验证 | 徽章是否有趣、规则是否让人满意；色彩与人格之间的联系不能凭 AI 解释成立 |

**[推断/方案]**全局审计应再检查同一情境是否反复出现、不同题是否共享几乎相同的行为、题序是否泄露下一题答案，以及权重是否使某结果不可到达。两题答案不一致可能来自情境差异，不能自动判定用户矛盾或不诚实。正向／反向措辞相似也不一定是必要的复测，可能只是重复负担。

## 5. 待验证假设清单

- H-T1：明确限定场景与选择规则，会降低真人报告的选项重叠／无适合答案比例，但也可能使题干更长。
- H-T2：蓝图先行会提高可解释映射与内容覆盖，但可能减少出乎意料的趣味性，需要双指标评价。
- H-T3：认知访谈能发现 AI 静态审核未发现的文化与生活经历缺口；不能假设几个人就能估计缺口的人群比例。
- H-T4：引入透明、较温和的结果解释能降低虚假科学暗示；是否降低娱乐吸引力仍需真人反馈。

## 6. 来源登记

全部为本次实时检索／打开；访问日期均为 2026-12-01。除明确标注外，资料只用于方法依据，没有运行其代码、复制整份量表或完成本项目实测。

- **TH1** — AERA, APA, NCME. (2014). *Standards for Educational and Psychological Testing*. 联合专业标准；本次读取官方 PDF，使用第 1 章关于分数解释与用途的要求。[官方全文](https://www.testingstandards.net/uploads/7/6/6/4/76643089/standards_2014edition.pdf)。使用的是 2014 版，未声称这是最新已出版版本。
- **TH2** — Boateng, G. O., et al. (2018). *Best Practices for Developing and Validating Scales for Health, Social, and Behavioral Research: A Primer*. Frontiers in Public Health, 6, 149. 方法综述；原文声明不是系统综述。[出版商全文](https://www.frontiersin.org/journals/public-health/articles/10.3389/fpubh.2018.00149/full)，[DOI](https://doi.org/10.3389/fpubh.2018.00149)。
- **TH3** — Pew Research Center. *Writing Survey Questions*. 机构方法说明，含实验实例及真实措辞示例；网页未标统一出版年。[原文](https://www.pewresearch.org/writing-survey-questions/)。
- **TH4** — CDC / NCHS / CCQDER. (2024-04-16). *Cognitive Interviewing*. 官方方法说明。[原文](https://www.cdc.gov/nchs/ccqder/question-evaluation/cognitive-interviewing.html)。
- **TH5** — Sijtsma, K. (2009). *On the Use, the Misuse, and the Very Limited Usefulness of Cronbach’s Alpha*. Psychometrika, 74, 107–120. 理论方法论文；本次核查 PubMed 书目与摘要、搜索返回的作者机构全文摘录；PMC 全文遇到验证页，未声称成功读取 PMC 全文。[PubMed](https://pubmed.ncbi.nlm.nih.gov/20037639/)，[DOI](https://doi.org/10.1007/s11336-008-9101-0)。
- **TH6** — Ng, V., Lee, P., Ho, M.-H. R., Kuykendall, L., Stark, S., & Tay, L. (2021; online 2020). *The Development and Validation of a Multidimensional Forced-Choice Format Character Measure: Testing the Thurstonian IRT Approach*. Journal of Personality Assessment, 103(2), 224–237. 验证研究；本次依据 PubMed 摘要，报告样本 798 人，不外推为中文趣味题效果。[PubMed](https://pubmed.ncbi.nlm.nih.gov/32208939/)，[DOI](https://doi.org/10.1080/00223891.2020.1739056)。
- **TH7** — International Personality Item Pool. *Big-Five Factor Markers*. 官方题项与计分方向列表。[原文](https://ipip.ori.org/newBigFive5broadKey.htm)。
- **TH8** — International Personality Item Pool. *Converting IPIP Item Responses to Scale Scores*. 官方评分说明。[原文](https://ipip.ori.org/newScoringInstructions.htm)。
- **TH9** — International Personality Item Pool. *Obtaining Permission*. 官方公有领域使用声明。[原文](https://ipip.ori.org/newPermission.htm)。
- **TH10** — Interact. 官网产品营销演示中的工作环境题。本次直接打开页面核查原文；关于维度混杂的判断是本项目的设计审读，不是独立实验证据。[原文](https://www.tryinteract.com/)。
- **TH11** — Ramsri Goutham Golla / Questgen.ai. 官方开源 README，第 2.2 节 MCQ 输出。本次通过 GitHub 连接器读取固定 commit 的 README，未运行项目。[固定版本](https://github.com/ramsrigouthamg/Questgen.ai/blob/edf8f6aa6c1ad5e803ce2b6adfac8825a3e5a553/README.md)。

# 第二部分：产品与开源项目

以下为公开资料核验，未登录试跑，未验证中文效果、端到端质量或实际费用。功能存在和功能有效分开陈述。开源项目用固定提交定位本次检查版本。

## 1. 市场不是空白；差异化必须具体

**[证据]** 人格/趣味测验的 AI 生成、先定义结果再生成题目、答案与结果映射、编辑与发布，已经有直接竞品。教育出题工具也已出现规则审计和质量导向训练。**[推断]** 项目的机会应表述为：把中文趣味测验的设计理由、审计证据、版本变化和真人体验验证做成可检查的工作流；不能宣称“首次 AI 生成并优化测试”或“现有工具都只会一次性出题”。

| 产品及关系 | [证据] 公开材料支持的功能 | 对本项目的启示与尚未验证部分 |
|---|---|---|
| **Interact / InteractAI**，直接竞品 | 官网帮助页支持从网站、创意或指定测试出发，并可指定结果；人格测试答案可映射结果，另有计分和分类逻辑。[M1](https://help.tryinteract.com/en/articles/8659288-how-to-use-interactai-quiz-maker)[M2](https://www.tryinteract.com/ai-info/) | 已覆盖创意到可分享测验的主链路。当前扫描未找到其公开的逐题审计记录、模拟答题校准与中文真人验证研究；这不是“产品没有这些功能”的证据。 |
| **involve.me**，直接竞品 | AI 生成题目流程、评分规则、结果页，支持对话修改；官网披露分析面板和对题目、评分、设计做 A/B 测试。帮助页说明答案可连接一个或多个结果。[M3](https://www.involve.me/quiz-maker)[M4](https://help.involve.me/en/articles/4667263-answer-based-outcomes) | 不能把“评分+反馈优化”作为独有卖点。其公开介绍以营销转化为主；转化提升不能直接证明选项覆盖或构念质量。 |
| **Outgrow**，直接竞品 | 官方 AI Assistant 帮助页说明先澄清目标和受众，再生成内容，并可用提示修改；Quiz Maker 支持 AI 提供欢迎页、题目和结果页建议。[M5](https://support.outgrow.co/docs/unleash-your-creativity-with-outgrow-ai-assistant)[M6](https://outgrow.co/quiz-maker/) | 已有需求澄清与迭代，不是纯粹一键吐题。扫描未发现足以评价其认知访谈和测量审计效果的独立公开证据。 |
| **Typeform AI**，直接竞品 | 人格测试帮助页明确：定义结果→审阅结果→审阅 AI 题目→指定 matching rules→编辑答案到结果连接→发布。[M7](https://help.typeform.com/hc/en-us/articles/42749720615060-Use-AI-to-create-a-personality-quiz-with-Typeform) | 与拟议前半段流程高度重合。结构化向导不是本项目新颖性；需要证明题目缺陷率与答题体验改善。 |
| **Quizgecko**，相邻教育工具 | 从笔记、PDF、幻灯片、链接等生成练习题及学习材料；支持编辑题目、核对源材料并查看学习进度。[M8](https://quizgecko.com/) | 可借鉴来源溯源与编辑体验。知识题的正确答案、学习进度不等于趣味分类的合理映射，不应把它当成完全相同的任务。 |
| **QuestionWell**，相邻且质量导向很强 | 支持按学习目标生成和编辑题目；Import→Improve→Export 页面明确提供隐藏答案线索检查，并链接题项缺陷研究。[M9](https://questionwell.org/features)[M10](https://app.questionwell.org/quiz-game/import)[M11](https://questionwell.org/blog/we-trained-an-ai-model-that-writes-better-multiple-choice-questions-heres-the-evidence) | 对“题目审计”构成直接方法竞争。其公开验证集中于英文知识型 MCQ 的可自动检测缺陷；尚不能外推到中文趣味题和真实答题体验。 |

**[证据] 更贴近本项目的方法先例。** QuestionWell 作者提供的论文以规则检测题项缺陷来构造合成偏好数据并训练模型。其每模型 50 份英文题库的比较，报告“未命中所测缺陷”的平均比例分别为 QuestionWell 96.0%、Gemini 2.5 Flash 69.2%、GPT-4.1 nano 55.1%。这不是答题正确率，也不是心理测量效度。[M12](https://questionwell.org/hubfs/Papers/mcq-paper-llncs-main.pdf) **[推断]** 它支持“明确瑕疵可被形式化并定向改进”的可行性，但并不能证明我们的多阶段流程优于直接生成。作者明确承认单一提示配置、样本范围有限和自动指标的局限；本次没有确认论文的同行评审状态，也没有复现实验。

## 2. 开源项目：可借用部件，不预先选择整套技术栈

以下内容以仓库文件为依据；检查到的默认分支提交列在来源表中，便于后续复查。没有安装依赖、下载模型、运行项目或评估部署安全。许可证结论仅描述所查文件的声明；后续选用时应复核具体版本、依赖与使用方式。

| 项目 / 类型 | [证据] 已查功能与许可证范围 | [推断] 对项目的适用性与边界 |
|---|---|---|
| **Questgen.ai** / NLP 出题库 | README 展示知识型 MCQ、判断题、FAQ、改写等；根 LICENSE 为 MIT。[O1](https://github.com/ramsrigouthamg/Questgen.ai/blob/edf8f6aa6c1ad5e803ce2b6adfac8825a3e5a553/README.md) | 可参考源文本→题目→选项结构，不宜当人格测验引擎。所查默认分支提交日期为 2023-11-15，当前环境兼容性未知；仓库示例和同名商业服务不能混为一谈。 |
| **SurveyJS Form Library** / 表单运行组件 | JSON 描述题目、校验、条件逻辑与计分，在浏览器收集作答；Form Library 的根许可证为 MIT。[O2](https://github.com/surveyjs/survey-library/blob/828a6242b31ac2d2c3115ddd36409798a8d126d2/README.md) | 将来可作为答题呈现候选。不能把整套 SurveyJS 均称为 MIT：官网把 Survey Creator、Dashboard、PDF Generator 列为专有组件。[O6](https://surveyjs.io/licensing) 当前没有必要先引入页面构建器。 |
| **Formbricks** / 调查与反馈平台 | 支持链接、网站、应用内等调查、反馈收集及自部署。根许可证明确按目录区分：核心 AGPLv3，部分包 MIT，`apps/web/modules/ee` 另用 Enterprise 许可证。[O3](https://github.com/formbricks/formbricks/blob/aa4a0a55b26fc7a9fcb745f4d453bca141c270b9/README.md) | 可参考真人反馈采集。复制整套平台会引入超出研究原型的运维与许可问题；“仓库公开可读”不表示所有模块均可按同一开源许可使用。 |
| **Promptfoo** / LLM 评估框架 | README 提供多模型/提示比较、自动评估、CLI 与 CI 集成；根 LICENSE 为 MIT。[O4](https://github.com/promptfoo/promptfoo/blob/2509c605ed09a4211494f83d3709662f3152f419/README.md) | 可作为后续重复实验和回归评估候选。它是评估运行器，不提供经过验证的趣味题质量标准；模型裁判仍需对照人工标签。 |
| **EDSL (Expected Parrot)** / 模拟调查框架 | 支持问题、情境、persona、模型组合及结果分析；根 LICENSE 为 MIT。README 明确指出模拟回应不等于人口群体真实观点，建议用于原型/预试并与真人数据核对；其 Coop 服务也披露真人验证用途。[O5](https://github.com/expectedparrot/edsl/blob/b6af6785faed4ecbedcb14a09bb7ca0a40a13610/README.md) | 最接近“多样化模拟答题者”的可复用方法候选。不能把生成大量persona当成扩大真实样本，也不能声称“模拟与真人结合”是全新概念。 |

**[证据]** 本轮没有在这些 README/帮助文档中查到一套已独立验证、面向中文趣味测验、完整公开设计依据及每轮审计与真人反馈的同等实现。**[推断]** 这仅界定了当前证据缺口，不是“市场没有类似产品”的结论；下一阶段可选 2 个直接竞品，使用相同 brief 产出题库后盲评，再更新差异化判断。

## 3. 技术判断

1. **[推断] 先做评估规范与可复现产物协议。** 题目、选项、维度、结果、计分映射、缺陷、修改原因使用稳定 ID；生成器、规则检查器、模型审计器、人工评阅分别输出记录。首个研究原型用文件与脚本即可，不需要选定完整网站框架。
2. **[推断] 把评分执行与语言模型分开。** 模型提出映射草案，确定性的规则执行实际计分；否则题目版本不变而结果变化会妨碍复现。结果分数不是校准过的概率。
3. **[推断] 工具只作为候选。** Promptfoo 可承担批量对照；EDSL 可承担模拟问答；表单组件或调查平台只在需要收集真人数据时评估，避免把研究时间消耗在登录、页面和营销集成。
4. **[假设] 真正优势可能来自降低作者审阅时间和真人卡题率。** 这些需要比较实验，不能从现有产品功能表推导。价格、免费额度、中文可用性和人力成本本轮未实测；不提供貌似精确的成本排名。

## 4. 产品来源

均于 2026-12-01 访问。公开网页可能更新；下列官方材料用于核对功能，不用于背书营销效果。

- **M1** Interact, *How to use InteractAI Quiz Maker*：[原文](https://help.tryinteract.com/en/articles/8659288-how-to-use-interactai-quiz-maker)
- **M2** Interact, *What Interact Is and What It Does*：[原文](https://www.tryinteract.com/ai-info/)
- **M3** involve.me, *AI Quiz Maker*：[原文](https://www.involve.me/quiz-maker)
- **M4** involve.me, *Answer-based Outcomes*：[原文](https://help.involve.me/en/articles/4667263-answer-based-outcomes)
- **M5** Outgrow, *Unleash Your Creativity With Outgrow's AI Assistant*：[原文](https://support.outgrow.co/docs/unleash-your-creativity-with-outgrow-ai-assistant)
- **M6** Outgrow, *Quiz Maker*：[原文](https://outgrow.co/quiz-maker/)
- **M7** Typeform, *Use AI to create a personality quiz with Typeform*：[原文](https://help.typeform.com/hc/en-us/articles/42749720615060-Use-AI-to-create-a-personality-quiz-with-Typeform)
- **M8** Quizgecko, official product page and FAQs：[原文](https://quizgecko.com/)
- **M9** QuestionWell, *Features*：[原文](https://questionwell.org/features)
- **M10** QuestionWell, *Import & Analyze*：[原文](https://app.questionwell.org/quiz-game/import)
- **M11** QuestionWell, *We Trained an AI Model That Writes Better Multiple Choice Questions. Here's the Evidence*：[原文](https://questionwell.org/blog/we-trained-an-ai-model-that-writes-better-multiple-choice-questions-heres-the-evidence)
- **M12** Maya Bialik and Will Cummings, *Improving Multiple Choice Questions Using Synthetic Data*, 作者官网提供的 7 页论文，重点见方法、结果及 Limitations：[原文](https://questionwell.org/hubfs/Papers/mcq-paper-llncs-main.pdf)

## 5. 开源来源与复查定位

均于 2026-12-01 通过 GitHub API/原始文件检查。提交号用于固定本轮所查默认分支，不能替代安装测试。

- **O1** `ramsrigouthamg/Questgen.ai`，提交 `edf8f6aa6c1ad5e803ce2b6adfac8825a3e5a553`：[README](https://github.com/ramsrigouthamg/Questgen.ai/blob/edf8f6aa6c1ad5e803ce2b6adfac8825a3e5a553/README.md)，[MIT LICENSE](https://github.com/ramsrigouthamg/Questgen.ai/blob/edf8f6aa6c1ad5e803ce2b6adfac8825a3e5a553/LICENSE)。
- **O2** `surveyjs/survey-library`，提交 `828a6242b31ac2d2c3115ddd36409798a8d126d2`：[README](https://github.com/surveyjs/survey-library/blob/828a6242b31ac2d2c3115ddd36409798a8d126d2/README.md)，[MIT LICENSE](https://github.com/surveyjs/survey-library/blob/828a6242b31ac2d2c3115ddd36409798a8d126d2/LICENSE)。
- **O3** `formbricks/formbricks`，提交 `aa4a0a55b26fc7a9fcb745f4d453bca141c270b9`：[README](https://github.com/formbricks/formbricks/blob/aa4a0a55b26fc7a9fcb745f4d453bca141c270b9/README.md)，[根 LICENSE](https://github.com/formbricks/formbricks/blob/aa4a0a55b26fc7a9fcb745f4d453bca141c270b9/LICENSE)，[EE LICENSE](https://github.com/formbricks/formbricks/blob/aa4a0a55b26fc7a9fcb745f4d453bca141c270b9/apps/web/modules/ee/LICENSE)。
- **O4** `promptfoo/promptfoo`，提交 `2509c605ed09a4211494f83d3709662f3152f419`：[README](https://github.com/promptfoo/promptfoo/blob/2509c605ed09a4211494f83d3709662f3152f419/README.md)，[MIT LICENSE](https://github.com/promptfoo/promptfoo/blob/2509c605ed09a4211494f83d3709662f3152f419/LICENSE)。
- **O5** `expectedparrot/edsl`，提交 `b6af6785faed4ecbedcb14a09bb7ca0a40a13610`：[README](https://github.com/expectedparrot/edsl/blob/b6af6785faed4ecbedcb14a09bb7ca0a40a13610/README.md)，[MIT LICENSE](https://github.com/expectedparrot/edsl/blob/b6af6785faed4ecbedcb14a09bb7ca0a40a13610/LICENSE)。
- **O6** SurveyJS, [Licensing](https://surveyjs.io/licensing)。Form Library 与专有组件分别核对，未展开法律解释。

# 第三部分：LLM 审计与模拟的证据和边界

论文均于 2026-12-01 核查。下列摘要提供有限的方法支持，不能作为本项目有效性的证据。

## 1. 已有证据、推断与待验证假设

| 标记 | 来源与可核实结论 | 对本项目的意义与外推边界 |
|---|---|---|
| 已有证据 L01 | Zheng 等（2023），*Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena*：模型裁判在研究任务中可与人工判断较一致，也存在位置、冗长、自我偏好等偏差。[原论文](https://arxiv.org/abs/2306.05685) | 支持把模型用于辅助审计；**不证明它能判断中文趣味题的心理测量效度**。冻结审计标准、交换比较位置、隐藏生成来源，并以人工判断校准。 |
| 已有证据 L02 | Madaan 等（2023），*Self-Refine: Iterative Refinement with Self-Feedback*：在研究覆盖的七类任务中，生成—反馈—修改可以改善输出。[NeurIPS 论文](https://papers.nips.cc/paper/2023/hash/91edff07232fb1b55a505a9e9f6c0ff3-Abstract-Conference.html)、[arXiv](https://arxiv.org/abs/2303.17651) | 为迭代流程提供方法来源；效果依赖任务、模型和反馈，并非多轮一定更好。 |
| 已有证据 L03 | Huang 等（ICLR 2024），*Large Language Models Cannot Self-Correct Reasoning Yet*：在所研究的推理任务中，缺少外部反馈的内生自我修正可能无效甚至变差。[原论文](https://arxiv.org/abs/2310.01798) | 与 L02 一起提示：要做具体任务实验，不能把自评变高当作正确性增加；结论也不能反推所有文字编辑均无效。 |
| 已有证据 L04 | Argyle 等（2023），*Out of One, Many: Using Language Models to Simulate Human Samples*：在特定美国政治意见任务中，条件化的 GPT-3 样本呈现一定算法保真度。[Political Analysis 原论文](https://doi.org/10.1017/PAN.2023.2) | 是“模拟人群值得探索”的证据；不能直接推广至中文用户、阅读困难、答题情绪或新的模型版本。 |
| 已有证据 L05 | Bisbee 等（2024），*Synthetic Replacements for Human Survey Data? The Perils of Large Language Models*：模拟回答均值可以接近真实调查，但离散程度、回归关系、提示词敏感性与跨时间稳定性存在问题。[原论文](https://doi.org/10.1017/pan.2024.5)、[作者复现数据](https://doi.org/10.7910/DVN/VPN481) | 模拟人群不能替代真实样本估计选项频率、信度、因子结构、群体差异或测量不变性。 |
| 已有证据 L06 | Santurkar 等（ICML 2023），*Whose Opinions Do Language Models Reflect?*：OpinionsQA 对照 60 个美国人口群体，发现模型意见与真人分布不一致，指定人口角色后差异仍可存在。[原论文](https://arxiv.org/abs/2303.17548) | 人设多样不等于回答分布代表性；人口标签可能引入刻板印象。 |
| 合理推断 | 结构化审计、可复现计分检查和真人反例应比“请再检查一次”更有诊断价值。 | 文献支持组成方法；本项目组合方案尚未验证。 |
| 待验证 H1 | 多阶段流程降低人工盲评发现的重大题项缺陷率。 | 由EVALUATION.md 中的 A/B pilot 检验，允许结果无改善或更差。 |
| 待验证 H2 | 模拟答题能预测一部分真人的“无适合选项/多个同样适合”问题。 | 要对同一题匹配模拟预警与真人反馈，报告精确率、召回率及漏报例；不能仅展示成功案例。 |
| 待验证 H3 | 质量改善足以抵偿额外 token、延迟和人工修订成本。 | 分开记录全部尝试的成本与最终可用题数；不得只报成功样例成本。 |

上述论文都不是对本项目、目标中文人群或当前候选模型的直接验证。文献报告的旧模型行为仅作为设计风险依据；不作为当前模型性能排行榜。

## 2. LLM 在流程中的具体用途

### 2.1 审计器：提出可核查的问题

每个审计发现至少输出 `finding_id, item_id, item_version, criterion_id, severity, quoted_span, counterexample, suggested_change, uncertainty`。`quoted_span` 指本项目题项片段。要求说明：什么样的答题者、在什么情境下、为何无法稳定选一个答案；计分改变了什么。发现没有证据可以标记“待确认”，不要生成笼统的 95 分。

审计分三层：

1. 确定性结构检查：ID 唯一、必填字段、选项数、评分权重类型、结果引用有效、缺答/并列处理、每一结果是否可达。这些适合后续用普通代码完成，不需要 LLM 裁定。
2. 语义审计：双重问题、选项不平行、题干前提不成立、覆盖缺口、情境混淆、明显褒贬、评分依据不足、全局重复或维度偏重。
3. 真人验证：理解题意、记忆检索、选择策略、是否产生“都像我/都不像我”、反馈是否冒犯、是否有趣。LLM 只能对这些提出假设。

审计者与生成者的角色和上下文分离；使用其他模型可减少部分共有盲点，但模型不同不等于统计独立。生成过程中的审计提示词与最终评价样本分离，避免反复针对评价集修改。

### 2.2 模拟答题：把人设当作压力场景

优先按行为条件设计场景，而不是只给“25 岁女性/工程师”这类人口标签。每主题固定 8 个场景：两个维度极端、一个中间/随情境变化者、一个同意两个选项者、一个不具题干经历者、一个低耐心/略读者、一个按字面理解者、一个有明确但未覆盖偏好者。场景是测试输入，不是目标人群的频率分布。

先仅给题面，让模拟者选择、标出犹豫与无法回答；不要先给结果标签、计分键或生成理由。之后单独进行“知道想要哪个结果后能否轻易操纵”的对抗测试。要求输出所依据的题面信息和简短理由，不索取或依赖隐藏思维链。

保留 `persona_id, scenario_version, model_version, prompt_hash, seed_if_supported, chosen_option, alternative_options, no_fit, ambiguity_reason`。重复采样产生的是模型输出稳定性信息，不能把 100 个模型调用写成 100 位受访者。虚构阅读障碍或具体群体体验只能是待真人核实的线索。

### 2.3 迭代：有限预算、可回滚

只针对登记的问题修改，记录接受/驳回原因和受影响维度；修改后重跑结构及评分检查，再检查新歧义与全局权重漂移。最多两轮修订；同一重大问题两轮仍存在则保留未解决标记，不能无限让自评分上升；设计实践中可转交人工或淘汰，在正式 A/B 比较中则保留终版盲评，不补题、不进行人工语义修订。每轮同时保留旧版、新版、差异和新增问题，不覆盖历史。
