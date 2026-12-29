export const shapes = [
  "circle",
  "rect",
  "text",
  "arrow",
  "line",
  "curve",
  "number",
] as const;
export type Shape = {
  kind: (typeof shapes)[number];
  color: string;
  label: string;
  x: string;
  y: string;
  w: string;
  h: string;
  from: number;
};
export type Variable = {
  name: string;
  min: number;
  max: number;
  value: number;
};
export type PageStep = { prompt: string; reveal: string };
export type Scene = {
  title: string;
  credit: string;
  controls: Variable[];
  steps: PageStep[];
  layers: Shape[];
};
export type Board = {
  id: string;
  date: string;
  scene: Scene;
  goal: string;
  refs: string[];
  author: string;
  brief: string;
};
export function rect(kind: Shape["kind"] = "rect"): Shape {
  return {
    kind,
    color: "#167665",
    label: kind === "text" ? "文字" : kind === "number" ? "读数" : "",
    x: "130",
    y: "180",
    w:
      kind === "circle"
        ? "45"
        : kind === "number"
          ? "a"
          : kind === "text"
            ? "22"
            : kind === "curve"
              ? "640"
              : "220",
    h:
      kind === "curve"
        ? "-100*u"
        : kind === "line" || kind === "arrow"
          ? "270"
          : "70",
    from: 1,
  };
}
export function blank(): Scene {
  return {
    title: "我的课堂演示",
    credit: "",
    controls: [],
    steps: [{ prompt: "先预测会发生什么，再操作验证。", reveal: "" }],
    layers: [],
  };
}
export function example(): Scene {
  const shape = (kind: Shape["kind"], v: Partial<Shape>) => ({
    ...rect(kind),
    ...v,
  });
  return {
    title: "同一段时间，哪条曲线增长更快？",
    credit: "示意模型 · 横轴和纵轴均用相对单位表示，斜率取决于位置。",
    controls: [{ name: "终点高度", min: 40, max: 310, value: 240 }],
    steps: [
      {
        prompt: "两条曲线有相同的起点和终点，增长速度也相同吗？",
        reveal: "拖动时间轴，观察同一时刻对应的高度。",
      },
      {
        prompt: "改变终点高度，哪个时段的差距最大？",
        reveal: "此处两条曲线的纵坐标分别与时间和时间的平方成正比。",
      },
    ],
    layers: [
      shape("arrow", {
        x: "90",
        y: "415",
        w: "890",
        h: "415",
        color: "#445a54",
      }),
      shape("arrow", { x: "90", y: "415", w: "90", h: "50", color: "#445a54" }),
      shape("curve", { x: "90", y: "415", w: "760*t", h: "-a*u*t" }),
      shape("curve", {
        x: "90",
        y: "415",
        w: "760*t",
        h: "-a*(u*t)^2",
        color: "#be532e",
      }),
      shape("circle", { x: "90+760*t", y: "415-a*t", w: "7" }),
      shape("circle", {
        x: "90+760*t",
        y: "415-a*t^2",
        w: "7",
        color: "#be532e",
      }),
      shape("text", { x: "815", y: "455", label: "时间" }),
      shape("text", { x: "135", y: "55", label: "高度" }),
      shape("number", {
        x: "570",
        y: "60",
        w: "a*t*(1-t)",
        label: "当前高度差",
        from: 2,
      }),
    ],
  };
}
// Arithmetic only. Parse into bounded postfix instructions, never executable code.
export function expression(s: string, controls: number, curve = false) {
  if (typeof s !== "string" || s.length > 110)
    throw Error("每个表达式最多 110 字符");
  const clean = s.replace(/\s+/g, "");
  const tokens =
    clean.match(
      /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[a-z]+|[+\-*/^()]/g,
    ) || [];
  if (!tokens.length || tokens.join("") !== clean || tokens.length > 64)
    throw Error("无法识别表达式 " + s);
  let at = 0;
  const program: (string | number)[] = [];
  function parse(min: number) {
    const v = tokens[at++];
    if (v === "-" || v === "+") {
      parse(3);
      if (v === "-") program.push("neg");
    } else if (
      v === "(" ||
      ["sin", "cos", "sqrt", "exp", "log", "abs"].includes(v)
    ) {
      if (v !== "(" && tokens[at++] !== "(") throw Error("函数需要括号");
      parse(0);
      if (tokens[at++] !== ")") throw Error("请检查括号");
      if (v !== "(") program.push(v);
    } else if (v === "pi") program.push(Math.PI);
    else if (
      [
        "t",
        "s",
        ..."abcd".slice(0, controls),
        ...(curve ? ["u"] : []),
      ].includes(v)
    )
      program.push(v);
    else if (v && Number.isFinite(Number(v)) && Number(v) <= 1e6)
      program.push(Number(v));
    else throw Error("未知变量或数值 " + (v || ""));
    for (;;) {
      const op = tokens[at],
        rank =
          op === "+" || op === "-"
            ? 1
            : op === "*" || op === "/"
              ? 2
              : op === "^"
                ? 3
                : -1;
      if (rank < min) return;
      at++;
      parse(op === "^" ? rank : rank + 1);
      program.push(op);
    }
  }
  parse(0);
  if (at !== tokens.length) throw Error("请使用 * 表示乘法，检查括号。");
  return program;
}
function word(x: any, n: number, required = false) {
  if (typeof x !== "string" || x.length > n || (required && !x.trim()))
    throw Error("请核对文字字段，最长 " + n + " 字符。");
  return x;
}
function num(x: any) {
  if (typeof x !== "number" || !Number.isFinite(x) || Math.abs(x) > 1e6)
    throw Error("数值无效");
  return x;
}
export function sanitize(d: any): Scene {
  if (
    !d ||
    !Array.isArray(d.layers) ||
    !Array.isArray(d.controls) ||
    !Array.isArray(d.steps) ||
    d.layers.length > 50 ||
    d.steps.length > 12 ||
    !d.steps.length ||
    d.controls.length > 4
  )
    throw Error("需要 1–12 步、最多 4 个参数、50 个图层。");
  const controls = d.controls.map((c: any) => {
    const min = num(c.min),
      max = num(c.max),
      value = num(c.value);
    if (min >= max || value < min || value > max)
      throw Error("滑块初值应在最小值和最大值之间。");
    return { name: word(c.name, 55, true), min, max, value };
  });
  const steps = d.steps.map((s: any) => ({
    prompt: word(s.prompt, 450, true),
    reveal: word(s.reveal, 600),
  }));
  const layers = d.layers.map((p: any, i: number) => {
    if (
      !shapes.includes(p.kind) ||
      !/^#[0-9a-f]{6}$/i.test(word(p.color, 7, true)) ||
      !Number.isInteger(p.from) ||
      p.from < 1 ||
      p.from > steps.length
    )
      throw Error("检查第 " + (i + 1) + " 层的形状、颜色或出现步骤。");
    const layer: Shape = {
      kind: p.kind,
      label: word(p.label, 140),
      color: p.color,
      from: p.from,
      x: "0",
      y: "0",
      w: "0",
      h: "0",
    };
    for (const k of ["x", "y", "w", "h"] as const) {
      if (k === "h" && ["circle", "number", "text"].includes(p.kind)) continue;
      layer[k] =
        typeof p[k] === "number" ? String(num(p[k])) : word(p[k], 110, true);
      try {
        expression(layer[k], controls.length, p.kind === "curve" && k === "h");
      } catch (e) {
        throw Error(
          "第 " + (i + 1) + " 层 " + k + " · " + (e as Error).message,
        );
      }
    }
    return layer;
  });
  return {
    title: word(d.title, 160, true),
    credit: word(d.credit, 400),
    controls,
    steps,
    layers,
  };
}
export function validateBoards(rows?: Board[]) {
  if (rows === undefined) return;
  if (
    !Array.isArray(rows) ||
    new Set(rows.map((x) => x.id)).size !== rows.length
  )
    throw Error("自由画布记录无效");
  for (const row of rows) {
    if (
      !row.id ||
      !Array.isArray(row.refs) ||
      !row.refs.every((x) => typeof x === "string") ||
      ![row.date, row.id, row.author, row.goal, row.brief].every(
        (x) => typeof x === "string",
      )
    )
      throw Error("演示版本损坏");
    sanitize(row.scene);
  }
}
export const sceneScript = String.raw`
"use strict";
const $=id=>document.getElementById(id), d=JSON.parse($("payload").textContent),svg=$("scene"),vars={t:0,s:1};
document.title=$("name").textContent=d.title;$("credit").textContent=d.credit;
let play=0,stamp=0;
function calc(code){
 const a=[];
 for(const op of code){
 if(typeof op==="number")a.push(op);
 else if(Object.hasOwn(vars,op))a.push(vars[op]);
 else if(op==="neg")a.push(-a.pop());
 else if(["sin","cos","abs","log","sqrt","exp"].includes(op))a.push(Math[op](a.pop()));
 else {const b=a.pop(),v=a.pop();a.push(op==="+"?v+b:op==="-"?v-b:op==="*"?v*b:op==="/"?v/b:v**b)}
 if(!Number.isFinite(a[a.length-1]))throw Error("未定义")
 }
 const v=a[0];if(Math.abs(v)>1000000)throw Error("数值超出范围");return v
}
function el(tag,obj,label){
 const a=document.createElementNS("http://www.w3.org/2000/svg",tag)
 for(const k of Object.keys(obj))a.setAttribute(k,obj[k])
 if(label)a.textContent=label
 svg.append(a);return a
}
function draw(){
 svg.replaceChildren();const warn=[]
 d.layers.forEach((p,i)=>{
 if(p.from>vars.s)return
 try{
 const x=calc(p.x),y=calc(p.y),w=calc(p.w),h=p.kind==="curve"?0:calc(p.h),color=p.color;
 let cx=x,cy=y-12
 if(x<0||x>960||y<0||y>500||(p.kind==="circle"&&(x-w<0||y-w<0||x+w>960||y+w>500))||(p.kind==="rect"&&(x+w<0||y+h<0||x+w>960||y+h>500))||(["line","arrow"].includes(p.kind)&&(w<0||w>960||h<0||h>500)))warn.push("图层 "+(i+1)+" 超出画布");
 if(p.kind==="rect"){el("rect",{x:Math.min(x,x+w),y:Math.min(y,y+h),width:Math.abs(w),height:Math.abs(h),rx:6,fill:color});cx=x+w/2;cy=Math.min(y,y+h)-10}
 if(p.kind==="circle"){if(w<0)throw Error("半径为负");el("circle",{cx:x,cy:y,r:w,fill:color});cy=y-w-10}
 if(p.kind==="line"||p.kind==="arrow"){
 el("line",{x1:x,y1:y,x2:w,y2:h,stroke:color,"stroke-width":3})
 cx=(x+w)/2;cy=(y+h)/2-10;
 if(p.kind==="arrow"){const angle=Math.atan2(h-y,w-x)*180/Math.PI;el("path",{transform:"translate("+w+" "+h+") rotate("+angle+")",d:"M0 0 L-16 -7 L-16 7 Z",fill:color})}}
 if(p.kind==="curve"){
 const pts=[];for(let j=0;j<=128;j++){vars.u=j/128;pts.push((x+w*vars.u)+","+(y+calc(p.h)))}
 el("polyline",{points:pts.join(" "),stroke:color,"stroke-width":4,fill:"none"});cx=x+w/2;cy=y-12}
 if(["text","number"].includes(p.kind)){cx=x;cy=y}
 const label=p.kind==="number"?p.label+" "+Number(w.toFixed(3)):p.label
 if(label)el("text",{x:cx,y:cy,"text-anchor":"middle","font-size":p.kind==="text"?Math.max(12,Math.min(60,w)):21,fill:color},label)
 }catch(e){warn.push("图层 "+(i+1)+" "+e.message)}
 })
 $("warn").textContent=warn.join(" · ");$("progress").value=Math.round(vars.t*1000);$("percent").textContent=Math.round(vars.t*100)+"%";
}
const knobs=[]
d.controls.forEach((p,i)=>{
 const id="abcd"[i],box=document.createElement("label"),range=document.createElement("input"),value=document.createElement("output")
 range.type="range";range.min=p.min;range.max=p.max;range.step="any";range.value=p.value;vars[id]=p.value
 range.oninput=()=>{vars[id]=Number(range.value);value.textContent=Number(vars[id].toFixed(4));draw()};value.textContent=p.value
 box.append(document.createTextNode(p.name+" "),range,value);$("vars").append(box);knobs.push(range)
})
function pause(){cancelAnimationFrame(play);play=0;$("play").textContent="播放"}
function tick(time){if(stamp)vars.t=Math.min(1,vars.t+Math.min(100,time-stamp)/8000);stamp=time;draw();if(vars.t===1)pause();else play=requestAnimationFrame(tick)}
$("play").onclick=()=>{if(play)return pause();if(vars.t>=1)vars.t=0;stamp=0;$("play").textContent="暂停";play=requestAnimationFrame(tick)}
$("progress").oninput=e=>{pause();vars.t=Number(e.target.value)/1000;draw()}
function step(n){
 pause();vars.s=n;const s=d.steps[n-1]
 $("page").textContent=n+" / "+d.steps.length;$("prompt").textContent=s.prompt;$("result").textContent=s.reveal;$("result").hidden=true;$("reveal").hidden=!s.reveal;$("reveal").textContent="揭示说明";$("prev").disabled=n===1;$("next").disabled=n===d.steps.length;draw()
}
$("reveal").onclick=()=>{$("result").hidden=!$("result").hidden;$("reveal").textContent=$("result").hidden?"揭示说明":"收起说明"}
$("prev").onclick=()=>step(Math.max(1,vars.s-1));$("next").onclick=()=>step(Math.min(d.steps.length,vars.s+1))
$("reset").onclick=()=>{vars.t=0;knobs.forEach((k,i)=>{k.value=d.controls[i].value;k.oninput()});step(1)}
step(1)
`;
export function sceneHTML(input: Scene) {
  const d = sanitize(input);
  const layers = d.layers.map((p) => ({
    ...p,
    x: expression(p.x, d.controls.length),
    y: expression(p.y, d.controls.length),
    w: expression(p.w, d.controls.length),
    h: expression(p.h, d.controls.length, p.kind === "curve"),
  }));
  const data = JSON.stringify({ ...d, layers })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>演示</title><style>
body{margin:auto;max-width:1150px;background:#f5f8f6;color:#183f37;font:17px/1.5 system-ui,sans-serif;padding:2vw;overflow-wrap:anywhere}h1{font-size:clamp(20px,2.6vw,34px);margin:0}p{margin:8px 0}#prompt{border-left:4px solid #c47141;padding-left:12px}svg{display:block;width:100%;max-height:58vh;background:white}nav,section{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:10px 0}button{background:#fff;border:1px solid #baccc5;padding:7px 12px;border-radius:5px;color:inherit;font:inherit;cursor:pointer}#play,#next{background:#126550;color:white}button:disabled{opacity:.38}input{vertical-align:middle;accent-color:#17674d;max-width:45vw}#progress{flex:1}output{padding:0 6px}#warn{color:#944320}#result{padding:14px;background:#fff1dc}footer{font-size:14px;color:#516e62}</style></head><body>
<h1 id="name"></h1><p id="prompt"></p><svg viewBox="0 0 960 500" role="img" aria-label="教学示意图" id="scene"></svg><p id="warn" role="alert"></p>
<section id="vars"></section><nav><button id="play">播放</button><input id="progress" aria-label="演示进度" type="range" min="0" max="1000" step="1"><span id="percent"></span><button id="reset">重置</button></nav>
<nav><button id="prev">上一步</button><span id="page"></span><button id="next">下一步</button><button id="reveal">揭示说明</button></nav>
<p id="result" hidden></p><footer id="credit"></footer><script type="application/json" id="payload">${data}</script><script>${sceneScript}</script></body></html>`;
}

export function sphereLesson(): Scene {
  const pine = "#136650",
    rust = "#a94a25",
    ink = "#193e38",
    light = "#dbefe7",
    sand = "#f8e5d8";
  const text = (
    label: string,
    x: number,
    y: number,
    color = ink,
    w = 22,
    from = 1,
  ): Shape => ({
    ...rect("text"),
    label,
    x: String(x),
    y: String(y),
    color,
    w: String(w),
    from,
  });
  const circle = (x: number, w: string, color: string): Shape => ({
    ...rect("circle"),
    x: String(x),
    y: "190",
    w,
    color,
  });
  const number = (
    label: string,
    x: number,
    y: number,
    w: string,
    color: string,
    from: number,
  ): Shape => ({
    ...rect("number"),
    label,
    x: String(x),
    y: String(y),
    w,
    color,
    from,
  });
  const bar = (x: number, w: string, color: string): Shape => ({
    ...rect("rect"),
    x: String(x),
    y: "465",
    w,
    h: "10",
    from: 3,
    color,
  });
  const k = "(1+(a-1)*t)";
  return {
    title: "细胞变大，单位体积能分到多少表面积？",
    credit:
      "理想球体的几何比较 · 圆表示中心截面，读数按球体计算。播放仅用于插值，不代表实际生长速率。表面积与体积之比不能单独决定物质交换速率。",
    controls: [{ name: "目标半径（μm）", min: 1, max: 4, value: 2 }],
    steps: [
      {
        prompt:
          "先预测。半径从 1 μm 增至 2 μm，表面积和体积各变为几倍？播放到终点。",
        reveal:
          "球的表面积 S = 4πr²，体积 V = 4πr³。半径加倍时，表面积变为原来的 4 倍，体积变为原来的 8 倍。",
      },
      {
        prompt:
          "比较两个球的读数。表面积一直在增加，能否据此推断每单位体积对应的表面积也在增加？",
        reveal: "需要比较 S/V。半径加倍后，S/V 变为原来的 4/8，即一半。",
      },
      {
        prompt:
          "把进度拉到终点，再调整目标半径。怎样解释下方色条的变化？哪些条件在真实细胞中未必成立？",
        reveal:
          "S/V = 3/r，单位为 μm⁻¹。体积增长快于表面积。形状变化、表面褶皱及运输机制也会影响实际交换，几何模型只能说明其中一个限制。",
      },
    ],
    layers: [
      text("参照球", 235, 37, pine, 26),
      text("比较球", 725, 37, rust, 26),
      {
        ...rect("line"),
        x: "480",
        y: "28",
        w: "480",
        h: "472",
        color: "#cfddd6",
      },
      circle(235, "33", pine),
      circle(235, "30", light),
      circle(725, "33*" + k, rust),
      circle(725, "33*" + k + "-3", sand),
      { ...rect("line"), x: "235", y: "190", w: "268", h: "190", color: pine },
      {
        ...rect("line"),
        x: "725",
        y: "190",
        w: "725+33*" + k,
        h: "190",
        color: rust,
      },
      circle(235, "4", pine),
      circle(725, "4", rust),
      number("半径 r（μm）", 235, 356, "1", pine, 1),
      number("半径 r（μm）", 725, 356, k, rust, 1),
      number("表面积 S（μm²）", 235, 388, "4*pi", ink, 2),
      number("表面积 S（μm²）", 725, 388, "4*pi*" + k + "^2", ink, 2),
      number("体积 V（μm³）", 235, 418, "4*pi/3", ink, 2),
      number("体积 V（μm³）", 725, 418, "4*pi*" + k + "^3/3", ink, 2),
      number("S/V（μm⁻¹）", 235, 451, "3", pine, 3),
      number("S/V（μm⁻¹）", 725, 451, "3/" + k, rust, 3),
      bar(95, "280", pine),
      bar(585, "280/" + k, rust),
    ],
  };
}
