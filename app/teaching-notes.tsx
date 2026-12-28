import type { Principle } from "./model";

export const prompts = (review: boolean) =>
  review
    ? [
        "重看原问题，先独立写下今天的解释。哪一步仍需证据？",
        "比较两份结论相同、理由不同的答案。哪一步需要修正？先替同伴准确复述理由，再提出异议。",
        "不看课本重画概念关系图。选一条箭头说明依据，指出在什么条件下它不成立。",
        "换掉熟悉的题目表述，独立选择方法并说明理由。若改变一个条件，结论是否仍成立？",
        "回看初答，指出促使你改判或坚持原判断的证据。还有哪个问题需要继续查证？",
      ]
    : [
        "呈现现象，暂缓给出解释。请学生独立记下观察和猜想。两者有什么区别？",
        "哪条材料最难用原来的想法解释？先让学生尝试，再根据困难补充事实或示范一步。请学生完成下一步并说明理由。",
        "先用自己的话或图示说明新关系，再核对规范表述。回到开头，原来的解释需要怎样修改？",
        "撤去关键词和步骤提示，换一个情境。请学生独立判断，说明依据和适用条件。",
        "隔一段时间再呈现新材料，学生会主动使用哪种方法？若要据此采取行动，还需了解哪些后果？",
      ];

export function TeachingNotes({ principle: p }: { principle: Principle }) {
  const purpose = p.id === "edu-purpose" || p.title === "教育目的";
  if (
    !purpose &&
    p.id !== "edu-agency" &&
    p.title !== "教育生成、最近发展区与学生主体性"
  )
    return null;
  return (
    <div className="edu-notes">
      <p className="edu-level">
        {purpose
          ? "最高原则 · 我为什么从事教育"
          : "全局方法论 · 理解如何成为学生自己的认识"}
      </p>
      {purpose ? <Reading from={0} to={4} /> : <Reading from={4} to={5} />}
      <Reading from={5} to={6} />
    </div>
  );
}

import essay from "../docs/教育目的与教育生成.md?raw";
const sections = essay.split(/\n## /);
const texts = [
  ...sections.slice(2, 6),
  "教育生成的理论依据与教学判断\n\n" +
    sections[6].slice(sections[6].indexOf("### ")),
  sections[7],
].map((section) => section.trim().split(/\n\n+/));
function Reading({ from, to }: { from: number; to: number }) {
  return (
    <>
      {texts.slice(from, to).map(([heading, ...body]) => (
        <details key={heading}>
          <summary>{heading}</summary>
          {body.map((s, i) =>
            s.startsWith("### ") ? (
              <h3 key={i}>{s.slice(4)}</h3>
            ) : (
              <p key={i}>
                {s.split(/(\[[^\]]+\]\(https:[^)]+\))/g).map((v, k) => {
                  const link = v.match(/^\[([^\]]+)\]\((https:[^)]+)\)$/);
                  return link ? (
                    <a key={k} href={link[2]} target="_blank" rel="noreferrer">
                      {link[1]}
                    </a>
                  ) : (
                    v
                  );
                })}
              </p>
            ),
          )}
        </details>
      ))}
    </>
  );
}
