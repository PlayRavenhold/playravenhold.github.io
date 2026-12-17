type Point={x:number,y:number}
const project=(a:number,b:number)=>({x:627+(a-b)*21,y:500+(a+b-24)*11})
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
export function village(open:(i:number)=>void){
 const world=document.querySelector<HTMLElement>("#world")!
 const view=world.parentElement!
 const ctx=document.querySelector("canvas")!.getContext("2d")!
 const [plus,minus,home,grid]=document.querySelectorAll<HTMLButtonElement>("#tools button")
 const key="ravenhold.layout.v1"
 const initial=[[8,8],[6,18],[18,6],[20,20]]
 const sizes=[218,158,168,140], widths=[6,4,4,4]
 type Layout=number[][]
 function valid(plan:Layout){
  return Array.isArray(plan)&&plan.length===4&&plan.every((row,i)=>{
   if(!Array.isArray(row)||row.length!==2)return false
   const r=widths[i]/2
   return row.every(v=>Number.isInteger(v)&&v>=r&&v<=24-r)&&
    plan.slice(0,i).every(([a,b],j)=>Math.max(Math.abs(a-row[0]),Math.abs(b-row[1]))>=r+widths[j]/2)
  })
 }
 let sites=initial
 try{
  const stored=JSON.parse(localStorage.getItem(key)||"null")
  if(valid(stored))sites=stored
 }catch{}
 let saved=sites,previous:Layout|undefined
 let editing=false,active=-1
 const history:Layout[]=[]
 const editor=document.querySelector<HTMLElement>("#editor")!
 const hint=document.querySelector<HTMLElement>("#hint")!
 const undo=document.querySelector<HTMLButtonElement>("#undo")!
 const save=document.querySelector<HTMLButtonElement>("#save")!
 let lines=false
 function terrain(){
  ctx.clearRect(0,0,1254,940)
  let seed=34
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(const [a,b] of sites){
   const p=project(a,b)
   for(let i=0;i<450;i++){
    const t=rand()
    ctx.fillStyle=rand()<.5?"#ad865047":"#e5c98b36"
    ctx.beginPath()
    ctx.ellipse(627+(p.x-627)*t+rand()*29-14,530+(p.y-530)*t+rand()*16-8,rand()*7+2,3,0,0,7)
    ctx.fill()
   }
  }
  if(!lines&&!editing)return
  ctx.strokeStyle="#eaffffd0"
  ctx.beginPath()
  for(let n=0;n<=24;n++){
   for(const [a,b] of [[project(n,0),project(n,24)],[project(0,n),project(24,n)]]){
    ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
   }
  }
  ctx.stroke()
  if(editing)sites.forEach(([a,b],i)=>{
   const r=widths[i]/2,p=project(a,b)
   ctx.fillStyle=i!==active?"#17354988":valid(sites)?"#20fc87bb":"#ff342fcc"
   ctx.beginPath()
   ctx.moveTo(p.x-r*42,p.y);ctx.lineTo(p.x,p.y-r*22)
   ctx.lineTo(p.x+r*42,p.y);ctx.lineTo(p.x,p.y+r*22)
   ctx.closePath();ctx.fill()
  })
 }
 terrain()
 grid.onclick=()=>{lines=!lines;grid.setAttribute("aria-pressed",String(lines));terrain()}
 const minimum=()=>Math.max(innerWidth/1254,innerHeight/940)
 let zoom=minimum(),x=627,y=470,frame=0
 function draw(){
  const w=innerWidth/2/zoom,h=innerHeight/2/zoom
  x=clamp(x,w,1254-w);y=clamp(y,h,940-h)
  world.style.transform="translate("+(innerWidth/2-x*zoom)+"px,"+(innerHeight/2-y*zoom)+"px) scale("+zoom+")"
 }
 function go(tx:number,ty:number,z:number){
  cancelAnimationFrame(frame)
  const start=performance.now(),sx=x,sy=y,sz=zoom
  function tick(time:number){
   const f=matchMedia("(prefers-reduced-motion: reduce)").matches?1:1-(1-clamp((time-start)/450,0,1))**3
   x=sx+(tx-sx)*f;y=sy+(ty-sy)*f;zoom=sz+(z-sz)*f
   draw()
   if(f<1)frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 const reset=()=>go(627,470,minimum()*1.08)
 home.onclick=reset
 window.addEventListener("resize",()=>{cancelAnimationFrame(frame);zoom=minimum()*1.08;draw()})
 function scale(r:number,cx:number,cy:number){
  cancelAnimationFrame(frame)
  const z=clamp(zoom*r,minimum(),minimum()*3)
  x+=(cx-innerWidth/2)*(1/zoom-1/z)
  y+=(cy-innerHeight/2)*(1/zoom-1/z)
  zoom=z;draw()
 }
 plus.onclick=()=>go(x,y,Math.min(minimum()*3,zoom*1.3))
 minus.onclick=()=>go(x,y,Math.max(minimum(),zoom/1.3))
 view.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001),e.clientX,e.clientY)}

 const touches=new Map<number,Point>()
 let moved=false,start:Point={x:0,y:0},timer=0
 let drag:{id:number,index:number,base:Layout}|undefined
 const pins=sites.map((_,i)=>{
  const button=document.createElement("button")
  button.className="pin"
  button.innerHTML="<span></span>"
  button.style.cssText="width:"+sizes[i]+"px;--pos:"+(i%2*100)+"% "+(i>1?100:0)+"%"
  button.onclick=e=>{
   if(moved&&e.detail)return
   if(editing){select(i);return}
   const p=project(sites[i][0],sites[i][1])
   go(p.x,p.y-sizes[i]*.25,Math.max(zoom,minimum()*1.35))
   open(i)
  }
  world.append(button)
  return button
 })
 function paint(){
  const ok=valid(sites)
  pins.forEach((button,i)=>{
   const [a,b]=sites[i],p=project(a,b)
   button.style.left=p.x+"px";button.style.top=p.y+"px"
   button.style.zIndex=String(i===active?100:a+b)
   button.classList.toggle("active",i===active)
   button.classList.toggle("blocked",i===active&&!ok)
  })
  terrain()
  editor.hidden=!editing
  document.body.classList.toggle("edit",editing)
  save.disabled=!ok||!!drag
  undo.disabled=!!drag||(!history.length&&(!previous||sites===previous))
  hint.textContent=!ok?"Alan dolu veya sınır dışında":active<0?"Bir bina seç veya sürükle":widths[active]+"×"+widths[active]+" · Sürükle veya boş kareye dokun"
  hint.style.color=ok?"#a1f8bf":"#ff9288"
 }
 function select(i:number){
  if(!valid(sites)&&i!==active)return
  editing=true;active=i;paint()
 }
 function finish(commit:boolean){
  if(commit&&(!valid(sites)||drag))return
  if(commit&&sites!==saved){
   previous=saved;saved=sites
   localStorage.setItem(key,JSON.stringify(saved))
  }
  sites=saved;drag=undefined;history.length=0;editing=false;active=-1;paint()
 }
 document.getElementById("layout")!.onclick=()=>select(-1)
 document.getElementById("cancel")!.onclick=()=>finish(false)
 save.onclick=()=>finish(true)
 undo.onclick=()=>{
  sites=history.pop()??previous??saved
  active=-1;paint()
 }
 window.addEventListener("keydown",e=>{if(editing&&e.key==="Escape")finish(false)})
 function place(base:Layout,i:number,a:number,b:number){
  const next=base.slice()
  next[i]=[Math.round(a),Math.round(b)]
  sites=next;paint()
 }
 function begin(id:number,index:number){
  if(!valid(sites)&&active!==index){moved=true;return}
  moved=true
  drag={id,index,base:sites}
  select(index)
 }
 view.oncontextmenu=e=>e.preventDefault()
 view.onpointerdown=e=>{
  if(e.button!==0)return
  cancelAnimationFrame(frame);clearTimeout(timer)
  moved=touches.size>0
  start={x:e.clientX,y:e.clientY}
  touches.set(e.pointerId,start)
  const target=e.target as Element
  target.setPointerCapture(e.pointerId)
  if(moved){
   if(drag){sites=drag.base;drag=undefined;paint()}
   return
  }
  const index=pins.indexOf(target.closest("button")!)
  if(index>=0){
   if(editing)begin(e.pointerId,index)
   else timer=window.setTimeout(()=>begin(e.pointerId,index),400)
  }
 }
 view.onpointermove=e=>{
  const prev=touches.get(e.pointerId)
  if(!prev)return
  const next={x:e.clientX,y:e.clientY}
  if(Math.hypot(next.x-start.x,next.y-start.y)>5){moved=true;clearTimeout(timer)}
  const other=[...touches.values()].find(p=>p!==prev)
  if(drag&&drag.id===e.pointerId){
   const {base,index}=drag
   const dx=(next.x-start.x)/zoom/42,dy=(next.y-start.y)/zoom/22
   place(base,index,base[index][0]+dy+dx,base[index][1]+dy-dx)
  }else if(other){
   const dist=(p:Point)=>Math.max(1,Math.hypot(p.x-other.x,p.y-other.y))
   scale(dist(next)/dist(prev),other.x,other.y)
  }else if(moved){
   x-=(next.x-prev.x)/zoom;y-=(next.y-prev.y)/zoom;draw()
  }
  touches.set(e.pointerId,next)
 }
 view.onpointerup=view.onpointercancel=e=>{
  clearTimeout(timer);touches.delete(e.pointerId)
  if(drag&&drag.id===e.pointerId){
   if(e.type==="pointercancel")sites=drag.base
   else if(sites!==drag.base){
    if(valid(drag.base))history.push(drag.base)
   }
   drag=undefined;paint()
  }else if(editing&&active>=0&&!moved&&e.type==="pointerup"&&!(e.target as Element).closest("button")){
   const dx=(x+(e.clientX-innerWidth/2)/zoom-627)/42
   const dy=(y+(e.clientY-innerHeight/2)/zoom-500)/22
   if(valid(sites))history.push(sites)
   place(sites,active,12+dy+dx,12+dy-dx)
  }
 }
 paint();draw();reset()
 return pins
}

