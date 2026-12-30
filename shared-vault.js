'use strict';
(()=>{
const panel=$('vault'),grid=$('cards'),note=$('vaultNote'),state=$('saveState'),api=body=>postApi('/api/vault',body)
let admin=false,all=new Map(),pending=new Map(),saving=null,timer,tab='live',ready=false,busy=false
const fresh=()=>'el-'+crypto.randomUUID()
const date=n=>new Date(n).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'})
const msg=s=>{note.textContent=s}
function error(e){state.textContent='저장 상태 확인 필요';msg(e.message);toast(e.message)}
function button(parent,label,run){
 const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await run()}catch(e){error(e)}finally{busy=false;b.disabled=false}};parent.append(b);return b
}
function flush(){
 clearTimeout(timer)
 if(saving)return saving
 saving=(async()=>{
 while(pending.size){
  const [id,ticket]=pending.entries().next().value
  const row=all.get(id),v=await api({action:'save',id,rev:row.rev,deleted:row.deleted,doc:row.doc})
  Object.assign(row,v)
  if(pending.get(id)===ticket)pending.delete(id)
 }
 state.textContent='공유 저장됨'
 })().finally(()=>saving=null)
 return saving
}
function mark(row){
 all.set(row.doc.id,row);pending.set(row.doc.id,Symbol());state.textContent='저장 중…'
 clearTimeout(timer);timer=setTimeout(()=>flush().catch(error),900)
}
persist=function(){
 if(!ready)return
 applyBrandLocks(doc)
 const row=all.get(doc.id)||{rev:0,deleted:false}
 row.doc=doc;mark(row)
}
function activate(p){
 if(p)for(const [id,r] of all)if(!r.rev&&!pending.has(id)&&r.doc!==p)all.delete(id);
 projects=[...all.values()].filter(r=>!r.deleted).map(r=>r.doc)
 if(!projects.length){projects=[defaultDoc()];all.set(projects[0].id,{doc:projects[0],rev:0,deleted:false})}
 doc=projects.includes(p)?p:projects[0];activeId=doc.id
 selection=null;drag=null;polyDraft=[];undoStack=[];redoStack=[];updateHistory();setTool('select')
 refreshForms();render()
}
function open(p){activate(p);panel.close()}
function add(p){p.id=fresh();applyBrandLocks(p);mark({doc:p,rev:0,deleted:false});return p}
function create(copy){
 const name=prompt(copy?'복제할 지점명':'새 지점명',copy?doc.name+' 사본':'')
 if(!name?.trim())return
 const p=copy?structuredClone(doc):defaultDoc()
 if(!copy){p.brand=structuredClone(doc.brand||{});p.address='';p.buses=[];p.parking=p.subway=p.station=p.lines='';p.elements=p.elements.filter(o=>o.zone==='fixed'||ORIGINAL_COMMON.includes(o.name)||o.bind?.startsWith('bus:'))}
 p.name=name.trim();syncContent(p);open(add(p))
}
$('branchSelect').onchange=()=>activate(all.get($('branchSelect').value).doc)
$('newBranch').onclick=()=>create(false)
$('branchMore').onclick=$('openVault').onclick=()=>show('live')
$('branchMore').title='보관함 · 복제 및 휴지통'
function thumb(p){
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 1280 1280')
 const prev=doc
 try{doc=p;svg.innerHTML=sceneMarkup(true).replace(/<defs>[\s\S]*?<\/defs>/,'').replace(/<rect[^>]*paperNoise[^>]*\/>/g,'')}finally{doc=prev}
 return svg
}
function tile(row){
 const p=row.doc,c=document.createElement('article'),name=document.createElement('strong'),time=document.createElement('small'),actions=document.createElement('div')
 name.textContent=p.name||'이름 없는 지점';time.textContent=row.updated?'등록 '+date(row.created)+' · 수정 '+date(row.updated):'기본 예시'
 c.append(thumb(p),name,time,actions);grid.append(c)
 if(row.deleted)button(actions,'복구',async()=>{row.deleted=false;mark(row);await flush();activate(doc);show('live')})
 else{
 button(actions,'열기',()=>open(p)).className='hot'
 button(actions,'복제',()=>{activate(p);create(true)})
 button(actions,'이전 버전',async()=>{
 await flush();const v=await api({action:'history',id:p.id});grid.replaceChildren();msg(p.name+' · 이전 버전을 선택하면 새 사본으로 복원됩니다.')
 if(!v.items.length)msg('저장된 이전 버전이 없습니다.')
 for(const i of v.items)button(grid,date(i.time)+' · '+i.name+' 복원',async()=>{const r=await api({action:'read',id:p.id,version:i.version});r.doc.name+=' 복원본';syncContent(r.doc);open(add(r.doc));await flush()})
 })
 if(admin)button(actions,'휴지통',async()=>{if(!confirm('‘'+p.name+'’ 약도를 휴지통으로 옮길까요?'))return;await flush();row.deleted=true;mark(row);await flush();activate(doc);show('live')})
 }
}
function show(mode){
 tab=mode;grid.replaceChildren();if(!panel.open)panel.showModal()
 const q=$('findMap').value.toLowerCase().trim()
 const rows=[...all.values()].filter(r=>!!r.deleted===(tab==='trash')&&r.doc.name.toLowerCase().includes(q)).sort((a,b)=>(b.updated||0)-(a.updated||0))
 msg((tab==='trash'?'휴지통':'공유 약도')+' · '+rows.length+'개')
 for(const row of rows)tile(row)
}
function validate(p){
 if(!p||typeof p.lines!=='string'||typeof p.name!=='string'||!Array.isArray(p.elements)||!Array.isArray(p.buses)||p.elements.length>3000)throw Error('편집 가능한 약도 JSON을 선택하세요.')
 for(const o of p.elements){
 if(!Object.hasOwn(kinds,o.type)||!['x','y','w','h'].every(k=>Number.isFinite(o[k]))||['polygon','pathline'].includes(o.type)&&(!Array.isArray(o.points)||o.points.some(q=>!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite))))throw Error('지원하지 않는 지도 요소입니다.')
 for(const [k,v] of Object.entries(o))if(!['text','name'].includes(k)&&typeof v==='string'&&/[<>"']/.test(v))throw Error('올바르지 않은 요소 속성입니다.')
 if(o.type==='image'&&!/^data:image\//.test(o.src))throw Error('외부 그림은 불러올 수 없습니다.')
 }
}
async function bring(data){
 const list=data.projects||[data.document||data.doc]
 if(!Array.isArray(list)||!list.length)throw Error('작업물이 없습니다.')
 list.forEach(validate)
 if(!confirm('약도 '+list.length+'개를 각각 새 사본으로 가져올까요? 기존 작업은 유지됩니다.'))return
 await flush();
 const copies=list.map(p=>add(structuredClone(p)))
 await flush();activate(copies[0]);$('findMap').value='';show('live');msg(copies.length+'개 가져오기 완료 · 공유 보관함에 저장했습니다.')
}
$('findMap').oninput=()=>show(tab)
button($('tools'),'공유 약도 새로고침',async()=>{await flush();location.reload()})
button($('tools'),'관리자',async()=>{
 const password=$('adminKey');password.hidden=!password.hidden
 if(!password.hidden){password.focus();msg('관리자 키 입력 후 Enter를 누르세요.')}
})
$('adminKey').onkeydown=async e=>{
 if(e.key!=='Enter')return
 try{adminKey=e.target.value;e.target.value='';const response=await api({action:'list'})
 if(!response.admin){adminKey='';msg('관리자 키를 확인하세요.');return}
 await flush();admin=true;e.target.hidden=true;for(const r of response.items)if(r.deleted)all.set(r.doc.id,r)
 if(!$('trashAdmin')){button($('tools'),'휴지통',()=>show('trash')).id='trashAdmin';button($('tools'),'관리자 종료',async()=>{await flush();location.reload()})}
 show('live')
 }catch(err){error(err)}
}
button($('tools'),'JSON 가져오기',()=>$('loadJson').click())
button($('tools'),'＋ 새 지점',()=>create(false)).className='hot'
$('loadJson').onchange=async e=>{try{const f=e.target.files[0];if(f)await bring(JSON.parse(await f.text()))}catch(e){error(e)}finally{e.target.value=''}}
$('closeVault').onclick=()=>panel.close()
state.onclick=()=>flush().catch(error)
window.addEventListener('beforeunload',e=>{if(pending.size||saving){e.preventDefault();e.returnValue=true}})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending.size)flush().catch(error)})
async function init(){
 panel.showModal();panel.oncancel=e=>{if(!ready)e.preventDefault()};$('closeVault').disabled=true;$('tools').inert=true;msg('저장된 약도를 불러오는 중입니다.')
 await connectSession()
 const {items}=await api({action:'list'})
 for(const r of items){validate(r.doc);all.set(r.doc.id,r)}
 activate(items.filter(i=>!i.deleted).sort((a,b)=>b.updated-a.updated)[0]?.doc)
 ready=true;$('closeVault').disabled=false;$('tools').inert=false;state.textContent='공유 보관함 연결됨';show('live')
 if(!items.length)msg('새 지점을 만들거나 JSON을 가져오세요.')
}
setupExchange({flush,add,open,ready:()=>ready,validate,shared:true})
init().catch(e=>{error(e);msg('보관함 연결 실패 · '+e.message+' · 연결을 확인하고 새로고침하세요.');$('closeVault').disabled=true;panel.oncancel=e=>e.preventDefault();$('tools').inert=true})
})()
