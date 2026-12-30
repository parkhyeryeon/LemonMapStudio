'use strict';
const Transit=(()=>{
 const palette={'1':['0052a4','34559a'],'2':['00a84d','6bb45b','74b751'],'3':['ef7c1c','ef8a38'],'4':['00a5de','44b7e9'],'5':['8617d5','884bd4','985ace'],'6':['9b4f19','b36736'],'7':['747f00','838e29'],'8':['e54391','cd256d','e1297e'],'9':['bdb092','ad9c70'],'신분당':['9a273b','c12738'],'경의중앙':['83a46c','79bcb3'],'수인분당':['f5a200'],'공항':['0090d2'],'경춘':['0c8e72'],'경강':['003da5'],'GTX-A':['9a6292']}
 const refs=Object.entries(palette).flatMap(([id,v])=>v.map(s=>[id,...s.match(/../g).map(k=>parseInt(k,16))]))
 const clamp=x=>Math.min(1000,Math.max(0,Math.round(x)))
 function simplify(pts,tol){
  if(pts.length<3)return pts
  const a=pts[0],b=pts.at(-1),dx=b.x-a.x,dy=b.y-a.y
  let max=tol,j=0
  for(let i=1;i<pts.length-1;i++){
   const dist=Math.abs(dx*(pts[i].y-a.y)-dy*(pts[i].x-a.x))/Math.max(1,Math.hypot(dx,dy))
   if(dist>max){max=dist;j=i}
  }
  return j?simplify(pts.slice(0,j+1),tol).slice(0,-1).concat(simplify(pts.slice(j),tol)):[a,b]
 }
 function distance(p,pts){
  let best=Infinity
  for(let i=1;i<pts.length;i++){
   let a=pts[i-1],b=pts[i],x=2*(p.x-a.x),y=p.y-a.y,u=2*(b.x-a.x),v=b.y-a.y,k=Math.max(0,Math.min(1,(x*u+y*v)/(u*u+v*v||1)))
   best=Math.min(best,Math.hypot(x-k*u,y-k*v))
  }
  return best
 }
 function analyze(data,w,h){
  const yellow=new Uint8Array(w*h),cache=new Map(),groups=new Map()
  for(let i=0;i<w*h;i++){
   const r=data[4*i],g=data[4*i+1],b=data[4*i+2]
   if(data[4*i+3]<160)continue
   if(r>196&&g>163&&g-b>36&&r-g<85&&b<198){yellow[i]=1;continue}
   if(Math.min(r,g,b)>158||Math.max(r,g,b)-Math.min(r,g,b)<30)continue
   const key=(r>>3)*1024+(g>>3)*32+(b>>3)
   let id=cache.get(key)
   if(id===undefined){
    let min=55**2;id=''
    for(const [name,R,G,B] of refs){const d=(R-r)**2+(G-g)**2+(B-b)**2;if(d<min){id=name;min=d}}
    cache.set(key,id)
   }
   if(id){if(!groups.has(id))groups.set(id,[]);groups.get(id).push(i)}
  }
  const rails=[],exits=[]
  // Join thin, antialiased line fragments on a coarse grid, then follow their centre.
  for(const [line,arr] of groups){
   if(arr.length<Math.min(w,h)*.12)continue
   const step=Math.max(4,Math.round(Math.max(w,h)/180)),cols=Math.ceil(w/step)+6,grid=new Map()
   for(const i of arr){
    const k=Math.floor(i%w/step)+Math.floor((i/w|0)/step)*cols
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(i)
   }
   for(const start of grid.keys()){
    const q=[start],pixels=[]
    for(let j=0;j<q.length;j++){
     const k=q[j];if(!grid.has(k))continue
     pixels.push(...grid.get(k));grid.delete(k)
     for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(grid.has(k+a*cols+b))q.push(k+a*cols+b)
    }
    if(pixels.length<Math.min(w,h)*.12)continue
    let x1=w,x2=0,y1=h,y2=0
    for(const i of pixels){let x=i%w,y=i/w|0;x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)}
    let hor=x2-x1>y2-y1,len=hor?x2-x1:y2-y1
    if(len<.22*(hor?w:h)||pixels.length>len*Math.max(45,w*.045))continue
    const bins=new Map(),s=Math.max(6,Math.ceil(len/60))
    for(const i of pixels){const x=i%w,y=i/w|0,k=Math.floor((hor?x:y)/s);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(hor?y:x)}
    const keys=[...bins.keys()].sort((a,b)=>a-b)
    if(keys.length<.76*len/s)continue
    let thick=0,pts=[]
    for(const k of keys){
     const vs=bins.get(k).sort((a,b)=>a-b),v=vs[vs.length>>1]
     if(vs[Math.floor(vs.length*.9)]-vs[Math.floor(vs.length*.1)]>s*1.7)thick++
     const u=k===keys[0]?(hor?x1:y1):k===keys.at(-1)?(hor?x2:y2):(k+.5)*s
     pts.push({x:clamp((hor?u:v)*1000/w),y:clamp((hor?v:u)*1000/h)})
    }
    if(thick>keys.length*.55)continue
    pts=simplify(pts,14)
    if(pts.length>15)continue
    rails.push({line,kind:'rail',points:pts,text:line+(/^\d$/.test(line)?'호선':'선'),length:len})
   }
  }
  rails.sort((a,b)=>b.length-a.length);for(let i=rails.length-1;i>0;i--){
 const pts=[];for(let j=1;j<rails[i].points.length;j++){const u=rails[i].points[j-1],v=rails[i].points[j],n=Math.ceil(Math.hypot(u.x-v.x,u.y-v.y)/7);for(let t=0;t<n;t++)pts.push({x:u.x+(v.x-u.x)*t/n,y:u.y+(v.y-u.y)*t/n})}
 if(rails.slice(0,i).some(a=>pts.filter(p=>distance(p,a.points)<13).length>=pts.length*.60))rails.splice(i,1)
}
rails.splice(5)
  if(rails.length)for(let i=0;i<yellow.length;i++){
   if(!yellow[i])continue
   const q=[i];yellow[i]=0
   let x1=w,x2=0,y1=h,y2=0
   for(let j=0;j<q.length;j++){
    const k=q[j],x=k%w,y=k/w|0;x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)
    for(const z of [k-1,k+1,k+w,k-w])if(yellow[z]){yellow[z]=0;q.push(z)}
   }
   const bw=x2-x1+1,bh=y2-y1+1,cx=(x1+x2)/2,cy=(y1+y2)/2,r=(bw+bh)/4
   if(r<4||r>32||bw/bh<.72||bw/bh>1.38||q.length<bw*bh*.30||q.length>bw*bh*.89)continue
   const p={x:clamp(cx*1000/w),y:clamp(cy*1000/h)}
   const dist=Math.min(...rails.map(f=>distance(p,f.points)))
   if(dist>145||dist<12)continue
   const bits=[]
   for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
    const k=(y*w+x)*4
    if(Math.hypot(x-cx,y-cy)<r*.79&&data[k]<165&&data[k+1]<159&&data[k+2]<152)bits.push([x,y])
   }
   if(bits.length<4)continue
   exits.push({...p,kind:'exit',text:'?',bits});if(exits.length>=20)break
  }
  return {rails,exits}
 }
 function normalize(bits){
  if(!bits.length)return []
  const xs=bits.map(p=>p[0]),ys=bits.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+1,h=Math.max(...ys)-y+1
  const a=Array(120).fill(0)
  for(const [u,v] of bits)for(let i=Math.floor(10*(u-x)/w);i<Math.ceil(10*(u+1-x)/w);i++)for(let j=Math.floor(12*(v-y)/h);j<Math.ceil(12*(v+1-y)/h);j++)a[i+j*10]=1
  return a
 }
 let templates
 function digits(bits){
  if(!templates){
   templates=[]
   const canvas=document.createElement('canvas');canvas.width=canvas.height=40
   const g=canvas.getContext('2d')
   for(const font of ['Arial','Pretendard','Malgun Gothic'])for(const weight of [400,700])for(const size of [11,14,20])for(let i=0;i<10;i++){
    g.clearRect(0,0,40,40);g.font=weight+' '+size+'px '+font;g.fillText(String(i),3,28)
    const a=g.getImageData(0,0,40,40).data,ink=[]
    for(let j=0;j<1600;j++)if(a[j*4+3]>100)ink.push([j%40,j/40|0])
    if(ink.length)templates.push([i,normalize(ink)])
   }
  }
  const xs=[...new Set(bits.map(p=>p[0]))].sort((a,b)=>a-b)
  const gap=xs.find((x,i)=>i&&x-xs[i-1]>1)
  if(gap&&xs.length>=6)return [bits.filter(p=>p[0]<gap),bits.filter(p=>p[0]>=gap)].map(digits).join('')
  let low=37,best='?',a=normalize(bits)
  for(const [i,b] of templates){let d=0;for(let j=0;j<120;j++)if(a[j]!==b[j])d++;if(d<low){low=d;best=String(i)}}
  return best
 }
 return {analyze,digits,simplify,distance}
})()
if(typeof module==='object')module.exports=Transit


