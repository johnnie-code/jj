import{q as x}from"./index-D0pOQDKu.js";import{j as t}from"./motion-BGRKfrlC.js";/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $=x("GitBranch",[["line",{x1:"6",x2:"6",y1:"3",y2:"15",key:"17qcm7"}],["circle",{cx:"18",cy:"6",r:"3",key:"1h7g24"}],["circle",{cx:"6",cy:"18",r:"3",key:"fqmcym"}],["path",{d:"M18 9a9 9 0 0 1-9 9",key:"n2h4wq"}]]);/**
 * @license lucide-react v0.453.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y=x("Star",[["polygon",{points:"12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2",key:"8f66p6"}]]);function a(o,p){return o.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean).map((e,l)=>{const i=`${p}-${l}`;if(e.startsWith("**")&&e.endsWith("**"))return t.jsx("strong",{className:"font-semibold text-ink",children:e.slice(2,-2)},i);if(e.startsWith("`")&&e.endsWith("`"))return t.jsx("code",{children:e.slice(1,-1)},i);if(e.startsWith("*")&&e.endsWith("*"))return t.jsx("em",{children:e.slice(1,-1)},i);const n=e.match(/^\[([^\]]+)\]\(([^)]+)\)$/);if(n){const r=n[2];return/^(https?:\/\/|\/)/.test(r)?t.jsx("a",{href:r,target:"_blank",rel:"noreferrer",children:n[1]},i):t.jsx("span",{children:n[1]},i)}return t.jsx("span",{children:e},i)})}function b({source:o,className:p=""}){const f=o.replace(/\r\n/g,`
`).split(`
`),e=[];let l=[],i=[],n=null;const r=()=>{l.length&&(e.push(t.jsx("p",{children:a(l.join(" "),`p-${e.length}`)},`p-${e.length}`)),l=[])},c=()=>{i.length&&(e.push(t.jsx("ul",{children:i.map((s,h)=>t.jsx("li",{children:a(s,`li-${e.length}-${h}`)},h))},`ul-${e.length}`)),i=[])};for(const s of f){if(n){s.trim().startsWith("```")?(e.push(t.jsx("pre",{className:"not-prose",children:t.jsx("code",{className:"!bg-transparent !p-0 text-[11.5px] leading-5 text-sub",children:n.join(`
`)})},`code-${e.length}`)),n=null):n.push(s);continue}if(s.trim().startsWith("```")){r(),c(),n=[],s.trim().slice(3);continue}if(!s.trim()){r(),c();continue}const h=s.match(/^(#{1,3})\s+(.*)$/);if(h){r(),c();const m=h[1].length,d=a(h[2],`h-${e.length}`),u=`h-${e.length}`;m===1?e.push(t.jsx("h1",{children:d},u)):m===2?e.push(t.jsx("h2",{children:d},u)):e.push(t.jsx("h3",{children:d},u));continue}if(/^[-*]\s+/.test(s.trim())){r(),i.push(s.trim().replace(/^[-*]\s+/,""));continue}if(s.trim().startsWith(">")){r(),c(),e.push(t.jsx("blockquote",{className:"mb-3 border-l-2 border-[var(--accent)]/50 pl-3 text-muted",children:a(s.trim().slice(1).trim(),`bq-${e.length}`)},`bq-${e.length}`));continue}l.push(s.trim())}return r(),c(),n&&e.push(t.jsx("pre",{children:t.jsx("code",{className:"!bg-transparent !p-0 text-[11.5px] leading-5",children:n.join(`
`)})},`code-${e.length}`)),t.jsx("div",{className:`prose-jj ${p}`,children:e})}export{$ as G,b as M,y as S};
