'use strict'
const Exchange=(()=>{
 const tags=new Set(['text','polygon','rect','image','pathline','rail','entrance','exit','arrow','pin','badge','parking','station','bus','crosswalk'])
 function ensure(ok,msg='지원하지 않는 약도 데이터입니다.'){if(!ok)throw Error(msg)}
 const inline=s=>typeof s==='string'&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s)
 function inspect(v,depth=0){
  ensure(depth<12)
  if(v&&typeof v==='object')for(const [k,a] of Object.entries(v)){
   ensure(!['__proto__','constructor','prototype'].includes(k))
   if(typeof a==='string'&&!['name','text','address','subway','parking','numbers','stop','station','referenceName'].includes(k))ensure(!/[<>"'&]/.test(a))
   inspect(a,depth+1)
  }
 }
 function validate(d){
  inspect(d)
  ensure(d&&['name','address','station','subway','lines','parking'].every(k=>typeof d[k]==='string')&&d.name.trim(),'지점명과 지점 정보를 확인하세요.')
  ensure(Array.isArray(d.buses)&&d.buses.length<=50&&d.buses.every(b=>typeof b?.stop==='string'&&typeof b?.numbers==='string'))
  for(const v of [d.reference,d.background,d.brand?.logoData,d.brand?.backgroundData])if(v)ensure(inline(v),'PNG, JPG, WebP 내장 이미지만 지원합니다.')
  ensure(Array.isArray(d.elements)&&d.elements.length>0&&d.elements.length<=700)
  const ids=new Set()
  for(const o of d.elements){
   ensure(o&&tags.has(o.type)&&typeof o.id==='string'&&/^[\w-]{1,130}$/.test(o.id)&&!ids.has(o.id),'요소의 형식 또는 고유 ID를 확인하세요.');ids.add(o.id)
   for(const k of ['x','y','w','h','rotation','radius','opacity','fontSize','strokeWidth','weight'])if(k in o||['x','y','w','h'].includes(k))ensure((typeof o[k]==='number'||k==='weight'&&/^[1-9]00$/.test(o[k]))&&Number.isFinite(+o[k])&&Math.abs(o[k])<=50000,'좌표나 크기가 잘못되었습니다.')
   if(o.bind!=null)ensure(typeof o.bind==='string')
   if(o.align)ensure(['start','middle','end'].includes(o.align))
   if(o.type==='image')ensure(inline(o.src))
   if(o.type==='text')ensure(typeof o.text==='string')
   if(['polygon','pathline'].includes(o.type))ensure(Array.isArray(o.points)&&o.points.length>=(o.type==='polygon'?3:2)&&o.points.length<=500&&o.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<50000)))
  }
  return d
 }
 function fixed(o){return o.zone==='fixed'||o.role==='brandLogo'||ORIGINAL_COMMON.includes(o.name)||o.bind?.startsWith('bus:')||(!o.zone&&o.y>=760&&!o.mapGenerated)}
 function decode(json){
  ensure(json?.format==='lemon-map-studio'&&[1,2].includes(json.version),'약도 스튜디오 JSON 파일을 선택하세요.')
  const d=validate(structuredClone(json.document))
  ensure(d.elements.some(o=>!fixed(o)),'지도에 표시할 도형이 없습니다.')
  return d
 }
 function prepare(base,input,mode){
  const p=structuredClone(mode==='map'?base:input)
  if(mode==='map'){
   const map=structuredClone(input.elements.filter(o=>!fixed(o)))
   for(const o of map){o.zone='map';if(o.bind==='shopTitle')o.text=base.name;if(o.bind==='station')o.text=base.station}
   p.elements=p.elements.filter(fixed).concat(map)
  }else{
   ensure(['title','address'].every(k=>p.elements.some(o=>o.bind===k)),'지점 정보가 없는 파일은 약도만 교체할 수 있습니다.')
   if(!p.brand?.logoData&&base.brand?.logoData)p.brand=structuredClone(base.brand)
  }
  if(mode==='new'&&p.name===base.name)p.name+=' 사본'
  if(mode==='new'&&p.name!==input.name)syncContent(p)
  if(mode!=='new')p.id=base.id
  applyBrandLocks(p);return validate(p)
 }
 function encode(d){
  const out=structuredClone(d);delete out.reference
  return {format:'lemon-map-studio',version:2,canvas:[1280,1280],document:out}
 }
 return {prepare,encode,decode,validate}
})()
function fixRoutes(d){
 const lines=d.lines.split(/[,，/·]/).map(x=>x.trim().replace(/호선$/,'')).filter(Boolean)
 const hidden=d.footerLayout==='bus-only',left=!d.footerLayout||d.footerLayout==='subway-left',base=left?73:675
 const station=(d.station||'').trim(),guide=(d.subway||'').trim()
 const prefix=lines.length?(/^\d+$/.test(lines[0])?'호선':'선'):''
 let body=guide
 if(!body.startsWith('호선')&&!body.startsWith('선 ')&&!/^\d+호선/.test(body)){
  body=[prefix,station&&!body.includes(station)?station:'',body].filter(Boolean).join(' ')
 }
 for(const o of d.elements){
  if(['line1','line2'].includes(o.bind)){
   let n=o.bind==='line2'?1:0
   o.hidden=hidden||!lines[n];o.text=lines[n]||''
   if(!o.customColor)o.color=B.lineColor(o.text)
   if(!o.customPosition){o.x=base+44*n;o.y=1006}
  }
  if(o.bind==='subway'){
   o.hidden=hidden;o.text=body
   if(!o.customPosition&&!o.manualUnlock){o.x=base+Math.min(2,lines.length)*42;o.y=1008}
  }
  if(o.name==='지하철 제목')o.hidden=hidden
  if(o.name==='주차 안내 아이콘'&&!o.customPosition){o.x=hidden?869:base+64;o.y=hidden?951:1100}
 }
}
function setupExchange({flush,add,open,ready,validate,shared}){
 const modal=$('exchangeDialog'),status=$('exchangeStatus'),input=$('exchangeFile')
 let incoming,prepared,baseId,mode
 function message(t){status.textContent=t}
 function preview(){
  prepared=null;$('exchangeApply').disabled=true;$('exchangePreview').replaceChildren()
  const base=doc
  try{
   mode=$('exchangeMode').value
   const p=Exchange.prepare(base,incoming,mode)
   doc=p;$('exchangePreview').innerHTML=svgString()
   prepared=p
   message((mode==='new'?'새 지점으로 저장 · ':mode==='map'?'현재 지점의 지도만 교체 · ':'현재 지점 전체 교체 · ')+p.name+(shared?' · 모든 이용자에게 공개됩니다.':''))
   $('exchangeApply').disabled=false
  }catch(e){message(e.message)}finally{doc=base}
 }
 async function read(f){
  if(!f||!ready())return
  try{
   if(f.size>25*1024*1024)throw Error('25MB 이하 JSON 파일을 사용하세요.')
   const parsed=Exchange.decode(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))
   incoming=parsed;baseId=doc.id
   $('exchangeMode').value='new';preview();modal.showModal()
  }catch(e){alert('가져오기 실패 · '+e.message)}
 }
 input.onchange=async()=>{await read(input.files[0]);input.value=''}
 $('exchangeChoose').onclick=()=>input.click()
 $('exchangeCancel').onclick=()=>modal.close()
 $('exchangeMode').onchange=preview
 $('exchangeExample').onclick=async()=>{
  try{const r=await fetch('/Gwangjin.json');if(!r.ok)throw Error();await read(await r.blob())}catch{message('예제 파일을 열지 못했습니다.')}
 }
 $('exchangeApply').onclick=async()=>{
  if(!prepared||doc.id!==baseId)return
  if(mode!=='new'&&!confirm('현재 약도에 적용할까요? 교체 전 상태는 이전 버전에 남습니다.'))return
  const p=prepared;$('exchangeApply').disabled=true;$('exchangeMode').disabled=true
  try{
   await flush()
   if(mode==='new'){open(add(p))}
   else {
    if(!shared)await postApi('/api/vault',{action:'backup',data:Exchange.encode(doc)})
    history();projects[projects.indexOf(doc)]=p;doc=p;selection=null
    refreshForms();render();persist()
   }
   modal.close();await flush();toast('약도를 저장했습니다.')
  }catch(e){message(e.message);toast(e.message)}
  finally{$('exchangeMode').disabled=false;$('exchangeApply').disabled=false}
 }
 $('exchangeSave').onclick=()=>download(new Blob([JSON.stringify(Exchange.encode(doc),null,2)],{type:'application/json'}),filename('chatgpt.json'))
}
