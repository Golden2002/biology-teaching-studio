export type Demo = {
  id: string;
  type: "plot" | "steps" | "diffusion";
  title: string;
  question: string;
  caption: string;
  rows: string;
  x: string;
  y: string;
  credit: string;
  goal: string;
  refs: string[];
  date: string;
};
export type DemoExtras = { demos?: Demo[]; boards?: import("./scene").Board[] };
export function blankDemo(type: Demo["type"]): Demo {
  const base = {
    id: "",
    type,
    goal: "",
    refs: [],
    date: "",
    credit: "",
    x: "时间（相对单位）",
    y: "测量值（相对单位）",
    rows: "",
  };
  if (type === "diffusion")
    return {
      ...base,
      title: "两个等体积区域之间的扩散",
      question: "初始差异相同时，改变交换速率会怎样影响接近平衡所需的时间？",
      caption: "达到平衡时净通量为零，个体的随机运动仍在继续。",
      credit: "等体积、充分混匀的封闭双室模型，单位为相对量。",
    };
  if (type === "plot")
    return {
      ...base,
      title: "从读数到解释",
      question: "先看前两个点。你预计下一个读数会如何变化？",
      rows: "0, 0\n1, 12\n2, 21\n3, 27\n4, 31\n5, 33",
      caption: "相邻两次的增量怎样变化？仅凭这一趋势能否确定机制？",
      credit: "示意数据，用于练习读图。",
    };
  return {
    ...base,
    title: "从观察到判断",
    question: "每一步先想一想，还需要什么证据？",
    rows: "观察 | 先描述看见的事实，暂不解释。\n解释 | 提出两个可能的解释。\n区分 | 什么新信息能帮助我们区分两种解释？",
    caption: "哪一条证据最能改变你的判断？",
  };
}
export function values(d: Demo) {
  if (!d.title.trim() || !d.question.trim())
    throw Error("请补全演示标题和预测问题。");
  if (d.type === "diffusion") return [];
  if (!["steps", "plot"].includes(d.type)) throw Error("未知演示类型。");
  const lines = d.rows
    .trim()
    .split(/\r?\n/)
    .filter((t) => t.trim());
  if (lines.length < 2 || lines.length > (d.type === "plot" ? 100 : 12))
    throw Error(
      d.type === "plot" ? "请填写 2–100 行数值。" : "请填写 2–12 个步骤。",
    );
  if (d.type === "steps")
    return lines.map((t) => {
      const row = t.split(/[|｜]/).map((s) => s.trim());
      if (row.length !== 2 || row.some((x) => !x))
        throw Error("每行请填写步骤名称 | 说明。");
      return row;
    });
  if (!d.x.trim() || !d.y.trim()) throw Error("请注明坐标含义与单位。");
  const data = lines.map((t) => {
    const row = t
      .trim()
      .split(/\s*[,，\t]\s*|\s+/)
      .map(Number);
    if (
      row.length !== 2 ||
      /^[,，]|[,，]$/.test(t.trim()) ||
      row.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e12)
    )
      throw Error("每行用逗号或空格分隔两个有限数值。");
    return row;
  });
  if (data.some((p, i) => i && p[0] <= data[i - 1][0]))
    throw Error("横坐标须严格递增。");
  return data;
}
export function validateDemos(l: DemoExtras) {
  if (l.demos === undefined) return;
  if (
    !Array.isArray(l.demos) ||
    new Set(l.demos.map((x) => x.id)).size !== l.demos.length
  )
    throw Error("演示记录损坏。");
  for (const d of l.demos) {
    if (
      !d.id ||
      !Object.keys(blankDemo("plot")).every(
        (k) => k === "refs" || typeof d[k as keyof Demo] === "string",
      ) ||
      !Array.isArray(d.refs) ||
      !d.refs.every((r) => typeof r === "string")
    )
      throw Error("演示记录损坏。");
    values(d);
  }
}
export const player = String.raw`
"use strict";
const $=id=>document.getElementById(id),cfg=JSON.parse($("config").textContent);
const {type,data}=cfg,sim=type==="diffusion",plot=type==="plot",limit=sim?100:data.length-1;
let n=0,timer;
const svg=$("scene"),NS="http://www.w3.org/2000/svg",green="#12644f",orange="#ae5329",ink="#172d28";
function shape(tag,props,label){
 const el=document.createElementNS(NS,tag);
 Object.keys(props).forEach(k=>el.setAttribute(k,props[k]));
 if(label!==undefined)el.textContent=String(label);svg.appendChild(el);return el
}
function text(x,y,t,color=ink,size=19,anchor="middle"){return shape("text",{x,y,fill:color,"font-size":size,"text-anchor":anchor},t)}
function line(x1,y1,x2,y2,stroke=green,width=3){shape("line",{x1,y1,x2,y2,stroke,"stroke-width":width})}
function dot(x,y,r,fill){shape("circle",{cx:x,cy:y,r,fill})}
function rect(x,y,w,h,fill){shape("rect",{x,y,width:w,height:h,fill,rx:6})}
$("title").textContent=cfg.title;document.title=cfg.title;
$("question").textContent=cfg.question;$("credit").textContent=cfg.credit;
$("params").hidden=!sim;$("note").hidden=!sim;
$("reveal").hidden=!cfg.caption;$("answer").textContent=cfg.caption;
$("play").hidden=!sim;$("timeline").max=limit;
function draw(){
 svg.replaceChildren();$("steps").replaceChildren();svg.hidden=false;
 $("timeline").value=n;$("prev").disabled=n===0;$("next").disabled=n===limit;
 $("count").textContent=sim?"t = "+n:(n+1)+" / "+(limit+1);
 if(sim){
 const initial=Number($("start").value),k=Number($("rate").value)/1000;
 $("initVal").textContent=initial;$("kVal").textContent=k.toFixed(3);
 const left=t=>50+(initial-50)*Math.exp(-2*k*t);
 const a=left(n),b=100-a,flow=k*(a-b);
 for(const [x,v,c,label] of [[45,a,green,"A"],[206,b,orange,"B"]]){
 rect(x,46,130,222,"#e3ede9");rect(x,268-2.22*v,130,2.22*v,c);
 text(x+65,30,label+"  "+v.toFixed(1),c,21);text(x+65,295,"相对浓度",ink,16)
 }
 for(const v of [0,50,100]){const y=268-2.22*v;line(417,y,846,y,"#d0ddd8",1);text(404,y+6,v,ink,16,"end")}
 for(const v of [0,25,50,75,100])text(417+4.29*v,294,v,ink,16)
 for(const c of [green,orange]){
 let points="";for(let j=0;j<=n;j++)points+=(417+4.29*j)+","+(268-2.22*(c===green?left(j):100-left(j)))+" ";
 shape("polyline",{points,fill:"none",stroke:c,"stroke-width":3,"stroke-dasharray":c===green?"none":"7 4"});dot(417+4.29*n,268-2.22*(c===green?a:b),5,c)
 }
 text(630,27,"相对浓度随时间变化",ink,19);text(632,324,"时间（相对单位）",ink,16);
 $("read").textContent="A + B = 100　·　净交换速率（A → B） "+flow.toFixed(3);
 }else if(plot){
 const xs=data.map(p=>p[0]),ys=data.map(p=>p[1]),lo=Math.min(...ys),hi=Math.max(...ys);
 const X=x=>125+685*(x-xs[0])/(xs[xs.length-1]-xs[0]),Y=y=>hi===lo?152:260-208*(y-lo)/(hi-lo);
 text(125,25,cfg.y,ink,18,"start");text(477,324,cfg.x);
 for(let i=0;i<=(hi===lo?0:4);i++){
 let val=lo+(hi-lo)*i/4;line(125,Y(val),810,Y(val),"#cbdad5",1);text(115,Y(val)+5,Number(val.toPrecision(5)),ink,16,"end")
 }
 line(125,46,125,270,ink,2);line(125,270,810,270,ink,2)
 text(125,292,xs[0]);text(810,292,xs[xs.length-1]);
 for(let i=0;i<=n;i++){if(i)line(X(xs[i-1]),Y(ys[i-1]),X(xs[i]),Y(ys[i]));dot(X(xs[i]),Y(ys[i]),i===n?8:4,i===n?orange:green)}
 $("read").textContent=cfg.x+" "+xs[n]+"　·　"+cfg.y+" "+ys[n]+(n?"　·　相邻纵坐标差 "+Number((ys[n]-ys[n-1]).toPrecision(6)):"")
 }else{
 svg.style.display="none";
 data.slice(0,n+1).forEach(([a,b],i)=>{const step=document.createElement("li");const title=document.createElement("strong");title.textContent=a;step.append(title,document.createTextNode(b));$("steps").appendChild(step)})
 $("read").textContent=n===limit?"回顾每一步的依据":"请预测下一步"
 }
}
function stop(){clearInterval(timer);timer=null;$("play").textContent="播放"}
function move(i){stop();n=Math.min(limit,Math.max(0,i));$("answer").hidden=true;$("reveal").textContent="揭示追问";draw()}
$("prev").onclick=()=>move(n-1);$("next").onclick=()=>move(n+1);
$("reset").onclick=()=>move(0);$("timeline").oninput=e=>move(+e.target.value);
$("start").oninput=$("rate").oninput=()=>move(0);
$("play").onclick=()=>{if(timer)return stop();if(n===limit)n=0;$("answer").hidden=true;$("reveal").textContent="揭示追问";timer=setInterval(()=>{n++;draw();if(n>=limit)stop()},115)};
$("reveal").onclick=()=>{$("answer").hidden=!$("answer").hidden;$("reveal").textContent=$("answer").hidden?"揭示追问":"收起追问"};
draw();
`;
export function demoHTML(d: Demo) {
  const data = values(d);
  const cfg = JSON.stringify({
    type: d.type,
    title: d.title,
    question: d.question,
    caption: d.caption,
    credit: d.credit,
    x: d.type === "plot" ? d.x : "",
    y: d.type === "plot" ? d.y : "",
    data,
  })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>课堂演示</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f7faf8;color:#173c33;font:17px/1.55 system-ui,'Microsoft YaHei',sans-serif;overflow-wrap:anywhere}main{max-width:1120px;margin:auto;padding:clamp(12px,3vw,38px)}h1{font-size:clamp(22px,3vw,38px);line-height:1.32;margin:0}p{margin:10px 0}#question{font-size:1.12em;border-left:4px solid #bf7142;padding-left:14px}#scene{width:100%;display:block}#read{font-variant-numeric:tabular-nums;text-align:center;color:#155744}button{padding:8px 14px;color:#11483e;border:1px solid #9db7ab;background:white;border-radius:5px;font:inherit;cursor:pointer}#next,#play{background:#135e4d;color:white}button:disabled{opacity:.42}nav,section{display:flex;align-items:center;flex-wrap:wrap;gap:9px}input{accent-color:#12644f;vertical-align:middle}#timeline{flex:1;min-width:95px}ol{padding-left:32px}li{border-bottom:1px solid #cbddd6;padding:12px}li strong{display:block;color:#12644f}li:last-child{background:#e4f1eb}small,footer{font-size:14px;color:#536b62}footer{margin-top:12px}#answer{padding:10px;background:#f7ecd9}label{margin-right:12px}[hidden]{display:none!important}</style></head>
<body><main><h1 id="title"></h1><p id="question"></p>
<section id="params"><label>A 初值 <input type="range" min="0" max="100" value="90" id="start"><output id="initVal"></output></label><label>交换系数 k <input type="range" min="0" max="60" value="20" id="rate"><output id="kVal"></output></label></section>
<svg viewBox="0 0 880 345" role="img" aria-label="按步骤更新的图形" id="scene"></svg><ol id="steps"></ol><p id="read" aria-live="polite"></p>
<nav><button id="reset">回到起点</button><button id="prev">上一步</button><button id="play">播放</button><button id="next">下一步</button><input type="range" value="0" min="0" step="1" aria-label="进度" id="timeline"><span id="count"></span><button id="reveal">揭示追问</button></nav>
<p hidden id="answer"></p><p><small id="note">色柱表示相对浓度，非液面。等体积、封闭、各室均匀混合。A(t)=50+(A₀−50)exp(−2kt)，B(t)=100−A(t)。A 实线，B 虚线。</small></p><footer id="credit"></footer></main>
<script type="application/json" id="config">${cfg}</script><script>${player}</script></body></html>`;
}
