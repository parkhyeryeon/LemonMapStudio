
// Pages has no server-side database. Keep projects in this browser.
const localDB=new Promise((resolve,reject)=>{
 const req=indexedDB.open('lemon-map-studio-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
async function browserVault(b){
 const db=await localDB
 if(b.action==='list'){
  const rows=await new Promise((resolve,reject)=>{
   const req=db.transaction('projects').objectStore('projects').getAll()
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
  })
  if(!rows.length){
   const doc=await (await fetch('initial.json')).json()
   await browserVault({action:'save',doc,id:doc.id,rev:0})
   return browserVault(b)
  }
  return {items:rows.map(({history,...row})=>row)}
 }
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects'),q=store.get(b.id)
  let result
  tx.onabort=()=>reject(tx.error||Error('저장 실패'))
  tx.oncomplete=()=>resolve(result)
  q.onsuccess=()=>{
   const old=q.result,h=old?.history||[]
   if(b.action==='history'){result={items:h.map(e=>({name:e.doc.name,time:e.updated,version:e.rev}))};return}
   if(b.action==='read'){result=h.find(e=>e.rev===b.version);return}
   if(b.action!=='save'||(old?.rev||0)!==b.rev){reject(Error('다른 창에서 변경했습니다. JSON으로 저장 후 새로고침하세요.'));tx.abort();return}
   if(old)h.unshift({doc:old.doc,rev:old.rev,updated:old.updated})
   result={created:old?.created||Date.now(),updated:Date.now(),rev:b.rev+1}
   store.put({...result,id:b.id,doc:b.doc,deleted:false,history:h.slice(0,10)})
  }
 })
}
async function readMapWords(canvas,id){
 let worker
 try{
  if(!window.Tesseract)await new Promise((ok,no)=>{
   const script=document.createElement('script')
   script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
   script.onload=ok;script.onerror=no;document.head.append(script)
  })
  if(id!==analysisNo)return
  worker=await Tesseract.createWorker('kor+eng',1,{langPath:'https://tessdata.projectnaptha.com/4.0.0'})
  await worker.setParameters({tessedit_pageseg_mode:'11'})
  const {data}=await worker.recognize(canvas)
  if(id!==analysisNo)return
  recognized=data.lines.map(l=>({words:l.words.map(({text,bbox:b})=>({t:text,x:b.x0,y:b.y0,w:b.x1-b.x0,h:b.y1-b.y0}))}))
  for(const l of recognized)for(const w of l.words){
   const input=document.createElement('input');input.value=w.t;input.onchange=()=>{w.t=input.value;buildPreview()};$('words').append(input)
  }
  ocrNotice='인식된 지명과 정류장 위치를 확인하세요.'
 }catch(e){if(id===analysisNo)ocrNotice='글자 인식을 사용할 수 없습니다. 적용 후 글자 도구로 추가하세요.'}
 finally{if(worker)await worker.terminate();if(id===analysisNo)buildPreview()}
}
