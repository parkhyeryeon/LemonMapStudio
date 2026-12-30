/* Lemon House Map Studio — self-contained vector editor, browser-local projects. */
'use strict';
const $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const STORAGE='lemon-map-studio-v1', COLOR='#666666', ORANGE='#e56812', PURPLE='#8617d5', PINK='#dc3b90';
let serial=0;const uid=()=>`el-${Date.now().toString(36)}-${++serial}`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function element(type,name,x,y,w,h,extra={}){return {id:uid(),type,name,x,y,w,h,color:COLOR,rotation:0,opacity:1,locked:false,...extra};}
function defaultDoc(){
 const e=[], add=(...a)=>{const o=element(...a);e.push(o);return o;};
 const rect=(name,x,y,w,h,c='#d8d8d8')=>add('rect',name,x,y,w,h,{color:c});
 const txt=(name,text,x,y,size=23,weight=400,align='start',bind)=>add('text',name,x,y,200,size*1.4,{text,fontSize:size,weight,align,font:'sans',...(bind?{bind}:{})});
 txt('브랜드 로고','lemon house',46,43,68,700,'start').font='serif';e.at(-1).color='#ce651b';
 txt('브랜드 보조 문구','I N T E R I O R   D E S I G N',147,111,12,400);
 add('pin','제목 핀',851,43,39,56,{color:ORANGE});
 txt('지점 제목','디자인라운지 강동',1231,62,37,700,'end','title');
 rect('S-OIL 건물',57,149,161,61);txt('S-OIL','S-OIL',137,170,24,400,'middle');
 rect('2001아울렛 건물',321,149,900,61);txt('2001아울렛','2001아울렛',770,170,24,400,'middle');
 rect('신한은행 건물',57,279,161,84);txt('신한은행','신한은행',138,307,24,400,'middle');
 rect('파리바게뜨 건물',57,383,161,85);txt('파리바게뜨','파리바게뜨',138,412,23,400,'middle');
 rect('스타벅스 건물',57,487,161,85);txt('스타벅스','스타벅스',138,518,24,400,'middle');
 rect('대우한강베네시티 바탕',321,279,627,233);
 add('polygon','대우한강베네시티 외곽',321,279,627,233,{color:'#bfbfbf',points:[[0,0],[199,44],[435,44],[627,0],[627,233],[448,195],[222,195],[0,233]]});
 rect('푸르지오시티 건물',964,279,257,233);txt('GS25','GS25',1092,307,24,400,'middle');txt('푸르지오시티','천호역한강\n푸르지오시티',1092,378,24,400,'middle');
 txt('올림픽로','올\n림\n픽\n로',289,348,19,300,'middle').color='#929292';
 txt('구천면로','구천면로',925,228,20,300,'middle').color='#929292';
 txt('교보문고','교보문고',406,322,22,400,'middle');txt('샐러리아','샐러리아',637,337,22,400,'middle');
 txt('건물명','대우한강베네시티',343,389,22,600);
 txt('천호동우체국','천호동우체국',867,303,21,400,'middle');
 add('bus','천호우체국 버스',796,337,24,26,{color:'#377ef5'});txt('천호우체국 정류장','천호우체국',828,339,19);
 txt('미분당쌀국수','미분당\n쌀국수',868,410,22,400,'middle');
 const shop=rect('매장 주황 박스',548,388,226,86,ORANGE);shop.role='shop';
 txt('매장 이름','디자인라운지 강동',661,417,22,500,'middle','shopTitle').color='white';
 add('entrance','매장 입구',637,452,48,37,{color:'#ffffff'});
 add('pin','매장 핀',603,335,42,66,{color:ORANGE});
 add('parking','주차장 P',722,302,37,37,{color:'#ef2b2d'});
 add('arrow','주차장 진입 화살표',707,232,50,68,{color:'#ed2528'});
 txt('건물 주차 안내','* 건물 지하주차장 이용가능',460,230,20,600).color='#e92929';
 rect('KT플라자 건물',321,578,276,49);txt('KT플라자','KT플라자',458,589,23,400,'middle');
 rect('봉이뼈해장국 건물',618,578,309,49);txt('봉이뼈해장국','봉이뼈해장국',773,589,23,400,'middle');rect('주변 건물',950,578,271,49);
 rect('현대백화점 건물',321,644,548,90);txt('현대백화점','현대백화점',597,656,24,400,'middle');
 add('bus','현대백화점 버스',363,697,25,27,{color:'#377ef5'});txt('현대백화점 정류장','천호역3번출구·현대백화점',401,699,18);
 rect('이마트 건물',895,644,326,90);txt('이마트','이마트',1058,672,24,400,'middle');
 add('rail','5호선 노선',54,746,1173,34,{color:PURPLE,radius:17});
 add('rail','8호선 노선',227,146,31,646,{color:PINK});
 add('exit','3번 출구',276,667,30,33,{color:'#fbe294',text:'3'});
 add('rail','3번 출구 연결',285,700,12,46,{color:PURPLE});
 add('station','5호선 역 아이콘',302,751,25,25,{color:PURPLE,text:'5'});txt('천호역','천호역',337,749,24,500,'start','station').color='white';txt('5호선 표기','5호선',626,749,23,400,'middle').color='white';
 add('station','8호선 역 아이콘',232,344,23,23,{color:PINK,text:'8'});txt('8호선 표기','호\n선',244,380,22,500,'middle').color='white';
 txt('주소 한 줄','',47,824,26,700,'start','address');
 rect('안내 구분선',46,878,1182,1,'#bdbdbd');txt('오시는 길 제목','| 오시는 길 |',47,901,27,400);
 txt('지하철 제목','● 지하철 이용시',72,951,24,400);add('badge','지하철 노선 배지',73,1006,30,30,{text:'5',color:PURPLE,bind:'line1'});add('badge','지하철 두 번째 노선',117,1006,30,30,{text:'8',color:PINK,bind:'line2'});
 txt('지하철 안내','',159,1008,23,400,'start','subway');txt('주차 제목','주차',73,1100,24,400);add('parking','주차 안내 아이콘',137,1100,29,29,{color:'#777777'});txt('주차 안내','',73,1145,23,400,'start','parking');
 txt('버스 제목','● 버스 이용시',671,951,24,400);
 const doc={id:uid(),version:1,name:'디자인라운지 강동',address:'서울 강동구 천호동 425-5 대우한강베네시티 1층 M101~3호',station:'천호역',lines:'5, 8',subway:'호선 천호역 3번 출구에서 도보 약 3~5분',parking:'건물 자체 지하주차장 이용 가능',buses:[{numbers:'340, 3318, 3321, 3324, 3411',stop:'천호역3번출구·현대백화점 하차\n도보 약 2~3분'},{numbers:'13, 13-2, 16, 30',stop:'천호역3번출구·현대백화점 하차\n도보 약 2~3분'},{numbers:'강동05',stop:'천호우체국 하차 후 도보 약 1~2분'}],theme:'paper',background:null,reference:null,elements:e};syncContent(doc);return doc;
}
function syncContent(d){
 const vals={title:d.name,shopTitle:d.name,address:`${d.name}  |  ${d.address}`,station:d.station,subway:d.subway,parking:d.parking};const lines=d.lines.split(',').map(s=>s.trim()).filter(Boolean);vals.line1=lines[0]||'';vals.line2=lines[1]||'';
 d.elements.forEach(o=>{if(Object.hasOwn(vals,o.bind)){o.text=vals[o.bind];if(o.bind==='line2')o.hidden=!vals.line2;}});
 d.elements=d.elements.filter(o=>!o.bind?.startsWith('bus:')||Number(o.bind.split(':')[1])<d.buses.length);
 d.buses.forEach((b,i)=>{for(const part of ['numbers','stop']){const key=`bus:${i}:${part}`;let o=d.elements.find(e=>e.bind===key);if(!o){o=element('text',`버스 ${i+1} ${part==='numbers'?'번호':'안내'}`,675,990+i*88+(part==='stop'?35:0),520,part==='stop'?45:32,{bind:key,text:'',fontSize:part==='numbers'?25:21,weight:part==='numbers'?700:400,font:'sans',align:'start'});d.elements.push(o);}o.text=b[part];}});
}
let projects,activeId,doc,selection=null,zoom=null,tool='select',polyDraft=[],drag=null,undoStack=[],redoStack=[],lastToast;
projects=[defaultDoc()];
doc=projects.find(p=>p.id===activeId)||projects[0];activeId=doc.id;
function history(){undoStack.push(JSON.stringify(doc));if(undoStack.length>80)undoStack.shift();redoStack=[];updateHistory();}
function updateHistory(){$('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length;}
function persist(){}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(lastToast);lastToast=setTimeout(()=>$('toast').classList.remove('show'),2800);}
function commit(fn){history();fn();persist();render();}
function restore(s){const v=JSON.parse(s);projects[projects.findIndex(p=>p.id===activeId)]=v;doc=v;selection=null;persist();refreshForms();render();}
$('undo').onclick=()=>{if(!undoStack.length)return;redoStack.push(JSON.stringify(doc));restore(undoStack.pop());updateHistory();};
$('redo').onclick=()=>{if(!redoStack.length)return;undoStack.push(JSON.stringify(doc));restore(redoStack.pop());updateHistory();};
function glyph(o){
 const w=o.w,h=o.h,c=esc(o.color),t=esc(o.text);let s='';
 if(o.type==='rect'||o.type==='rail')s=`<rect width="${w}" height="${h}" rx="${o.radius||0}" fill="${c}"/>`;
 if(o.type==='polygon')s=`<polygon points="${o.points.map(p=>p.join(',')).join(' ')}" fill="${c}"/>`;
 if(o.type==='text'){const fs=o.fontSize||22,f=o.font==='serif'?'Georgia,Times New Roman,serif':"'Noto Sans KR','Malgun Gothic',Arial,sans-serif";s=`<text fill="${c}" font-family="${f}" font-size="${fs}" font-weight="${o.weight||400}" text-anchor="${o.align||'start'}" dominant-baseline="hanging">${String(o.text||'').split('\n').map((l,i)=>`<tspan x="0" dy="${i?fs*1.35:0}">${esc(l)}</tspan>`).join('')}</text>`;}
 if(o.type==='pin')s=`<svg width="${w}" height="${h}" viewBox="0 0 44 67" overflow="visible"><path d="M22 65C17 54 2 32 2 22A20 20 0 0 1 42 22C42 32 27 54 22 65Z" fill="white" stroke="${c}" stroke-width="2.8"/><circle cx="22" cy="22" r="8" fill="none" stroke="${c}" stroke-width="2.8"/></svg>`;
 if(o.type==='entrance')s=`<svg width="${w}" height="${h}" viewBox="0 0 50 40"><path d="M1 27V1H49V27M25 40V13M17 21L25 13L33 21" stroke="${c}" stroke-width="3" fill="none"/></svg>`;
 if(o.type==='parking'||o.type==='badge'||o.type==='station'||o.type==='exit'){const fill=o.type==='station'?'white':c,fg=o.type==='station'?c:o.type==='exit'?'#666':'white';s=`<svg width="${w}" height="${h}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${fill}" ${o.type==='exit'?'stroke="#a08b60" stroke-width="2"':''}/><text x="20" y="21" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="Arial,sans-serif" font-size="27" font-weight="600">${o.type==='parking'?'P':t}</text></svg>`;}
 if(o.type==='arrow')s=`<svg width="${w}" height="${h}" viewBox="0 0 55 70"><path d="M0 4H30V49" fill="none" stroke="${c}" stroke-width="8"/><path d="M14 45L30 66L46 45Z" fill="${c}"/></svg>`;
 if(o.type==='bus')s=`<svg width="${w}" height="${h}" viewBox="0 0 26 28"><rect width="26" height="28" rx="5" fill="${c}"/><rect x="7" y="5" width="12" height="16" rx="3" stroke="white" fill="none" stroke-width="1.5"/><path d="M7 14H19M10 22L8 25M16 22L18 25" stroke="white" stroke-width="1.5"/><circle cx="10" cy="18" r="1" fill="white"/><circle cx="16" cy="18" r="1" fill="white"/></svg>`;
 if(o.type==='crosswalk')s=Array.from({length:6},(_,i)=>`<rect x="${i*w/6}" width="${w/10}" height="${h}" fill="${c}"/>`).join('');
 if(o.type==='image')s=`<image width="${w}" height="${h}" href="${esc(o.src)}" preserveAspectRatio="none"/>`;
 return s;
}
const defs=`<defs><filter id="paperNoise"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs>`;
function sceneMarkup(exporting=false){let s=defs+'<rect width="1280" height="1280" fill="white"/>';
 if(doc.theme==='paper')s+='<rect width="1280" height="1280" fill="#fafaf9"/><rect width="1280" height="1280" filter="url(#paperNoise)" opacity=".065"/>';
 if(doc.background)s+=`<image width="1280" height="1280" href="${esc(doc.background)}" preserveAspectRatio="xMidYMid slice"/>`;
 if(!exporting&&doc.reference&&$('showReference').checked)s+=`<image x="40" y="145" width="1190" height="635" opacity="${$('refOpacity').value}" href="${esc(doc.reference)}" preserveAspectRatio="xMidYMid meet"/>`;
 for(const o of doc.elements){if(o.hidden)continue;s+=`<g ${exporting?'':`data-id="${o.id}" data-locked="${!!o.locked}"`} transform="translate(${o.x} ${o.y}) rotate(${o.rotation||0})" opacity="${o.opacity??1}">${glyph(o)}</g>`;}return s;
}
function render(){const board=$('board');board.innerHTML=sceneMarkup();if(polyDraft.length){const p=document.createElementNS(NS,'polyline');p.setAttribute('points',polyDraft.map(a=>a.join(',')).join(' '));p.setAttribute('fill','#e66b1820');p.setAttribute('stroke',ORANGE);p.setAttribute('stroke-width','3');board.appendChild(p);}
 if(selection){const group=[...board.querySelectorAll('[data-id]')].find(g=>g.dataset.id===selection);if(group){try{const b=group.getBBox(),o=selected();const overlay=document.createElementNS(NS,'g');overlay.setAttribute('pointer-events','none');overlay.setAttribute('transform',group.getAttribute('transform'));overlay.innerHTML=`<rect x="${b.x-6}" y="${b.y-6}" width="${b.width+12}" height="${b.height+12}" fill="none" stroke="${o.locked?'#8a8a8a':ORANGE}" stroke-width="2" stroke-dasharray="${o.locked?'6 4':'none'}"/>`;board.appendChild(overlay);}catch{}}}
 $('docTitle').textContent=doc.name+' · 오시는 길';updateHistory();renderLayers();refreshProperties();fitCanvas();
}
function selected(){return doc.elements.find(e=>e.id===selection);}
function choose(id){selection=id;render();}
function fitCanvas(){const v=$('canvasViewport'),scale=zoom??Math.max(.15,Math.min((v.clientWidth-60)/1280,(v.clientHeight-54)/1280,1));$('boardWrap').style.width=1280*scale+'px';$('boardWrap').style.height=1280*scale+'px';$('board').style.width=1280*scale+'px';$('board').style.height=1280*scale+'px';$('zoomLabel').textContent=Math.round(scale*100)+'%';}
new ResizeObserver(fitCanvas).observe($('canvasViewport'));
$('zoomIn').onclick=()=>{zoom=Math.min(2,(zoom??$('board').getBoundingClientRect().width/1280)+.1);fitCanvas();};$('zoomOut').onclick=()=>{zoom=Math.max(.15,(zoom??$('board').getBoundingClientRect().width/1280)-.1);fitCanvas();};$('zoomFit').onclick=()=>{zoom=null;fitCanvas();};
function boardPoint(e){const p=$('board').createSVGPoint();p.x=e.clientX;p.y=e.clientY;const v=p.matrixTransform($('board').getScreenCTM().inverse());return [Math.round(v.x),Math.round(v.y)];}
$('board').addEventListener('pointerdown',e=>{if(e.button!==0)return;const p=boardPoint(e);if(tool==='polygon'){polyDraft.push(p);render();return;}const g=e.target.closest('[data-id]');if(!g){choose(null);return;}selection=g.dataset.id;const o=selected();render();if(o.locked)return;history();drag={id:o.id,start:p,x:o.x,y:o.y,moved:false};$('board').setPointerCapture(e.pointerId);});
$('board').addEventListener('pointermove',e=>{if(!drag)return;const o=doc.elements.find(e=>e.id===drag.id),p=boardPoint(e);o.x=drag.x+p[0]-drag.start[0];o.y=drag.y+p[1]-drag.start[1];drag.moved=true;render();});
function endDrag(){if(drag){if(drag.moved&&selected())selected().customPosition=true;if(!drag.moved){undoStack.pop();updateHistory();}persist();drag=null;}}$('board').addEventListener('pointerup',endDrag);$('board').addEventListener('pointercancel',endDrag);
$('board').addEventListener('dblclick',e=>{if(tool==='polygon'){finishPolygon();return;}const g=e.target.closest('[data-id]'),o=doc.elements.find(x=>x.id===g?.dataset.id);if(o?.type==='text'&&!o.locked){const text=prompt('글자 수정',o.text);if(text!==null)commit(()=>{o.text=text;syncLabelEdit(o);});}});
function finishPolygon(){if(polyDraft.length<3){toast('꼭짓점을 3개 이상 찍어주세요.');return;}const xs=polyDraft.map(p=>p[0]),ys=polyDraft.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);commit(()=>{const o=element('polygon','사용자 도형',x,y,w,h,{color:'#bfbfbf',points:polyDraft.map(p=>[p[0]-x,p[1]-y])});doc.elements.push(o);selection=o.id;polyDraft=[];setTool('select');});}
function setTool(t){tool=t;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));$('interactionHint').textContent=t==='polygon'?'꼭짓점을 차례로 클릭하세요 · Enter 또는 더블클릭으로 완성 · Esc 취소':'요소를 선택해 드래그하세요 · 방향키로 미세 이동 · Shift로 10px 이동';}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{polyDraft=[];setTool(b.dataset.tool);render();});
const presets={text:['새 글자',480,350,220,35,{text:'새 매장 이름',fontSize:24,weight:400,font:'sans',align:'start'}],rect:['새 건물',420,300,200,130,{color:'#d8d8d8'}],pin:['새 매장 핀',600,300,44,67,{color:ORANGE}],entrance:['새 입구',600,430,48,38,{color:'white'}],parking:['새 주차장',700,300,36,36,{color:'#ed2b2d'}],arrow:['새 화살표',700,230,54,70,{color:'#ed2b2d'}],rail:['새 지하철 노선',340,690,500,30,{color:PURPLE,radius:15}],exit:['새 출구',300,650,28,28,{text:'3',color:'#fbe294'}],bus:['새 버스정류장',600,300,24,27,{color:'#377ef5'}],crosswalk:['새 횡단보도',400,520,65,25,{color:'#d8d8d8'}]};
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>commit(()=>{setTool('select');const a=presets[b.dataset.add],o=element(b.dataset.add,...structuredClone(a));doc.elements.push(o);selection=o.id;}));
const kinds={text:'글자',rect:'건물 도형',polygon:'다각형',pin:'매장 핀',entrance:'입구 표시',parking:'주차 아이콘',rail:'지하철 노선',station:'역 표시',badge:'노선 배지',exit:'출구',arrow:'화살표',bus:'버스정류장',crosswalk:'횡단보도',image:'이미지'};
function renderLayers(){const list=$('layerList');list.replaceChildren();for(const o of [...doc.elements].reverse()){const b=document.createElement('button');b.className='layer-row'+(o.id===selection?' active':'');b.innerHTML=`<span>${o.type==='text'?'T':o.type==='pin'?'♧':'□'}</span><span class="layer-name">${esc(o.name)}</span><span>${o.locked?'🔒':''}</span>`;b.onclick=()=>choose(o.id);list.appendChild(b);}}
const propMap={propName:'name',propText:'text',propFontSize:'fontSize',propWeight:'weight',propFont:'font',propAlign:'align',propX:'x',propY:'y',propW:'w',propH:'h',propRotation:'rotation',propColor:'color',propOpacity:'opacity'};
function refreshProperties(){const o=selected();$('emptyProperties').hidden=!!o;$('selectedProperties').hidden=!o;if(!o)return;$('elementKind').textContent=kinds[o.type]||o.type;$('lockElement').textContent=o.locked?'잠금 해제':'잠금';$('textProperties').hidden=o.type!=='text';$('polygonProperties').hidden=o.type!=='polygon';for(const [id,key] of Object.entries(propMap)){if(document.activeElement===$(id))continue;let v=o[key]??'';if(id==='propOpacity')v=Math.round((o.opacity??1)*100);if(id==='propColor'&&!/^#[\da-f]{6}$/i.test(v))v=v==='white'?'#ffffff':'#666666';$(id).value=v;}if(o.type==='polygon'&&document.activeElement!==$('propPoints'))$('propPoints').value=o.points.map(p=>p.join(', ')).join('\n');}
for(const [id,key] of Object.entries(propMap)){$(id).addEventListener('change',()=>{const o=selected();if(!o)return;if(o.locked){toast('잠금을 해제한 뒤 수정하세요.');refreshProperties();return;}let v=$(id).value;if(['fontSize','weight','x','y','w','h','rotation','opacity'].includes(key)){v=Number(v);if(!Number.isFinite(v))return;if(['w','h','fontSize'].includes(key))v=Math.max(1,v);if(key==='opacity')v=Math.max(0,Math.min(100,v))/100;}commit(()=>{if(['polygon','pathline'].includes(o.type)&&(key==='w'||key==='h')){const i=key==='w'?0:1,scale=v/o[key];o.points=o.points.map(p=>p.map((n,j)=>j===i?Math.round(n*scale):n));}if(key==="color")o.customColor=true;if(["x","y"].includes(key))o.customPosition=true;o[key]=v;if(key==='text')syncLabelEdit(o);});});}
$('applyPoints').onclick=()=>{const o=selected();if(!o||o.locked)return;const points=$('propPoints').value.trim().split('\n').map(l=>l.split(',').map(Number));if(points.length<3||points.some(p=>p.length!==2||p.some(n=>!Number.isFinite(n)))){toast('X,Y 좌표를 세 줄 이상 입력해주세요.');return;}commit(()=>{o.points=points;o.w=Math.max(...points.map(p=>p[0]))||1;o.h=Math.max(...points.map(p=>p[1]))||1;});};
$('lockElement').onclick=()=>{const o=selected();if(o)commit(()=>{o.locked=!o.locked;if(!o.locked&&o.fixed)o.manualUnlock=true});};
function duplicate(){const o=selected();if(!o)return;if(o.fixed){toast('공통 요소는 복제할 수 없습니다.');return;}commit(()=>{const c=structuredClone(o);c.id=uid();c.x+=20;c.y+=20;c.name+=' 복사';c.locked=false;delete c.bind;doc.elements.push(c);selection=c.id;});}
function removeElement(){const o=selected();if(!o)return;if(o.locked){toast('잠금을 먼저 해제해주세요.');return;}commit(()=>{doc.elements=doc.elements.filter(e=>e.id!==o.id);selection=null;});}
$('duplicate').onclick=duplicate;$('deleteElement').onclick=removeElement;
$('bringFront').onclick=()=>{const o=selected();if(o&&!o.locked)commit(()=>{doc.elements=doc.elements.filter(x=>x!==o);doc.elements.push(o);});};$('sendBack').onclick=()=>{const o=selected();if(o&&!o.locked)commit(()=>{doc.elements=doc.elements.filter(x=>x!==o);doc.elements.unshift(o);});};
document.querySelectorAll('[data-align]').forEach(b=>b.onclick=()=>{const o=selected();if(!o||o.locked)return;commit(()=>{if(b.dataset.align==='centerX')o.x=o.type==='text'?640:(1280-o.w)/2;else o.y=(1280-o.h)/2;});});
$('selectShop').onclick=()=>choose(doc.elements.find(e=>e.role==='shop')?.id);
document.addEventListener('keydown',e=>{if($('vault').open||$('exchangeDialog').open)return;if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;if(e.key==='Escape'){polyDraft=[];setTool('select');selection=null;render();return;}if(e.key==='Enter'&&tool==='polygon'){e.preventDefault();finishPolygon();return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();duplicate();return;}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeElement();return;}const o=selected();if(o&&!o.locked&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();commit(()=>{const step=e.shiftKey?10:1;o.customPosition=true;o.x+=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0;o.y+=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;});}if(e.key.toLowerCase()==='v')setTool('select');});
const infoMap={branchName:'name',address:'address',station:'station',lines:'lines',subway:'subway',parking:'parking'};
function refreshForms(){for(const [id,k] of Object.entries(infoMap))$(id).value=doc[k]||'';const select=$('branchSelect');select.replaceChildren();projects.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;select.appendChild(o);});select.value=doc.id;renderBusFields();document.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('active',b.dataset.theme===doc.theme));}
for(const [id,k] of Object.entries(infoMap))$(id).addEventListener('input',()=>{history();doc[k]=$(id).value;syncContent(doc);persist();render();if(id==='branchName')$('branchSelect').selectedOptions[0].textContent=doc.name||'이름 없는 지점';});
function renderBusFields(){const wrap=$('busFields');wrap.replaceChildren();doc.buses.forEach((b,i)=>{const div=document.createElement('div');div.className='bus-card';div.innerHTML=`<div class="bus-card-head"><span>버스 안내 ${i+1}</span><button aria-label="버스 안내 삭제">×</button></div><label>버스 번호<input value="${esc(b.numbers)}" data-part="numbers"></label><label>정류장 · 도보 시간<textarea rows="2" data-part="stop">${esc(b.stop)}</textarea></label>`;div.querySelector('button').onclick=()=>commit(()=>{doc.buses.splice(i,1);doc.elements=doc.elements.filter(o=>!o.bind?.startsWith('bus:'));syncContent(doc);renderBusFields();});div.querySelectorAll('[data-part]').forEach(input=>input.oninput=()=>{history();doc.buses[i][input.dataset.part]=input.value;syncContent(doc);persist();render();});wrap.appendChild(div);});}
$('addBus').onclick=()=>{if(doc.buses.length>=5){toast('버스 안내는 최대 5개까지 추가할 수 있습니다.');return;}commit(()=>{doc.buses.push({numbers:'버스 번호',stop:'정류장 하차 후 도보 약 3분'});syncContent(doc);renderBusFields();});};
$('branchSelect').onchange=()=>{doc=projects.find(p=>p.id===$('branchSelect').value);activeId=doc.id;selection=null;undoStack=[];redoStack=[];persist();refreshForms();render();};
function newProject(copy=true){const name=prompt('새 지점 이름을 입력하세요.','디자인라운지 새 지점');if(!name?.trim())return;const p=copy?structuredClone(doc):defaultDoc();p.id=uid();p.name=name.trim();p.address='새 지점 주소를 입력하세요';const title=p.elements.find(o=>o.bind==='title');if(title)title.text=p.name;syncContent(p);projects.push(p);doc=p;activeId=p.id;selection=null;undoStack=[];redoStack=[];persist();refreshForms();render();toast('현재 디자인을 복사해 새 지점을 만들었습니다.');}
$('newBranch').onclick=()=>newProject();$('branchMore').onclick=()=>{const action=prompt('1: 현재 지점 복제\n2: 현재 지점 삭제\n3: 새 기본 템플릿에서 만들기','1');if(action==='1')newProject();if(action==='3')newProject(false);if(action==='2'){if(projects.length===1){toast('지점이 하나일 때는 삭제할 수 없습니다.');return;}if(confirm(`‘${doc.name}’ 지점을 삭제할까요? 프로젝트 파일로 저장한 사본은 유지됩니다.`)){projects=projects.filter(p=>p.id!==activeId);doc=projects[0];activeId=doc.id;selection=null;undoStack=[];redoStack=[];persist();refreshForms();render();}}};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));$('infoTab').hidden=b.dataset.tab!=='info';$('designTab').hidden=b.dataset.tab!=='design';});
document.querySelectorAll('[data-right-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-right-tab]').forEach(x=>x.classList.toggle('active',x===b));$('propertiesPanel').hidden=b.dataset.rightTab!=='properties';$('layersPanel').hidden=b.dataset.rightTab!=='layers';});
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>commit(()=>{doc.theme=b.dataset.theme;refreshForms();}));
async function readImage(file){if(!file)return null;if(file.size>5*1024*1024)throw Error('5MB 이하 이미지를 사용해주세요.');const src=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file);});const img=await loadImage(src);return {src,w:img.naturalWidth,h:img.naturalHeight};}
function loadImage(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('이미지를 열 수 없습니다. PNG 또는 JPG를 사용해주세요.'));i.src=src;});}
for(const id of ['logoFile','backgroundFile','referenceFile'])$(id).onchange=async e=>{try{const v=await readImage(e.target.files[0]);if(!v)return;commit(()=>{if(id==='logoFile'){const o=element('image','업로드한 원본 로고',45,38,380,380*v.h/v.w,{src:v.src});doc.elements.push(o);selection=o.id;}if(id==='backgroundFile')doc.background=v.src;if(id==='referenceFile'){doc.reference=v.src;$('showReference').checked=true;}});toast('이미지를 불러왔습니다.');}catch(err){toast(err.message);}e.target.value='';};
$('clearBg').onclick=()=>commit(()=>doc.background=null);$('showReference').onchange=render;$('refOpacity').oninput=render;
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function filename(ext){return (doc.name||'약도').replace(/[\\/:*?"<>|]/g,'_')+'_오시는길.'+ext;}
$('saveJson').onclick=()=>download(new Blob([JSON.stringify({format:'lemon-map-studio',version:1,document:doc},null,2)],{type:'application/json'}),filename('json'));
$('loadJson').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>25*1024*1024)throw Error('프로젝트 파일이 너무 큽니다.');const json=JSON.parse(await f.text());const p=json.document;if(json.format!=='lemon-map-studio'||json.version!==1||!p||!Array.isArray(p.elements)||p.elements.length>700||!p.name||!Array.isArray(p.buses))throw Error('올바른 약도 스튜디오 프로젝트가 아닙니다.');for(const o of p.elements){if(!Object.hasOwn(kinds,o.type)||!['x','y','w','h'].every(k=>Number.isFinite(o[k]))||o.type==='polygon'&&(!Array.isArray(o.points)||o.points.length<3||o.points.some(q=>q.length!==2||q.some(n=>!Number.isFinite(n))))||o.type==='image'&&!/^data:image\//.test(o.src))throw Error('지원하지 않는 요소가 있습니다.');}for(const k of ['background','reference'])if(p[k]&&!/^data:image\//.test(p[k]))throw Error('지원하지 않는 이미지입니다.');p.id=uid();projects.push(p);doc=p;activeId=p.id;selection=null;undoStack=[];redoStack=[];persist();refreshForms();render();toast('프로젝트를 불러왔습니다.');}catch(err){toast(err.message);}e.target.value='';};
$('exportBtn').onclick=()=>$('exportDialog').showModal();$('helpBtn').onclick=()=>$('helpDialog').showModal();document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
function svgString(size=1280){return `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="0 0 1280 1280">${sceneMarkup(true)}</svg>`;}
$('downloadSvg').onclick=()=>{download(new Blob([svgString()],{type:'image/svg+xml;charset=utf-8'}),filename('svg'));toast('SVG 파일을 저장했습니다.');};
$('downloadPng').onclick=async()=>{const b=$('downloadPng');b.disabled=true;b.textContent='이미지를 만드는 중…';let url;try{await document.fonts.ready;const n=Number($('exportSize').value);url=URL.createObjectURL(new Blob([svgString(n)],{type:'image/svg+xml;charset=utf-8'}));const img=await loadImage(url);const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(img,0,0,n,n);const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('이미지를 저장할 수 없습니다.');download(blob,filename('png'));toast('PNG 이미지를 저장했습니다.');}catch(err){toast(err.message);}finally{if(url)URL.revokeObjectURL(url);b.disabled=false;b.textContent='PNG 이미지 저장';}};
$('printPdf').onclick=()=>{document.querySelector('.print-poster')?.remove();const div=document.createElement('div');div.className='print-poster';div.style.display='none';div.innerHTML=svgString();document.body.appendChild(div);$('exportDialog').close();window.print();};
refreshForms();render();persist();

function syncLabelEdit(o){
 const b=o.bind
 if(!b)return
 if(b==='address'){
  const parts=o.text.split(/\s*\|\s*/)
  if(parts.length>1){doc.name=parts.shift().trim();doc.address=parts.join(' | ').trim()}
  else doc.address=o.text.trim()
 }else if(b==='title')doc.name=o.text
 else if(['parking','subway','station'].includes(b))doc[b]=o.text
 else if(b.startsWith('bus:')){const [,i,key]=b.split(':');if(doc.buses[i])doc.buses[i][key]=o.text}
 else{delete o.bind;return}
 syncContent(doc);refreshForms()
}
