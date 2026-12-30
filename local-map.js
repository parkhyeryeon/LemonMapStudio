'use strict';
function localMap(pixels,w,h,lines=[],iw=w,ih=h,threshold=250,simple=false){
 const N=w*h,mask=new Uint8Array(N),seen=new Uint8Array(N),blocks=[],labels=[]
 const pos=(x,y)=>({x:Math.round(x*1000/w),y:Math.round(y*1000/h)})
 for(let i=0;i<N;i++){
  const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2]
  if(pixels[j+3]<120||Math.min(r,g,b)<148)continue
  mask[i]=g-r>=7&&g-b>11?2:b-r>20&&b-g>6?3:r>212&&g>194&&r-b>29&&g-b>22?4:(r+g+b)/3<threshold?1:0
 }
 // Close gaps from text and remove narrow strokes while preserving broad streets.
 for(let k=0;k<3;k++){
  const a=mask.slice()
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,c=[0,0,0,0,0]
   for(let t=-w;t<=w;t+=w)for(let z=-1;z<=1;z++)c[a[i+t+z]]++
   mask[i]=c[0]>=(k===0?5:6)?0:1+c.slice(1).indexOf(Math.max(...c.slice(1)))
  }
 }
 if(simple){
 for(const [step,len] of [[1,w],[w,h]]){
  const a=mask.slice()
  for(let i=0;i<N;i++){
   if(a[i]!==1)continue
   const pos=step===1?i%w:i/w|0
   for(let n=1;n<=5&&pos+n<len;n++){
    const next=a[i+step*n]
    if(next===1){for(let k=1;k<n;k++)mask[i+k*step]=1;break}
    if(next)break
   }
  }
 }
 }
 function reduce(a,tol){
  let best=tol,idx=0
  const [x,y]=a[0],dx=a.at(-1)[0]-x,dy=a.at(-1)[1]-y,len=dx*dx+dy*dy
  for(let i=1;i<a.length-1;i++){
   const u=a[i][0]-x,v=a[i][1]-y,k=len?Math.max(0,Math.min(1,(dx*u+dy*v)/len)):0
   const d=Math.hypot(u-k*dx,v-k*dy)
   if(d>best){best=d;idx=i}
  }
  return idx?reduce(a.slice(0,idx+1),tol).slice(0,-1).concat(reduce(a.slice(idx),tol)):[a[0],a.at(-1)]
 }
 for(let i=0;i<N;i++){
  if(!mask[i]||seen[i])continue
  const q=[i],edges=new Map(),m=mask[i],stride=w+1
  seen[i]=1
  for(let k=0;k<q.length;k++){
   const n=q[k],x=n%w,y=n/w|0,a=y*stride+x
   for(const [j,l,r] of [[n-w,a,a+1],[x<w-1?n+1:-1,a+1,a+1+stride],[n+w,a+1+stride,a+stride],[x?n-1:-1,a+stride,a]]){
    if(mask[j]!==m)edges.set(l,r)
    else if(!seen[j]){seen[j]=1;q.push(j)}
   }
  }
  if(q.length<Math.max(28,N*.0008)||q.length>N*.94)continue
  let v=edges.keys().next().value,loop=[]
  while(edges.has(v)){loop.push([v%stride,v/stride|0]);let next=edges.get(v);edges.delete(v);v=next}
  if(loop.length<10)continue
  loop.push(loop[0]);let pts
  for(let t=simple?3.5:1.6;t<32;t*=1.4){pts=reduce(loop,t).slice(0,-1);if(pts.length<=(simple?12:70))break}
  if(m===1){pts=boxBlock(q,w,h);if(!pts)continue}
  if(m===4&&q.length<N*.003)continue
  if(pts.length>=3&&pts.length<=80)blocks.push({area:q.length,kind:['','building','park','water','avenue'][m],points:pts.map(([x,y])=>pos(x,y))})
 }
 blocks.sort((a,b)=>b.area-a.area)
 for(const line of lines){
  let group=[]
  function emit(){
   if(!group.length)return
   const text=group.map(o=>o.t).join('').replace(/[^\uac00-\ud7a3A-Za-z0-9·().-]/g,'')
   const a=group[0],b=group.at(-1);group=[]
   if(text.length<2||text.length>18||!/[가-힣A-Za-z]/.test(text))return
   const x=Math.round((a.x+b.x+b.w)*500/iw),y=Math.round(a.y*1000/ih)
   if(y>965||x<text.length*8||x>1000-text.length*8)return
   labels.push({kind:'label',x,y,text})
  }
  for(const word of line.words){const last=group.at(-1);if(last&&word.x-last.x-last.w>word.h*.35)emit();group.push(word)}
  emit()
 }
 return {features:blocks.filter(f=>f.kind!=='avenue').slice(0,85).concat(blocks.filter(f=>f.kind==='avenue').slice(0,10),labels),warnings:[]}
}
if(typeof module==='object')module.exports=localMap



// Reduce each connected building block to one inset rectangle.
function boxBlock(q,w,h){
 let x=w,y=h,X=0,Y=0
 for(const i of q){x=Math.min(x,i%w);X=Math.max(X,i%w+1);y=Math.min(y,i/w|0);Y=Math.max(Y,(i/w|0)+1)}
 if(X-x<10||Y-y<8||q.length<140)return null
 const ratio=q.length/((X-x)*(Y-y))
 if(ratio>.84)return [[x,y],[X,y],[X,Y],[x,Y]]
 // Largest inscribed axis-aligned rectangle avoids covering angled roads.
 const cells=new Set(q),heights=new Int32Array(w+1)
 let best=0,rect=null
 for(let j=y;j<Y;j++){
  let stack=[]
  for(let i=x;i<=X;i++){
   const k=heights[i]=i<X&&cells.has(j*w+i)?heights[i]+1:0
   let start=i
   while(stack.length&&stack.at(-1)[1]>k){
    const [a,b]=stack.pop();start=a
    if((i-a)*b>best&&i-a>=10&&b>=8){best=(i-a)*b;rect=[[a,j+1-b],[i,j+1-b],[i,j+1],[a,j+1]]}
   }
   if(k&&(!stack.length||stack.at(-1)[1]<k))stack.push([start,k])
  }
 }
 return best>=110?rect:null
}
function boxGuide(raw,markers,scan,stops,dist){
 const target=markers.target||{x:500,y:500},distance=p=>Math.hypot(2*(p.x-target.x),p.y-target.y)
 const rails=scan.rails.filter(r=>r.line)
 const exits=scan.exits.filter(e=>e.text&&rails.some(r=>dist(e,r.points)<145)).sort((a,b)=>distance(a)-distance(b)).slice(0,2)
 const buses=stops.slice().sort((a,b)=>distance(a)-distance(b)).slice(0,4)
 const essentials=[...exits,...buses,markers.parking].filter(Boolean)
 const reach=Math.max(420,...essentials.map(p=>Math.max(Math.abs(p.x-target.x),Math.abs(p.y-target.y))))
 const scale=Math.min(1,450/reach)
 const project=p=>({x:Math.round(500+scale*(p.x-target.x)),y:Math.round(500+scale*(p.y-target.y))})
 const bound=v=>Math.min(1000,Math.max(0,v))
 const fit=p=>{const a=project(p);return {x:bound(a.x),y:bound(a.y)}}
 const blocks=raw.features.filter(f=>f.kind==='building').slice(0,28)
 const features=[]
 for(const f of [...blocks,...raw.features.filter(f=>['park','water','avenue'].includes(f.kind)).slice(0,24),...rails]){
  const points=f.points.map(fit)
  if(new Set(points.map(o=>o.x)).size<2&&f.kind!=='rail'||new Set(points.map(o=>o.y)).size<2&&f.kind!=='rail')continue
  features.push({...f,points})
 }
 const icons=[...exits,...buses].map(e=>({...e,...project(e)}))
 features.push(...icons)
 const names=[],counts=new Map(),adjacent=new Set()
 const major=/백화점|아울렛|아웃렛|이마트|홈플러스|코스트코|롯데마트|하나로마트|트레이더스|스타벅스|투썸|이디야|메가[M]?G?C?커피|컴포즈커피|올리브영|GS25|다이소|^CU|세븐일레븐|이마트24|아파트|오피스텔|래미안|힐스테이트|푸르지오|자이$|아이파크|초등학교|중학교|고등학교|대학교|병원|의료원/i
 const minor=/부동산|공인중개|의원|내과|피부과|치과|식당|국밥|분식|치킨|김밥|고깃집|쌀국수|해장국|동물병원/
 const candidates=[]
 for(const l of raw.features.filter(f=>f.kind==='label')){
  const p=project(l),dx=p.x-500,dy=p.y-500
  const near=!!markers.target&&Math.abs(dx)<=178&&Math.abs(dx)>58&&Math.abs(dy)<85
  const rank=!minor.test(l.text)&&major.test(l.text)?3:!minor.test(l.text)&&/은행|우체국|주민센터|도서관|경찰서|시청|구청/.test(l.text)?2:near&& !/번길|사거리|출구|대로|충전소|호선|주차장|^\d/.test(l.text)?1:0
  if(!rank)continue
  let best,score=Infinity
  for(const b of blocks){
   const [a,,c]=b.points
   const d=Math.hypot(2*Math.max(0,a.x-l.x,l.x-c.x),Math.max(0,a.y-l.y,l.y-c.y))
   if(d<score){best=b;score=d}
  }
  if(best&&score<68)candidates.push({l,p,best,rank,side:Math.sign(dx)})
 }
 for(const {l,p,best,rank,side} of candidates.sort((a,b)=>b.rank-a.rank||distance(a.l)-distance(b.l))){
  const n=counts.get(best)||0,hw=l.text.length*8+5
  if(n>=2||rank===1&&adjacent.has(side)||p.x<hw||p.x>1000-hw||p.y<24||p.y>965)continue
  if(Math.abs(p.x-500)<75+hw&&p.y>295&&p.y<615)continue
  if(rails.some(r=>dist(l,r.points)*scale<45)||icons.some(e=>Math.abs(e.x-p.x)<hw+15&&Math.abs(e.y-p.y)<45))continue
  if(names.some(e=>Math.abs(e.x-p.x)<hw+e.text.length*8+8&&Math.abs(e.y-p.y)<48))continue
  counts.set(best,n+1);if(rank===1)adjacent.add(side)
  names.push({...l,...p})
 }
 return {features:features.concat(names).slice(0,160),target:{x:500,y:500},parking:markers.parking?project(markers.parking):null,warnings:[]}
}
function busCandidates(data,w,h){
 const mask=new Uint8Array(w*h),result=[]
 for(let i=0;i<mask.length;i++){let j=i*4;mask[i]=data[j+2]>200&&data[j+2]-data[j]>57&&data[j+1]-data[j]>18&&data[j+1]<206?1:0}
 for(let i=0;i<mask.length;i++){
  if(!mask[i])continue
  const q=[i];mask[i]=0
  let x=w,y=h,X=0,Y=0
  for(let t=0;t<q.length;t++){
   let j=q[t];x=Math.min(x,j%w);X=Math.max(X,j%w);y=Math.min(y,j/w|0);Y=Math.max(Y,j/w|0)
   for(const k of [j-w,j+w,j-1,j+1])if(mask[k]&&Math.abs(j%w-k%w)<=1){mask[k]=0;q.push(k)}
  }
  const a=X-x+1,b=Y-y+1
  if(a>=10&&a<=42&&b>=10&&b<=44&&a/b>.74&&a/b<1.23&&q.length>a*b*.12&&q.length<a*b*.81){
   let corners=0
   for(const j of q)if(Math.min(j%w-x,X-j%w)<a*.22&&Math.min((j/w|0)-y,Y-(j/w|0))<b*.22)corners++
   if(corners>=a*.55)result.push({kind:'bus',x:Math.round((x+X)*500/w),y:Math.round((y+Y)*500/h)})
  }
 }
 return result
}
