# 参考文献与软件来源

本文对应生物学教学工作台 v3.5.0。本次发布资料核对日期为 2026-12-29。下列“在本项目中的用途”是项目的设计判断，文献作者并未验证本软件或给出统一的每页概念数。

## 教育目的与教学方法

[《教育目的与教育生成》](docs/教育目的与教育生成.md)列有 14 组文献及具体阅读位置，分别标明原文、译本或研究性转述。以下列出对应产品决策的主要文本。

1. Husserl, E. (1954). *Die Krisis der europäischen Wissenschaften und die transzendentale Phänomenologie* (W. Biemel, Ed., Husserliana VI). Martinus Nijhoff. §§ 2, 9, 33–38，附录 III。项目据此关注科学术语如何从具体经验中获得意义。参见[附录 III 英译及导论](https://web.english.upenn.edu/~cavitch/pdf-library/Derrida_Husserl_s_Origin_of_Geometry.pdf)。
2. Weil, S. (1950). [Réflexions sur le bon usage des études scolaires en vue de l’Amour de Dieu](https://fr.wikisource.org/wiki/Attente_de_Dieu/Réflexions_sur_le_bon_usage_des_études_scolaires_en_vue_de_l’Amour_de_Dieu). In *Attente de Dieu* (pp. 113–123). La Colombe. 项目从薇依的宗教与教育论述中引出对注意、等待和改正错误的重视，不用抢答速度衡量注意。
3. Jonas, H. (1966). *The phenomenon of life: Toward a philosophical biology*. Harper & Row. 参见 “Is God a Mathematician?”。另见 Jonas, H. (1979). *Das Prinzip Verantwortung*. Insel Verlag, 第 III–IV 章。项目据此讨论生命的脆弱性、教师的责任与学生未来的自主判断。
4. Dewey, J. (1916). [*Democracy and education*](https://www.gutenberg.org/ebooks/852). Macmillan. 第 XI–XII 章。项目据此引导教师围绕问题、证据与反思组织活动。关于生成式教学的历史脉络，另见项目总纲文献 [10] 所列 Wagenschein 讲演。
5. Vygotsky, L. S. (1978). Interaction between learning and development. In M. Cole, V. John-Steiner, S. Scribner, & E. Souberman (Eds.), [*Mind in society*](https://home.fau.edu/musgrove/web/vygotsky1978.pdf#page=24) (pp. 79–91). Harvard University Press. 重点见 pp. 86–87。区分独立表现与帮助下的表现。
6. Wood, D., Bruner, J. S., & Ross, G. (1976). The role of tutoring in problem solving. *Journal of Child Psychology and Psychiatry, 17*(2), 89–100. [DOI](https://doi.org/10.1111/j.1469-7610.1976.tb00381.x) · [PubMed](https://pubmed.ncbi.nlm.nih.gov/932126/)。项目据此提示记录教师提供了什么帮助以及何时撤去帮助。

<a id="learning"></a>

## 概念分析与学习证据

7. Novak, J. D., & Cañas, A. J. (2008). [*The theory underlying concept maps and how to construct and use them*](https://cmap.ihmc.us/Publications/ResearchPapers/TheoryUnderlyingConceptMaps) (Technical Report IHMC CmapTools 2006-01, Rev. 01-2008). Florida Institute for Human and Machine Cognition. 参考焦点问题、概念和连接词组成的命题。
8. Sweller, J. (2010). Element interactivity and intrinsic, extraneous, and germane cognitive load. *Educational Psychology Review, 22*(2), 123–138. [DOI](https://doi.org/10.1007/s10648-010-9128-5) · [ERIC](https://eric.ed.gov/?id=EJ883815)。元素之间的依赖和先备基础需要一并考虑。按页计数属于便于教师复核的启发式规则。
9. Black, P., & Wiliam, D. (2009). Developing the theory of formative assessment. *Educational Assessment, Evaluation and Accountability, 21*(1), 5–31. [DOI](https://doi.org/10.1007/s11092-008-9068-5) · [机构记录](https://kclpure.kcl.ac.uk/portal/en/publications/developing-the-theory-of-formative-assessment/)。课堂观察分开记录表现、干预、后续表现和下一次调整。
10. Biggs, J. (1996). Enhancing teaching through constructive alignment. *Higher Education, 32*(3), 347–364. [DOI](https://doi.org/10.1007/BF00138871)。用于组织目标、学习活动与评价任务之间的对照。原论文讨论高等教育，移用于中学和公众教育时需要教师重新判断适用性。

审阅中的动作词、限定语、词项匹配和差异提醒均为软件作者设计的启发式规则。上述研究提供设计依据，并未检验本项目的识别准确率。双室模型由等体积假设与守恒关系直接推导，方程与局限见[使用指南](REVIEW-GUIDE.md)。


## 生成结果的引文与人工复核

11. Gao, T., Yen, H., Yu, J., & Chen, D. (2023). Enabling large language models to generate text with citations. In *Proceedings of the 2023 Conference on Empirical Methods in Natural Language Processing* (pp. 6465–6488). Association for Computational Linguistics. [DOI](https://doi.org/10.18653/v1/2023.emnlp-main.398) · [论文与材料](https://aclanthology.org/2023.emnlp-main.398/)。该论文将引文质量纳入生成结果评价。本版用它说明验证边界，未运行 ALCE 基准。程序只核对来源编号、引文及其位置。引文能否支持推断、是否遗漏限制条件以及结论能否用于当前学生，均由教师复核。

## 参考项目与代码定位

**THU-MAIC. (2026). [OpenMAIC](https://github.com/THU-MAIC/OpenMAIC/tree/99fbc8383f8a7ebbb728e5448d562124b6d6067d) [Computer software]. GitHub.** 研究基准为提交 `99fbc8383f8a7ebbb728e5448d562124b6d6067d`，其源码采用该提交的 [MIT 许可证](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/LICENSE)。本次借鉴交互和保存设计，未引入其运行时或复制下列模块。

| 源码定位 | 本项目采纳的设计判断 | 实现边界 |
| --- | --- | --- |
| [导入与备注处理，L35–82](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/lib/import/slides-to-scenes.ts#L35-L82) | 教师明确记录展示对象和揭示时机 | 不解析 PPTX 备注，不自动投影 |
| [课时编辑历史，L1–56](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/lib/edit/course-timeline.ts#L1-L56) | 保留原稿，允许教师回看旧版 | 课时使用快照和独立副本。自由画布另有编辑撤销和重做 |
| [保存差异，L1–70](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/lib/course-saving/course-edit-plan.ts#L1-L70) | 以已知版本为基准，发现冲突时避免覆盖 | 本地数据库按修订号保护整份记录，不自动合并并发编辑 |

- Learning Equality. [Kolibri, Lessons](https://kolibri.readthedocs.io/en/latest/coach/lessons.html) · [代码库](https://github.com/learningequality/kolibri)。参考课堂、分组和活动组织。未集成该项目。
- Moodle. [Restrict access settings](https://docs.moodle.org/503/en/Restrict_access_settings) · [代码库](https://github.com/moodle/moodle)。参考条件检查的表达。工作台的先备提示不控制学习者访问权限。
- the-shop. [MIT + NO CLAUDE 1.0 许可文本](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE)。沿用项目自 v3.1.0 起的 [LICENSE](LICENSE)。

## 本项目的依赖与版本

Mozilla. (2026). [PDF.js](https://github.com/mozilla/pdf.js) (pdfjs-dist 6.5.438) [Computer software]. [npm 发行版本](https://www.npmjs.com/package/pdfjs-dist/v/6.5.438) · [Apache-2.0](https://github.com/mozilla/pdf.js/blob/master/LICENSE)。使用兼容构建和本地 Web Worker 提取 PDF 文字层。兼容构建包含 [core-js 3.51.0](https://github.com/zloirock/core-js/tree/v3.51.0)，单独保留其 MIT 许可。未从第三方示例复制演示场景。

直观演示编辑器使用 React。离线播放器使用浏览器原生 JavaScript 和 SVG，未引入 GSAP、Remotion 或 three.js。原文提取、规则核对、采用记录和交互演示的项目实现分别见 [read-evidence.ts](app/read-evidence.ts)、[evidence.ts](app/evidence.ts)、[review.tsx](app/review.tsx)与 [demo.ts](app/demo.ts)。

PPTX 和 DOCX 的 ZIP 容器读写使用 [fflate 0.8.2](https://github.com/101arrowz/fflate)（MIT）。页面关系定位、文本段校验、内容分发规则和 Word 文档生成由本项目实现。第三方运行时归属见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。

运行时使用 [React 与 React DOM](https://github.com/facebook/react) 和 [Lucide React](https://github.com/lucide-icons/lucide)。开发与测试使用 [TypeScript](https://github.com/microsoft/TypeScript)、[Vite](https://github.com/vitejs/vite)、[fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)、[Prettier](https://github.com/prettier/prettier) 和 [React 类型声明](https://github.com/DefinitelyTyped/DefinitelyTyped)。完整版本、来源与校验值见 [package-lock.json](package-lock.json)。各依赖保留自身许可证，项目许可仅覆盖项目原创内容。

## 模型接口与验证环境

### 协议与模型

- Ollama. (n.d.). [Generate a chat message](https://docs.ollama.com/api/chat) · [Structured outputs](https://docs.ollama.com/capabilities/structured-outputs) · [FAQ](https://docs.ollama.com/faq) · [源代码](https://github.com/ollama/ollama)。用于核对请求格式、结构化输出、本机限制与来源配置。界面预设 [qwen3:4b](https://ollama.com/library/qwen3:4b)，模型需另行下载。
- OpenAI. (n.d.). [Chat Completions API, Create chat completion](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)。用作自定义接口字段的参考。仅对接非流式文本请求和兼容的 JSON 返回结构。未嵌入服务商 SDK，不要求使用特定供应商。
- Yang, A., Li, A., Yang, B., Zhang, B., Hui, B., Zheng, B., et al. (2025). *Qwen3 technical report*. arXiv, 2505.09388. [DOI](https://doi.org/10.48550/arXiv.2505.09388) · [原始模型卡](https://huggingface.co/Qwen/Qwen3-1.7B) · [Qwen3 项目](https://github.com/QwenLM/Qwen3)。用于辨明模型系列，不据此推断教学适用性。

### 仅用于本次验证

| 项目 | 定位和用途 |
| --- | --- |
| Unsloth. [Qwen3-1.7B-GGUF](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF) | 采用 Q4_K_M 量化权重，使用模拟材料测试跨材料推理和演示生成 |
| WithCatAI. [node-llama-cpp 3.22.5](https://www.npmjs.com/package/node-llama-cpp/v/3.22.5) · [代码](https://github.com/withcatai/node-llama-cpp) | 在临时测试环境中以本机 HTTP 适配器调用模型，分别模拟两种接口 |
| ggml-org. [llama.cpp](https://github.com/ggml-org/llama.cpp) | 上述验证使用的底层推理引擎 |
| jsdom. [jsdom](https://github.com/jsdom/jsdom) | 在模拟浏览器环境中复核工作流，不代表已在每种浏览器中试用 |

以上工具和权重未随工作台分发。没有使用真实学生记录、付费 API 或默认 4B 模型进行该项验证。生成稿可能出现重复图形和越界，仍需教师试放。

### 工作台的实现与核验入口

- [模型请求及逐字引文验证](app/inference.ts) · [设置与请求预览](app/model-tools.tsx) · [模型和图形测试](test-model.mjs)
- [画布编辑](app/canvas-editor.tsx) · [受限表达式与播放器](app/scene.ts) · [本地启动服务](local-server.mjs)

## 本版软件引用

Golden2002. (2026). *生物学教学工作台* (Version 3.5.0) [Computer software]. GitHub. [发行版](https://github.com/Golden2002/biology-teaching-studio/releases/tag/v3.5.0) · [对应源码](https://github.com/Golden2002/biology-teaching-studio/tree/v3.5.0) · [CITATION.cff](CITATION.cff)

引用教学分析时，请同时记录材料题名、作者或编制机构、版次、页码或条目、课件版本与对象、模型标识、调用日期和采纳情况。私有材料只保留必要的定位信息。转引原典时请直接核对所用版本。模型建议和试教前的设计判断应当与学生的实际表现分开报告。
