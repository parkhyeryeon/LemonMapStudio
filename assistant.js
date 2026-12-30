'use strict'
const MapAssistant=(()=>{
 const modal=$('assistantDialog'),msg=$('assistantStatus'),ask=$('assistantAsk'),view=$('assistantView'),apply=$('assistantApply')
 let origin,candidate,selectedId,working=false
 const say=text=>msg.textContent=text
 const editable=o=>!keepCommon(o)&&!o.fixed&&!o.locked&&!o.hidden&&!o.bind?.startsWith('bus:')&&o.type!=='image'
 function assert(v,t='안전하게 적용할 수 없는 변경입니다. 요청을 나눠 주세요.'){if(!v)throw Error(t)}
 function change(d,ops,ids,only){
  const next=structuredClone(d)
  assert(ops.length<=100)
  const bounds=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=42&&x<=1240&&y>=120&&y<=765
  for(const op of ops){
   const {id,action,x,y,text,points}=op
   let o=next.elements.find(e=>e.id===id)
   assert(Number.isFinite(x)&&Number.isFinite(y)&&typeof text==='string'&&text.length<=160)
   if(action==='addLabel'||action==='addBuilding'){
    assert(!only&&!id)
    if(action==='addLabel'){
     assert(bounds(x,y)&&text.trim());next.elements.push(element('text',text,x,y,170,25,{text,zone:'map',align:'middle',brandRole:'mapLabel',...B.TYPE.mapLabel}));continue
    }
    o=element('polygon','건물',0,0,1,1,{zone:'map',color:B.PALETTE.building,brandRole:'building'});next.elements.push(o)
   }else assert(o&&ids.has(id)&&editable(o),'선택 범위 밖의 변경을 차단했습니다. 요청을 다시 작성하세요.')
   switch(action){
    case 'move':o.x+=x;o.y+=y;o.customPosition=true;break
    case 'resize':
     assert(x>0&&y>0&&x<=1200&&y<=650&&o.w>0&&o.h>0&&o.type!=='text')
     if(o.points)o.points=o.points.map(([a,b])=>[a*x/o.w,b*y/o.h])
     o.w=x;o.h=y;break
    case 'rotate':assert(Math.abs(x)<=360);o.rotation=x;break
    case 'text':assert(['text','exit','badge','station'].includes(o.type)&&text.trim());o.text=text;delete o.bind;break
    case 'remove':next.elements=next.elements.filter(e=>e!==o);continue
    case 'reshape':case 'addBuilding':{
     assert(['polygon','pathline'].includes(o.type)&&Array.isArray(points)&&points.length<81&&points.length>=(o.type==='polygon'?3:2)&&points.every(p=>bounds(p.x,p.y)))
     const xx=points.map(p=>p.x),yy=points.map(p=>p.y)
     o.x=Math.min(...xx);o.y=Math.min(...yy);o.w=Math.max(1,Math.max(...xx)-o.x);o.h=Math.max(1,Math.max(...yy)-o.y)
     o.points=points.map(p=>[p.x-o.x,p.y-o.y]);break
    }
    default:throw Error('지원하지 않는 수정 형식입니다.')
   }
   if(o.points)assert(o.points.every(([a,b])=>bounds(a+o.x,b+o.y)),'도형이 지도 밖으로 나갑니다.')
   else assert(bounds(o.x,o.y)&&(o.type==='text'||bounds(o.x+o.w,o.y+o.h)),'요소가 지도 밖으로 나갑니다.')
  }
  return next
 }
 function movement(text,id){
  const m=text.trim().match(/^(왼쪽|오른쪽|위|아래)(?:으로|로)?\s*(\d{1,3})\s*(?:px|픽셀)?(?:\s*(?:이동|옮겨줘|옮기기))?[.!]?$/i)
  if(!m)return null
  const n=Number(m[2]),v={'왼쪽':[-n,0],'오른쪽':[n,0],'위':[0,-n],'아래':[0,n]}[m[1]]
  return {id,action:'move',x:v[0],y:v[1],text:'',points:[]}
 }
 function clear(){candidate=null;apply.disabled=true;view.replaceChildren()}
 function show(p,t){
  const old=doc
  try{doc=p;applyBrandLocks(p);Exchange.validate(p);view.innerHTML=svgString()}finally{doc=old}
  candidate=p;apply.disabled=false;say(t)
 }
function local(s,id){
 const o=origin.elements.find(e=>e.id===id)
 assert(o&&editable(o),'지도에서 잠금 해제된 요소를 선택하세요.')
 s=s.trim().replace(/(해줘|해주세요|해 줘)[.!]?$/,'').trim()
 const mv=movement(s.replace(/조금만?|살짝/g,'10').replace(/옮겨$/,'이동'),id)
 if(mv&&Math.abs(mv.x+mv.y)>0)return mv
 let m=s.match(/^(-?\d{1,3})\s*도\s*회전$/)
 if(m)return {id,action:'rotate',x:((o.rotation||0)+Number(m[1]))%360,y:0,text:''}
 m=s.match(/^(\d{1,3})\s*%\s*(확대|축소)$/)
 if(m){
  assert(o.type!=='text','글자 크기는 고정되어 있습니다.')
  const k=1+(m[2]==='확대'?1:-1)*Number(m[1])/100
  assert(k>0&&k<=4,'비율을 확인하세요.')
  return {id,action:'resize',x:o.w*k,y:o.h*k,text:''}
 }
 m=s.match(/^(?:글자|문구|이름)\s*변경\s+(.+)$/)
 if(m){assert(!o.bind&&o.type==='text','직접 편집할 수 있는 지도 글자를 선택하세요.');return {id,action:'text',x:0,y:0,text:m[1]}}
 throw Error('예시와 같은 형식으로 입력하세요. 조금 또는 살짝은 10px입니다.')
}
$('assistantOpen').onclick=()=>{
 clear();origin=structuredClone(doc);selectedId=selection;ask.value=''
 const o=selected(),ok=o&&editable(o)
 $('assistantInfo').textContent=ok?'선택한 요소 · '+o.name:'창을 닫고 지도에서 잠금 해제된 요소 하나를 선택하세요.'
 $('assistantLocal').disabled=ask.disabled=!ok
 say('');modal.showModal()
}
$('assistantClose').onclick=()=>modal.close()
modal.addEventListener('close',()=>{clear();origin=null})
ask.oninput=()=>{clear();say('')}
ask.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')$('assistantLocal').click()}
$('assistantLocal').onclick=()=>{
 clear()
 try{
 const op=local(ask.value,selectedId)
 show(change(origin,[op],new Set([selectedId]),true),'미리보기 · '+ask.value)
 }catch(e){say(e.message)}
}

 apply.onclick=()=>{
  if(!candidate||working)return
  if(doc.id!==origin.id||JSON.stringify(doc)!==JSON.stringify(origin)){clear();say('원본이 바뀌었습니다. 닫고 다시 시도하세요.');return}
  const next=candidate
  commit(()=>{doc.elements=next.elements;doc.reference=next.reference;doc.lastAnalysisWarnings=next.lastAnalysisWarnings;selection=null})
  modal.close();if($('mapDialog').open)$('mapDialog').close();toast('약도에 적용했습니다. 실행 취소로 되돌릴 수 있습니다.')
 }
 return {local,change,editable}
})()
