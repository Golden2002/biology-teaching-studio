# 参考文献与软件来源

本文对应生物学教学工作台 v3.2.0。网络资料核对日期为 2026-12-29。下列“在本项目中的用途”是项目的设计判断，文献作者并未验证本软件或给出统一的每页概念数。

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

## 参考项目与代码定位

**THU-MAIC. (2026). [OpenMAIC](https://github.com/THU-MAIC/OpenMAIC/tree/99fbc8383f8a7ebbb728e5448d562124b6d6067d) [Computer software]. GitHub.** 研究基准为提交 `99fbc8383f8a7ebbb728e5448d562124b6d6067d`，使用该提交的[许可证](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/LICENSE)。本次借鉴交互和保存设计，未引入其运行时或复制下列模块。

| 源码定位 | 本项目采纳的设计判断 | 实现边界 |
| --- | --- | --- |
| [导入与备注处理，L35–82](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/lib/import/slides-to-scenes.ts#L35-L82) | 教师明确记录展示对象和揭示时机 | 不解析 PPTX 备注，不自动投影 |
| [课时编辑历史，L1–56](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/lib/edit/course-timeline.ts#L1-L56) | 保留原稿，允许教师回看旧版 | 使用快照和独立副本，未实现逐操作撤销栈 |
| [保存差异，L1–70](https://github.com/THU-MAIC/OpenMAIC/blob/99fbc8383f8a7ebbb728e5448d562124b6d6067d/lib/course-saving/course-edit-plan.ts#L1-L70) | 以已知版本为基准，发现冲突时避免覆盖 | 本地数据库按修订号保护整份记录，不自动合并并发编辑 |

- Learning Equality. [Kolibri, Lessons](https://kolibri.readthedocs.io/en/latest/coach/lessons.html) · [代码库](https://github.com/learningequality/kolibri)。参考课堂、分组和活动组织。未集成该项目。
- Moodle. [Restrict access settings](https://docs.moodle.org/503/en/Restrict_access_settings) · [代码库](https://github.com/moodle/moodle)。参考条件检查的表达。工作台的先备提示不控制学习者访问权限。
- the-shop. [MIT + NO CLAUDE 1.0 许可文本](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE)。沿用项目自 v3.1.0 起的 [LICENSE](LICENSE)。

## 本项目的依赖与版本

运行时使用 [React 与 React DOM](https://github.com/facebook/react) 和 [Lucide React](https://github.com/lucide-icons/lucide)。开发与测试使用 [TypeScript](https://github.com/microsoft/TypeScript)、[Vite](https://github.com/vitejs/vite)、[fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB)、[Prettier](https://github.com/prettier/prettier) 和 [React 类型声明](https://github.com/DefinitelyTyped/DefinitelyTyped)。完整版本、来源与校验值见 [package-lock.json](package-lock.json)。各依赖保留自身许可证，项目许可仅覆盖项目原创内容。

引用本版本可写作 Golden2002. (2026). *生物学教学工作台* (v3.2.0) [Computer software]. GitHub. [项目仓库](https://github.com/Golden2002/biology-teaching-studio)。复核具体行为时请补充实际检出的提交号。
