let adminKey=''
/* Brand-locked map generation workflow. No AI key is ever stored in a project. */
'use strict';
const B=BrandEngine;
let sessionToken='',aiConfigured=false,pendingDiagram=null,mapImage=null,mapMarkers={target:null,parking:null},markerMode='target',busyGenerating=false;
const ORIGINAL_COMMON=['브랜드 로고','브랜드 보조 문구','제목 핀','지점 제목','주소 한 줄','안내 구분선','오시는 길 제목','지하철 제목','지하철 노선 배지','지하철 두 번째 노선','지하철 안내','주차 제목','주차 안내 아이콘','주차 안내','버스 제목'];
function roleOf(o){if(o.bind==='title')return'title';if(o.bind==='address')return'address';if(o.bind==='shopTitle')return'store';if(o.bind==='parking'||o.bind==='subway'||o.bind?.endsWith(':stop'))return'body';if(o.bind?.endsWith(':numbers'))return'busNumbers';if(o.bind==='station')return'station';if(o.name==='오시는 길 제목')return'section';if(['지하철 제목','주차 제목','버스 제목'].includes(o.name))return'heading';if(o.name==='건물명')return'buildingName';if(['올림픽로','구천면로'].includes(o.name))return'road';if(o.name==='건물 주차 안내')return'parking';if(o.color==='white'||o.color==='#ffffff')return'station';return'mapLabel';}
const isIcon=o=>o&&['badge','pin','parking','entrance','exit','station','arrow','bus','crosswalk','rail','pathline'].includes(o.type)
const keepCommon=o=>o.zone==='fixed'||ORIGINAL_COMMON.includes(o.name)||o.bind?.startsWith('bus:')
function applyBrandLocks(d){
 d.brand=d.brand||{};d.stylesLocked=true;
 for(const o of d.elements){
  if(isIcon(o)){
 if(ORIGINAL_COMMON.includes(o.name))o.zone='fixed'
 if(!o.iconEditable){if(o.fixed||o.zone==='fixed'||ORIGINAL_COMMON.includes(o.name))o.locked=false;o.fixed=false;o.iconEditable=true}
 if(o.bind?.startsWith('line')&&!o.customColor)o.color=B.lineColor(o.text)
 continue
 }
 if(o.manualUnlock)continue; if(!o.brandRole&&o.type==='text')o.brandRole=roleOf(o);
  if(ORIGINAL_COMMON.includes(o.name)||o.bind?.startsWith('bus:')){o.fixed=true;o.locked=true;o.zone='fixed';}
  if(o.type==='text'&&o.name!=='브랜드 로고'&&o.name!=='브랜드 보조 문구')Object.assign(o,B.styleFor(o));
  if(o.name==='브랜드 보조 문구'){o.fontSize=12;o.weight=400;o.color=B.PALETTE.road;o.fixed=o.locked=true;}
  if(o.name==='브랜드 로고'){o.color='#df690b';o.fixed=o.locked=true;}
  if(o.type==='text'&&o.mapGenerated&&o.bind==='shopTitle'){o.text=d.name.length>8?d.name.replace(/\s+(\S+)$/,'\n$1'):d.name;}
  if(o.type==='rect'&&o.role==='shop')o.brandRole='storeBlock';
  if(o.brandRole&&o.type!=='text')Object.assign(o,B.styleFor(o));
  if(o.type==='badge'&&o.bind?.startsWith('line'))o.color=B.lineColor(o.text);
 }
 const savedLogo=d.elements.find(o=>o.role==='brandLogo'&&o.manualUnlock);if(savedLogo&&d.brand.logoData)savedLogo.src=d.brand.logoData;else if(d.brand.logoData){d.elements=d.elements.filter(o=>!['브랜드 로고','브랜드 보조 문구'].includes(o.name)&&o.role!=='brandLogo');const logo=element('image','고정 원본 로고',43,42,430,91,{src:d.brand.logoData,role:'brandLogo',fixed:true,locked:true,zone:'fixed'});logo.id='brand-fixed-logo';d.elements.push(logo);}
 if(d.brand.backgroundData)d.background=d.brand.backgroundData;
 const palette=d.brand.palette;
 if(palette){for(const o of d.elements){if(isIcon(o)||o.manualUnlock)continue;if(o.type==='text'&&o.name!=='브랜드 로고'&&o.name!=='브랜드 보조 문구'){const role=o.brandRole;o.color=role==='store'||role==='station'?'#ffffff':role==='parking'?palette.parking:role==='road'?B.PALETTE.road:palette.text;}if(o.brandRole==='storeBlock')o.color=palette.store;if(o.brandRole==='building')o.color=palette.building;if(o.brandRole==='pin')o.color=palette.pin;if(o.brandRole==='parkingIcon')o.color=palette.parking;if(o.brandRole==='bus')o.color=palette.bus;}}
 if(d.footerLayout&&d.footerLayout!=='subway-left'){
  const busOnly=d.footerLayout==='bus-only',coords={'버스 제목':[90,951],'지하철 제목':[675,951],'지하철 노선 배지':[675,1006],'지하철 두 번째 노선':[719,1006],'지하철 안내':[761,1008],'주차 제목':[busOnly?805:675,busOnly?951:1100],'주차 안내 아이콘':[busOnly?869:739,busOnly?951:1100],'주차 안내':[busOnly?805:675,busOnly?1000:1145]};
  for(const o of d.elements){if(o.manualUnlock)continue;if(coords[o.name]&&(!isIcon(o)||!o.customPosition)){[o.x,o.y]=coords[o.name];}if(['지하철 제목','지하철 노선 배지','지하철 두 번째 노선','지하철 안내'].includes(o.name))o.hidden=busOnly||(o.bind==='line2'&&!String(d.lines).split(',')[1]?.trim());if(o.bind?.startsWith('bus:'))o.x=90;}
 }
 fixRoutes(d)
}
globalThis.applyBrandLocks=applyBrandLocks;
kinds.pathline='도로·노선';
const oldGlyph=glyph;
glyph=function(o){
 if(o.type==='pathline')return`<polyline points="${o.points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${esc(o.color)}" stroke-width="${o.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`;
 return oldGlyph(o).replace(/font-family="[^"]*"/g,`font-family="${o.name==='브랜드 로고'?'Georgia,serif':'Pretendard, sans-serif'}"`);
};
const baseScene=sceneMarkup;
sceneMarkup=function(exporting=false){const content=baseScene(exporting);return content.replace('<defs>',`<defs><clipPath id="mapClip"><rect x="${B.MAP.x}" y="${B.MAP.y}" width="${B.MAP.w}" height="${B.MAP.h}"/></clipPath>`);};
const baseRefreshProperties=refreshProperties;
const baseRefreshForms=refreshForms;
refreshForms=function(){baseRefreshForms();$('footerLayout').value=doc.footerLayout||'subway-left';$('brandReferenceName').textContent=doc.brand?.referenceName?doc.brand.referenceName+' · 로고·배경·색상 고정':'원본 로고·배경을 등록해주세요.';};
refreshProperties=function(){
 baseRefreshProperties()
 const o=selected()
 if(!o)return
 if(o.type==='exit')$('textProperties').hidden=false
 for(const id of Object.keys(propMap)){
  const style=['propFontSize','propWeight','propOpacity','propColor'].includes(id)
  $(id).disabled=!!o.locked||id==='propFont'||(style&&!isIcon(o)&&!o.manualUnlock)
 }
 $('styleLockMessage').textContent=o.locked?'잠금 해제를 누르면 이 요소를 편집할 수 있습니다.':o.manualUnlock?'잠금 해제됨 · 수정한 값은 다시 잠가도 유지됩니다.':isIcon(o)?'아이콘 위치·크기·색상을 변경할 수 있습니다.':'Pretendard · 기본 스타일 유지'
};
const baseRender=render;
render=function(){applyBrandLocks(doc);baseRender();$('lockStatus').textContent='Pretendard · 아이콘 편집 가능';checkTextOverflow();};
// Uploaded brands supply originals, not freshly re-generated logos or textures.
function canvasRegion(img,x,y,w,h,outW,outH){const c=document.createElement('canvas');c.width=outW;c.height=outH;c.getContext('2d').drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,0,0,outW,outH);return c.toDataURL('image/png');}
function samplePalette(image){const canvas=document.createElement('canvas');canvas.width=canvas.height=640;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,640,640);const pixels=ctx.getImageData(0,0,640,640).data;
 const mode=(test,fallback,y0=0,y1=640)=>{const counts=new Map();let best=0,result=fallback;for(let y=y0;y<y1;y+=2)for(let x=10;x<630;x+=2){const i=(y*640+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];if(!test(r,g,b))continue;const key='#'+[r,g,b].map(v=>Math.min(255,Math.round(v/2)*2).toString(16).padStart(2,'0')).join(''),count=(counts.get(key)||0)+1;counts.set(key,count);if(count>best){best=count;result=key;}}return best>=8?result:fallback;};
 return {building:mode((r,g,b)=>Math.max(r,g,b)-Math.min(r,g,b)<5&&r>=190&&r<=225,B.PALETTE.building,90,365),text:mode((r,g,b)=>Math.max(r,g,b)-Math.min(r,g,b)<8&&r>=65&&r<=135,B.PALETTE.text,375,625),store:mode((r,g,b)=>r>190&&g>90&&g<180&&b>30&&b<130,B.PALETTE.store,100,365),pin:mode((r,g,b)=>r>170&&g>55&&g<150&&b<60,B.PALETTE.pin,10,75),parking:mode((r,g,b)=>r>150&&g<65&&b<90,B.PALETTE.parking,100,365),bus:mode((r,g,b)=>r<100&&g>70&&g<180&&b>180,B.PALETTE.bus,100,365)};
}
async function registerReference(file){const v=await readImage(file);if(!v)return;const img=await loadImage(v.src);const logoData=canvasRegion(img,.028,.025,.35,.082,700,164);const patch=canvasRegion(img,.97,.60,.025,.28,48,538);const tile=await loadImage(patch);const c=document.createElement('canvas');c.width=c.height=1280;const ctx=c.getContext('2d');ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,1280,1280);const backgroundData=c.toDataURL('image/png'),palette=samplePalette(img);commit(()=>{doc.brand={...doc.brand,logoData,backgroundData,palette,referenceName:file.name};});$('brandReferenceName').textContent=file.name+' · 로고·배경·색상 고정';toast('원본 로고·종이 질감·대표 색상을 추출해 고정했습니다.');}
$('brandReference').onchange=async e=>{try{await registerReference(e.target.files[0]);}catch(error){toast(error.message);}e.target.value='';};
$('brandReferenceMany').onchange=async e=>{const files=[...e.target.files];if(!files.length)return;const list=$('referenceGallery');list.replaceChildren();for(const file of files){try{const v=await readImage(file);const item=document.createElement('button');item.className='reference-thumb';const image=document.createElement('img');image.src=v.src;image.alt=file.name;const span=document.createElement('span');span.textContent=file.name;item.append(image,span);item.onclick=()=>registerReference(file).catch(err=>toast(err.message));list.append(item);}catch(err){toast(file.name+': '+err.message);}}toast('대표 약도를 클릭하면 해당 원본 로고·배경을 고정합니다.');};
// Existing uploads become explicit fixed assets rather than freely movable duplicates.
$('logoFile').onchange=async e=>{try{const v=await readImage(e.target.files[0]);if(!v)return;commit(()=>doc.brand={...doc.brand,logoData:v.src});toast('원본 로고를 고정했습니다.');}catch(err){toast(err.message);}e.target.value='';};
$('backgroundFile').onchange=async e=>{try{const v=await readImage(e.target.files[0]);if(!v)return;commit(()=>doc.brand={...doc.brand,backgroundData:v.src});toast('원본 배경을 고정했습니다.');}catch(err){toast(err.message);}e.target.value='';};
$('clearBg').onclick=()=>toast('브랜드 배경은 고정됩니다. 다른 원본 배경을 등록해 교체할 수 있습니다.');
document.querySelectorAll('[data-theme]').forEach(b=>{b.disabled=true;b.title='브랜드 배경은 고정됩니다.';});
function checkTextOverflow(){let problem=false;for(const g of $('board').querySelectorAll('[data-id]')){const o=doc.elements.find(x=>x.id===g.dataset.id);if(o?.type==='text'&&o.fixed){const b=g.getBoundingClientRect(),s=$('board').getBoundingClientRect();if(b.right>s.right-10||b.left<s.left){problem=true;break;}}}$('overflowNotice').hidden=!problem;}
function resetFixedLayout(){commit(()=>{const reference=defaultDoc();const fixed=reference.elements.filter(o=>ORIGINAL_COMMON.includes(o.name)||o.bind?.startsWith('bus:'));const icons=doc.elements.filter(o=>o.zone==='fixed'&&isIcon(o));doc.elements=doc.elements.filter(o=>o.zone!=='fixed'&&!ORIGINAL_COMMON.includes(o.name)&&!o.bind?.startsWith('bus:'));doc.elements.push(...fixed);syncContent(doc);});toast('공통 요소를 기준 위치로 복원했습니다.');}
$('resetFixed').onclick=resetFixedLayout;
$('footerLayout').value=doc.footerLayout||'subway-left';
$('footerLayout').onchange=()=>{const layout=$('footerLayout').value;commit(()=>{const fixed=defaultDoc().elements.filter(o=>ORIGINAL_COMMON.includes(o.name)||o.bind?.startsWith('bus:'));const icons=doc.elements.filter(o=>o.zone==='fixed'&&isIcon(o));doc.elements=doc.elements.filter(o=>o.zone!=='fixed'&&!ORIGINAL_COMMON.includes(o.name)&&!o.bind?.startsWith('bus:'));doc.elements.push(...fixed.filter(o=>!isIcon(o)),...icons);doc.footerLayout=layout;syncContent(doc);});};
async function connectSession(){const r=await fetch('/api/session');sessionToken=(await r.json()).token;}
async function postApi(endpoint,body){const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':sessionToken,...(adminKey?{Authorization:'Bearer '+adminKey}:{})},body:JSON.stringify(body)});const value=await r.json();if(!r.ok)throw Error(value.error||'요청을 완료하지 못했습니다.');return value;}
for(const b of document.querySelectorAll('[data-close-v2]'))b.onclick=()=>$(b.dataset.closeV2).close();
let lastPixels,recognized=[],ocrSize,analysisNo=0,ocrNotice=''
let transitScan={rails:[],exits:[]}
let stopScan=[]
function scanRoutes(){
 const surface=document.createElement('canvas'),ctx=surface.getContext('2d'),scale=Math.min(1,2100/Math.max(mapImage.width,mapImage.height))
 const w=surface.width=Math.max(1,Math.round(mapImage.width*scale)),h=surface.height=Math.max(1,Math.round(mapImage.height*scale))
 ctx.drawImage(mapImage,0,0,w,h)
 stopScan=busCandidates(ctx.getImageData(0,0,w,h).data,w,h)
 transitScan=Transit.analyze(ctx.getImageData(0,0,w,h).data,w,h)
 const edits=$('routeEdits');edits.replaceChildren()
 if(!transitScan.rails.length)edits.textContent='감지된 노선이 없습니다. 적용 후 도구에서 지하철과 출구를 추가할 수 있습니다.'
 transitScan.rails.forEach((rail,i)=>{
  const row=document.createElement('label'),sel=document.createElement('select')
  row.textContent='노선 '+(i+1)
  for(const k of ['',...Object.keys(B.LINES)])sel.add(new Option(k?k+(/^[0-9]$/.test(k)?'호선':'선'):'제외',k))
  sel.value=rail.line;sel.onchange=()=>{rail.line=sel.value;rail.text=sel.selectedOptions[0].textContent;buildPreview()}
  row.append(sel);edits.append(row)
 })
 transitScan.exits.forEach((ex,i)=>{
  ex.text=Transit.digits(ex.bits);delete ex.bits
  const row=document.createElement('label'),field=document.createElement('input')
  row.textContent='출구 '+(i+1);field.value=ex.text;field.maxLength=5;field.placeholder='제외'
  field.oninput=()=>{ex.text=field.value.replace(/[^0-9?-]/g,'');buildPreview()}
  row.append(field);edits.append(row)
 })
}
function buildPreview(){
 if(!lastPixels)return
 const raw=localMap(lastPixels,360,180,recognized,ocrSize.w,ocrSize.h,+$('detail').value,true)
 const plain=boxGuide(raw,mapMarkers,transitScan,$('simpleMap').checked?stopScan:[],Transit.distance)
 const rails=plain.features.filter(f=>f.kind==='rail'),exits=plain.features.filter(f=>f.kind==='exit')
 pendingDiagram=B.validateDiagram(plain)
 const built=B.diagramToElements(pendingDiagram,element,doc.name,{box:true})
 const original=doc,temp={...doc,elements:structuredClone(doc.elements.filter(keepCommon)).concat(built.elements)}
 try{doc=temp;applyBrandLocks(doc);$('mapPreview').innerHTML=svgString()}finally{doc=original}
 $('mapPreview').hidden=false;$('applyMap').hidden=!mapMarkers.target
 const count=plain.features.filter(f=>['building','park','water'].includes(f.kind)).length
 $('mapWarnings').textContent=(mapMarkers.target?'':'매장 위치를 클릭하세요. 중앙 핀은 예시입니다. ')+(exits.length?'':'출구 미감지 · 역이 멀면 주요 교차로까지 포함하세요. ')+(stopScan.length?'':'정류장 미감지 · 캡처 범위를 확인하세요. ')+'노선 '+rails.length+'개 · 출구 '+exits.length+'개 · 번호를 확인하세요. 잘못된 출구는 번호를 비우면 제외됩니다. 도형 '+count+'개 · 지명 '+plain.features.filter(f=>f.kind==='label').length+'개. '+(count?'':'밝은 일반 지도를 사용하거나 밝기 기준을 조절하세요. ')+ocrNotice
}
$('simpleMap').onchange=buildPreview;$('detail').oninput=buildPreview
$('captureFile').onchange=async e=>{
 const id=++analysisNo
 try{
 const v=await readImage(e.target.files[0]);if(!v)return
 mapImage=await loadImage(v.src);mapMarkers={target:null,parking:null};markerMode='target';pendingDiagram=null
 document.querySelectorAll('[data-marker]').forEach(b=>b.classList.toggle('active',b.dataset.marker==='target'))
 const plain=document.createElement('canvas'),ctx=plain.getContext('2d')
 plain.width=360;plain.height=180;ctx.drawImage(mapImage,0,0,360,180);lastPixels=ctx.getImageData(0,0,360,180).data
 const scale=Math.min(2,2200/Math.max(v.w,v.h))
 plain.width=Math.max(1,Math.round(v.w*scale));plain.height=Math.max(1,Math.round(v.h*scale))
 ocrSize={w:plain.width,h:plain.height};ctx.filter='contrast(150%) grayscale(100%)';ctx.drawImage(mapImage,0,0,plain.width,plain.height)
 recognized=[];ocrNotice='브라우저에서 분석 중…';$('detail').value=250
 $('words').replaceChildren();$('mapDialog').showModal();drawCapture();scanRoutes();buildPreview()
 ocrNotice='브라우저에서 지명을 인식하는 중…';readMapWords(plain,id)
 }catch(err){toast(err.message)}finally{e.target.value=''}
};
$('mapDialog').addEventListener('close',()=>{analysisNo++;lastPixels=null;mapImage=null})

function drawCapture(){if(!mapImage)return;const c=$('captureCanvas');c.width=mapImage.width;c.height=mapImage.height;const ctx=c.getContext('2d');ctx.drawImage(mapImage,0,0);for(const [key,color] of [['target',B.PALETTE.pin],['parking',B.PALETTE.parking]]){const p=mapMarkers[key];if(!p)continue;const x=p.x*c.width/1000,y=p.y*c.height/1000,r=Math.max(10,c.width/80);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();ctx.font=`bold ${Math.max(13,c.width/80)}px sans-serif`;ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(key==='target'?'매장':'P',x,y);}}
document.querySelectorAll('[data-marker]').forEach(b=>b.onclick=()=>{markerMode=b.dataset.marker;document.querySelectorAll('[data-marker]').forEach(x=>x.classList.toggle('active',x===b));});
$('captureCanvas').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();mapMarkers[markerMode]={x:Math.round((e.clientX-r.left)/r.width*1000),y:Math.round((e.clientY-r.top)/r.height*1000)};drawCapture();buildPreview();};
$('clearParking').onclick=()=>{mapMarkers.parking=null;drawCapture();buildPreview();};
$('applyMap').onclick=()=>{if(!pendingDiagram||!mapMarkers.target)return;try{const built=B.diagramToElements(pendingDiagram,element,doc.name,{box:true});commit(()=>{doc.elements=doc.elements.filter(keepCommon).concat(built.elements);doc.lastAnalysisWarnings=built.warnings;doc.reference=null;selection=null;});$('mapDialog').close();toast('약도 영역만 교체했습니다. 공통 디자인은 유지됩니다.');}catch(e){toast(e.message);}};
// Make the complete SVG portable: embed the exact bundled Pretendard font files.
let fontCssPromise;
async function embedFonts(){if(!fontCssPromise)fontCssPromise=Promise.all([['Light',300],['Regular',400],['Medium',500],['SemiBold',600],['Bold',700]].map(async([name,weight])=>{const response=await fetch(`fonts/Pretendard-${name}.ttf`);if(!response.ok)throw Error('Pretendard 글꼴을 불러오지 못했습니다. Start-Studio.cmd로 실행해주세요.');const buffer=await response.arrayBuffer();let binary='';const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));return `@font-face{font-family:Pretendard;font-weight:${weight};src:url(data:font/ttf;base64,${btoa(binary)}) format('truetype');}`;})).then(a=>a.join('')).catch(e=>{fontCssPromise=null;throw e;});return fontCssPromise;}
const sourceSvgString=svgString;
async function exportSvg(size=1280){if((!doc.brand?.logoData||!doc.brand?.backgroundData)&&!confirm('원본 로고나 배경이 없습니다. 미리보기의 기본 디자인으로 저장할까요?'))throw Error('내보내기를 취소했습니다.');await document.fonts.ready;const css=await embedFonts();return sourceSvgString(size).replace('</defs>',`<style>${css}</style></defs>`);}
$('downloadSvg').onclick=async()=>{try{const svg=await exportSvg();download(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),filename('svg'));toast('Pretendard를 포함한 SVG를 저장했습니다.');}catch(e){toast(e.message);}};
$('downloadPng').onclick=async()=>{const button=$('downloadPng');button.disabled=true;button.textContent='고정 글꼴로 이미지를 만드는 중…';let url;try{const n=Number($('exportSize').value),svg=await exportSvg(n);url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));const image=await loadImage(url),canvas=document.createElement('canvas');canvas.width=canvas.height=n;canvas.getContext('2d').drawImage(image,0,0,n,n);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw Error('이미지를 저장하지 못했습니다.');download(blob,filename('png'));toast('고정 스타일 PNG를 저장했습니다.');}catch(e){toast(e.message);}finally{if(url)URL.revokeObjectURL(url);button.disabled=false;button.textContent='PNG 이미지 저장';}};
applyBrandLocks(doc);refreshForms();render();persist();


