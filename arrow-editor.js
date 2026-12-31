'use strict';
(()=>{
 const board=$('board'),ns='http://www.w3.org/2000/svg';
 const glyphBefore=glyph;
 const dimensions=o=>{const cx=o.w*30/55,head=Math.min(21,Math.max(10,o.h*.3)),top=o.tailRatio!=null?Math.max(4,o.h*(1-o.tailRatio)):4,len=Math.max(0,o.tailLength??o.w*28/55),dir=o.tailDirection==='right'?1:-1;return{cx,head,top,len,dir}};
 glyph=function(o){if(o.type!=='arrow')return glyphBefore(o);const {cx,head,top,len,dir}=dimensions(o),end=o.h-head,color=esc(o.color);let path=`<path d="M${cx} ${top} V${end}" fill="none" stroke="${color}" stroke-width="6"/>`;if(o.arrowTail!==false)path+=`<path d="M${cx} ${top} H${cx+dir*len}" fill="none" stroke="${color}" stroke-width="6"/>`;return path+`<path d="M${cx-12} ${end} L${cx} ${o.h} L${cx+12} ${end}Z" fill="${color}"/>`};
 const controls=$('arrowControls');controls.innerHTML='<p>화살표 설정</p><label><input type="checkbox" id="arrowTail"> 꼬리 표시</label><label>꼬리 방향 <select id="arrowDirection"><option value="left">왼쪽</option><option value="right">오른쪽</option></select></label><label>꼬리 길이 <input id="tailLength" type="number" min="0" max="1000" step="1"></label><label>화살표 길이 <input id="arrowHeight" type="number" min="25" max="1500" step="1"></label><p>약도 위 노란 점은 꼬리, 파란 점은 화살표 길이를 조절합니다.</p>';
 const previousRefresh=refreshProperties;
 refreshProperties=function(){previousRefresh();const o=selected();if(!o||o.type!=='arrow')return;const d=dimensions(o);$('arrowTail').checked=o.arrowTail!==false;$('tailLength').value=Math.round(d.len);$('arrowDirection').value=d.dir>0?'right':'left';$('arrowHeight').value=Math.round(o.h)};
 function set(fn){const o=selected();if(o?.type==='arrow'&&!o.locked)commit(()=>fn(o))}
 $('arrowTail').onchange=e=>set(o=>{o.arrowTail=e.target.checked});
 $('tailLength').onchange=e=>{const n=Number(e.target.value);if(Number.isFinite(n))set(o=>{o.tailLength=Math.max(0,Math.min(1000,n));o.arrowTail=true})};
 $('arrowDirection').onchange=e=>set(o=>{o.tailDirection=e.target.value;o.arrowTail=true});
 $('arrowHeight').onchange=e=>{const n=Number(e.target.value);if(Number.isFinite(n))set(o=>{o.h=Math.max(25,Math.min(1500,n))})};
 const previousRender=render;
 render=function(){previousRender();const o=selected();if(!o||o.type!=='arrow'||o.locked)return;const d=dimensions(o),g=document.createElementNS(ns,'g'),s=Math.max(5,9/(zoom??(board.getBoundingClientRect().width/1280)));g.setAttribute('transform',`translate(${o.x} ${o.y}) rotate(${o.rotation||0})`);g.innerHTML=`<circle data-arrow="tail" cx="${d.cx+d.dir*d.len}" cy="${d.top}" r="${s}" fill="#ffcf28" stroke="#9b7200" stroke-width="2" style="cursor:ew-resize"/><circle data-arrow="shaft" cx="${d.cx}" cy="${o.h}" r="${s}" fill="#2588f5" stroke="#07529d" stroke-width="2" style="cursor:ns-resize"/>`;board.appendChild(g)};
 const toLocal=(e,o)=>{const p=board.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(board.getScreenCTM().inverse()),a=-(o.rotation||0)*Math.PI/180,x=q.x-o.x,y=q.y-o.y;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]};
 let editing=null;
 board.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-arrow]'),o=selected();if(!h||!o||o.type!=='arrow'||o.locked||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();history();editing={id:o.id,kind:h.dataset.arrow};board.setPointerCapture(e.pointerId)},true);
 board.addEventListener('pointermove',e=>{if(!editing)return;e.preventDefault();e.stopImmediatePropagation();const o=selected();if(!o||o.id!==editing.id)return;const [x,y]=toLocal(e,o),d=dimensions(o);if(editing.kind==='tail'){o.tailDirection=x>=d.cx?'right':'left';o.tailLength=Math.min(1000,Math.abs(x-d.cx));o.arrowTail=true}else{o.h=Math.max(25,Math.min(1500,y))}o.customPosition=true;render()},true);
 function end(e){if(!editing)return;e.stopImmediatePropagation();editing=null;persist();render()}board.addEventListener('pointerup',end,true);board.addEventListener('pointercancel',end,true);
})();

