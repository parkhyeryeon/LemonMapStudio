/* Fixed, role-based style contract. Geometry from AI can never set typography. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BrandEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const PALETTE=Object.freeze({text:'#626262',road:'#929292',avenue:'#fbf3bc',building:'#d8d8d8',buildingInner:'#bfbfbf',store:'#e98240',pin:'#df690b',parking:'#e31b23',park:'#dceac3',water:'#b9d1ec',bus:'#3880ef',crosswalk:'#d8d8d8',white:'#ffffff'});
 const TYPE=Object.freeze({title:Object.freeze({fontSize:52,weight:700}),address:Object.freeze({fontSize:28,weight:700}),section:Object.freeze({fontSize:29,weight:400}),heading:Object.freeze({fontSize:26,weight:500}),body:Object.freeze({fontSize:25,weight:400}),busNumbers:Object.freeze({fontSize:30,weight:700}),mapLabel:Object.freeze({fontSize:18,weight:400}),buildingName:Object.freeze({fontSize:20,weight:600}),road:Object.freeze({fontSize:16,weight:300}),store:Object.freeze({fontSize:23,weight:700}),parking:Object.freeze({fontSize:17,weight:500}),station:Object.freeze({fontSize:21,weight:500})});
 const LINES=Object.freeze({'1':'#0052a4','2':'#00a84d','3':'#ef7c1c','4':'#00a5de','5':'#8617d5','6':'#9b4f19','7':'#747f00','8':'#e54391','9':'#bdb092','신분당':'#9a273b','경의중앙':'#83a46c','수인분당':'#f5a200','공항':'#0090d2','경춘':'#0c8e72','경강':'#003da5','GTX-A':'#9a6292'});
 const MAP=Object.freeze({x:62,y:150,w:1156,h:578});
 const n=(v,a,b)=>{if(typeof v!=='number'||!Number.isFinite(v))throw Error('좌표에 숫자가 아닌 값이 있습니다.');return Math.max(a,Math.min(b,v));};
 function point(p){if(!p||typeof p!=='object')throw Error('위치 정보가 올바르지 않습니다.');return {x:n(p.x,0,1000),y:n(p.y,0,1000)};}
 function lineColor(id){return LINES[String(id||'').replace(/호선$/,'').trim()]||'#777777';}
 function validateDiagram(raw){
  if(!raw||!Array.isArray(raw.features)||raw.features.length>160)throw Error('인식 결과의 지도 요소가 올바르지 않습니다.');
  const allowed=['building','buildingInner','road','park','water','avenue','label','rail','crosswalk','bus','exit'];
  const features=raw.features.map(f=>{if(!allowed.includes(f.kind))throw Error('지원하지 않는 지도 요소입니다.');const pts=(f.points||[]).map(point);if(pts.length>80)throw Error('도형 꼭짓점이 너무 많습니다.');if(['building','buildingInner','park','water','avenue'].includes(f.kind)&&pts.length<3)throw Error('건물 도형의 꼭짓점이 부족합니다.');if(['road','rail'].includes(f.kind)&&pts.length<2)throw Error('선의 좌표가 부족합니다.');return {kind:f.kind,text:String(f.text||'').slice(0,120),x:n(f.x??0,0,1000),y:n(f.y??0,0,1000),width:n(f.width??20,1,120),points:pts,line:String(f.line||'').slice(0,12)};});
  return {features,target:raw.target?point(raw.target):null,parking:raw.parking?point(raw.parking):null,warnings:(Array.isArray(raw.warnings)?raw.warnings:[]).map(s=>String(s).slice(0,240)).slice(0,12)};
 }
 function toCanvas(p){return {x:MAP.x+p.x*MAP.w/1000,y:MAP.y+p.y*MAP.h/1000};}
 function polygonFeature(f,make){const pts=f.points.map(toCanvas),x=Math.min(...pts.map(p=>p.x)),y=Math.min(...pts.map(p=>p.y)),w=Math.max(1,Math.max(...pts.map(p=>p.x))-x),h=Math.max(1,Math.max(...pts.map(p=>p.y))-y);return make('polygon',f.text||'지도 도형',x,y,w,h,{points:pts.map(p=>[p.x-x,p.y-y]),color:PALETTE[f.kind],brandRole:f.kind});}
 function diagramToElements(input,make,branchName,markers={}){
  const data=validateDiagram(input),result=[],labels=[];
  for(const f of data.features){const p=toCanvas(f);let o;
   if(['building','buildingInner','park','water','avenue'].includes(f.kind))o=polygonFeature(f,make);
   if(f.kind==='road'||f.kind==='rail'){o=make('pathline',f.text||(f.kind==='rail'?'지하철':'도로'),0,0,1280,1280,{points:f.points.map(p=>{const q=toCanvas(p);return[q.x,q.y];}),strokeWidth:f.kind==='rail'?30:Math.max(12,Math.min(48,f.width*MAP.w/1000)),color:f.kind==='rail'?lineColor(f.line):PALETTE.white,brandRole:f.kind,line:f.line});}
   if(f.kind==='label')o=make('text',f.text,p.x,p.y,180,30,{text:f.text,font:'sans',align:'middle',brandRole:'mapLabel',color:PALETTE.text,...TYPE.mapLabel});
   if(['bus','exit','crosswalk'].includes(f.kind))o=make(f.kind,f.text||f.kind,p.x,p.y,f.kind==='crosswalk'?52:f.kind==='exit'?24:22,f.kind==='crosswalk'?20:24,{text:f.text,color:f.kind==='exit'?'#f6df95':PALETTE[f.kind],brandRole:f.kind});
   if(o&&f.kind==='exit'){o.x-=12;o.y-=12;o.name='출구 '+f.text}
   if(o&&f.kind==='rail'){
    let a=f.points[0],b=f.points[1],len=0
    for(let j=1;j<f.points.length;j++){let u=f.points[j-1],v=f.points[j],l=Math.hypot(2*(v.x-u.x),v.y-u.y);if(l>len){len=l;a=u;b=v}}
    const q=toCanvas({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),angle=Math.atan2(b.y-a.y,2*(b.x-a.x))
    labels.push(make('text','노선명',q.x+10*Math.sin(angle),q.y-10*Math.cos(angle),90,25,{text:f.text,rotation:angle*180/Math.PI,align:'middle',brandRole:'station',color:PALETTE.white,...TYPE.station,mapGenerated:true,zone:'map'}))
   }
   if(o){if(markers.box&&Object.hasOwn(({building:'#DEDEDE',park:'#CFE4B8',water:'#B3D4FC'}),f.kind)){o.boxStyle=true;o.color=({building:'#DEDEDE',park:'#CFE4B8',water:'#B3D4FC'})[f.kind]}o.mapGenerated=true;o.zone='map';if(f.kind==='label')labels.push(o);else result.push(o);}
  }
  // Draw labels last, so a later building never covers an already drawn label.
  result.push(...labels);
  const target=markers.target||data.target,parking=markers.parking||data.parking;
  if(!target)throw Error('매장 위치를 지도 위에서 지정해주세요.');const p=toCanvas(point(target)),w=150,h=110,x=Math.max(MAP.x,Math.min(MAP.x+MAP.w-w,p.x-w/2)),y=Math.max(MAP.y+60,Math.min(MAP.y+MAP.h-h,p.y-h/2));
  const add=(type,name,xx,yy,ww,hh,more)=>{const o=make(type,name,xx,yy,ww,hh,{...more,mapGenerated:true,zone:'map'});result.push(o);return o;};
  add('rect','매장 박스',x,y,w,h,{color:PALETTE.store,brandRole:'storeBlock',role:'shop'});
  const chunks=String(branchName||'새 지점').split(' '),title=chunks.length>1?chunks.slice(0,-1).join(' ')+'\n'+chunks.at(-1):branchName;
  add('text','매장명',x+w/2,y+31,w,60,{text:title,bind:'shopTitle',font:'sans',align:'middle',brandRole:'store',color:PALETTE.white,...TYPE.store});
  add('pin','매장 핀',x+w/2-24,y-57,48,73,{color:PALETTE.pin,brandRole:'pin'});add('entrance','매장 입구',x+w/2-12,y+h-27,24,29,{color:PALETTE.white,brandRole:'entrance'});
  if(parking){const q=toCanvas(point(parking));add('parking','주차장',q.x-15,q.y-15,30,30,{color:PALETTE.parking,brandRole:'parkingIcon'});add('arrow','주차장 화살표',q.x-24,q.y-71,42,56,{color:PALETTE.parking,brandRole:'parkingIcon'});}
  return {elements:result,warnings:data.warnings};
 }
 function styleFor(o){if(o.boxStyle&&Object.hasOwn(({building:'#DEDEDE',park:'#CFE4B8',water:'#B3D4FC'}),o.brandRole))return {color:({building:'#DEDEDE',park:'#CFE4B8',water:'#B3D4FC'})[o.brandRole]};if(o.type==='text'){const r=o.brandRole||'mapLabel',t=TYPE[r]||TYPE.mapLabel;return {...t,font:'sans',color:r==='store'||r==='station'?PALETTE.white:r==='road'?PALETTE.road:r==='parking'?PALETTE.parking:PALETTE.text};}
  if(['building','buildingInner','storeBlock','park','water','avenue','pin','bus','crosswalk','parkingIcon','entrance'].includes(o.brandRole)){const k={storeBlock:'store',parkingIcon:'parking',entrance:'white'}[o.brandRole]||o.brandRole;return{color:PALETTE[k]};}return{};}
 return Object.freeze({PALETTE,TYPE,LINES,MAP,lineColor,validateDiagram,toCanvas,diagramToElements,styleFor});
});
