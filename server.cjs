'use strict'
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite')
const root=__dirname
function check(ok,msg='약도 데이터 오류',status=400){if(!ok)throw Object.assign(Error(msg),{status})}
function valid(d){
 check(d&&/^el-[a-z0-9-]{2,90}$/i.test(d.id)&&typeof d.name==='string'&&d.name.trim()&&d.name.length<=120&&typeof d.lines==='string'&&Array.isArray(d.buses)&&d.buses.length<=50&&Array.isArray(d.elements)&&d.elements.length>0&&d.elements.length<=700)
 function inspect(o){
 for(const [k,v] of Object.entries(o)){
 check(!['__proto__','constructor','prototype'].includes(k))
 if(typeof v==='string'){
 if(v.startsWith('data:'))check(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v))
 else check(v.length<3000&&!/[<>]/.test(v))
 }else if(v&&typeof v==='object')inspect(v)
 }}
 inspect(d)
 for(const k of ['reference','background'])if(d[k])check(typeof d[k]==='string'&&d[k].startsWith('data:image/'))
 if(d.brand){check(typeof d.brand==='object');for(const k of ['logoData','backgroundData'])if(d.brand[k])check(typeof d.brand[k]==='string'&&d.brand[k].startsWith('data:image/'))}
 for(const b of d.buses)check(b&&typeof b.numbers==='string'&&typeof b.stop==='string')
 for(const o of d.elements){
 check(o&&/^(text|polygon|rect|image|pathline|rail|entrance|exit|arrow|pin|badge|parking|station|bus|crosswalk)$/.test(o.type)&&/^[\w-]+$/.test(o.id))
 for(const k of ['x','y','w','h','opacity','fontSize','rotation','strokeWidth','weight'])if(k in o||['x','y','w','h'].includes(k))check(/^-?\d+(\.\d+)?$/.test(String(o[k]))&&Math.abs(Number(o[k]))<=100000)
 if(o.bind!=null)check(typeof o.bind==='string')
 if(o.align)check(['start','middle','end'].includes(o.align))
 if(o.type==='image')check(typeof o.src==='string'&&o.src.startsWith('data:image/'))
 if(['polygon','pathline'].includes(o.type))check(Array.isArray(o.points)&&o.points.length>=2&&o.points.length<=500&&o.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))
 }
}
function start(file,admin){
 const db=new DatabaseSync(file)
 db.exec('PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS maps(id TEXT PRIMARY KEY, rev INTEGER,created INTEGER,updated INTEGER,deleted INTEGER,doc TEXT);CREATE TABLE IF NOT EXISTS versions(id TEXT,rev INTEGER,updated INTEGER,doc TEXT,PRIMARY KEY(id,rev))')
 const seed=JSON.parse(fs.readFileSync(path.join(__dirname,'initial.json'),'utf8'))
 valid(seed)
 const insert=db.prepare('INSERT OR IGNORE INTO maps VALUES(?,1,?,?,0,?)')
 insert.run(seed.id,Date.now(),Date.now(),JSON.stringify(seed))
 const token=crypto.randomBytes(32).toString('hex')
 const shape=r=>({...r,deleted:!!r.deleted,doc:JSON.parse(r.doc)})
 const times=new Map()
 return http.createServer(async(req,res)=>{
 const reply=(code,v,mime='application/json; charset=utf-8')=>{res.writeHead(code,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; img-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'"});res.end(Buffer.isBuffer(v)?v:JSON.stringify(v))}
 try{
 const u=new URL(req.url,'http://localhost').pathname
 if(req.method==='GET'){
 if(u==='/api/session')return reply(200,{token})
 const name=u==='/'?'index.html':u.slice(1)
 check(name==='Gwangjin.json'||/^(fonts\/)?[\w.-]+\.(html|ttf|css|js|txt)$/.test(name)&&fs.existsSync(path.join(root,name)),'없는 파일',404)
 return reply(200,fs.readFileSync(path.join(root,name==='index.html'?'shared.html':name)),{'.json':'application/json','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.ttf':'font/ttf','.txt':'text/plain'}[path.extname(name)])
 }
 check(req.method==='POST'&&req.headers['x-studio-token']===token&&new URL(req.headers.origin).host===req.headers.host,'새로고침 후 다시 시도해주세요.',403)
 const auth=!!admin&&admin.length>=24&&req.headers.authorization==='Bearer '+admin
 check(u==='/api/vault','웹 버전은 PC 문자 인식을 지원하지 않습니다.',404)
 const chunks=[];let size=0
 for await(const c of req){size+=c.length;check(size<=12000000,'이미지를 줄여주세요.',413);chunks.push(c)}
 const {action,id,rev,deleted,doc,version}=JSON.parse(Buffer.concat(chunks))
 if(action==='list')return reply(200,{admin:auth,items:db.prepare('SELECT * FROM maps WHERE deleted=0 OR ?=1 ORDER BY updated DESC').all(+auth).map(shape)})
 const row=db.prepare('SELECT * FROM maps WHERE id=?').get(id)
 check(!row?.deleted||auth,'관리자만 복원할 수 있습니다.',403)
 if(action==='history')return reply(200,{items:db.prepare("SELECT rev AS version,updated AS time,json_extract(doc,'$.name') AS name FROM versions WHERE id=? ORDER BY rev DESC").all(id)})
 if(action==='read'){const v=db.prepare('SELECT * FROM versions WHERE id=? AND rev=?').get(id,version);check(v,'버전 없음',404);return reply(200,shape(v))}
 check(action==='save'&&id===doc?.id)
 check(!deleted||auth,'관리자만 삭제할 수 있습니다.',403)
 check(rev===(row?.rev||0),'다른 사람이 먼저 수정했습니다. JSON으로 저장한 뒤 새로고침하세요.',409)
 valid(doc)
 const now=Date.now(),ip=req.socket.remoteAddress,history=(times.get(ip)||[]).filter(t=>now-t<60000)
 check(history.length<100,'잠시 뒤 다시 저장해주세요.',429);history.push(now);times.set(ip,history)
 if(!row)check(db.prepare('SELECT count(*) AS n FROM maps').get().n<60,'공유 보관함 용량 초과')
 db.exec('BEGIN IMMEDIATE')
 try{
 if(row){
 db.prepare('INSERT INTO versions VALUES(?,?,?,?)').run(id,rev,row.updated,row.doc)
 db.prepare('UPDATE maps SET rev=rev+1,updated=?,deleted=?,doc=? WHERE id=?').run(now,+!!deleted,JSON.stringify(doc),id)
 }else insert.run(id,now,now,JSON.stringify(doc))
 db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
 reply(200,{rev:rev+1,updated:now,created:row?.created||now,deleted:!!deleted})
 }catch(e){reply(e.status||400,{error:e.status?e.message:'입력 내용이나 저장 상태를 확인해주세요.'})}
 })
}
module.exports=start
if(require.main===module){
 const folder=process.env.DATA_DIR||path.join(__dirname,'data')
 fs.mkdirSync(folder,{recursive:true})
 start(path.join(folder,'maps.sqlite'),process.env.ADMIN_KEY).listen(Number(process.env.PORT||4180),process.env.HOST||'127.0.0.1')
}
