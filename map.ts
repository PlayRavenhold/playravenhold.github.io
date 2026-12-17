type Point={x:number,y:number}
const project=(a:number,b:number)=>({x:627+(a-b)*21,y:500+(a+b-24)*11})
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
export function village(open:(i:number)=>void){
 const world=document.querySelector<HTMLElement>("#world")!
 const view=world.parentElement!
 const ctx=document.querySelector("canvas")!.getContext("2d")!
 const [plus,minus,home,grid]=document.querySelectorAll<HTMLButtonElement>("#tools button")
 const sites=[[8,8,218],[6,18,158],[18,6,168],[20,20,140]]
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
  if(!lines)return
  ctx.strokeStyle="#eaffffd0"
  ctx.beginPath()
  for(let n=0;n<=24;n++){
   for(const [a,b] of [[project(n,0),project(n,24)],[project(0,n),project(24,n)]]){
    ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
   }
  }
  ctx.stroke()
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
 let moved=false,start:Point={x:0,y:0}
 view.onpointerdown=e=>{
  cancelAnimationFrame(frame)
  moved=touches.size>0
  start={x:e.clientX,y:e.clientY}
  touches.set(e.pointerId,start)
  ;(e.target as Element).setPointerCapture(e.pointerId)
 }
 view.onpointermove=e=>{
  const prev=touches.get(e.pointerId)
  if(!prev)return
  const next={x:e.clientX,y:e.clientY}
  if(Math.hypot(next.x-start.x,next.y-start.y)>5)moved=true
  const other=[...touches.values()].find(p=>p!==prev)
  if(other){
   const dist=(p:Point)=>Math.max(1,Math.hypot(p.x-other.x,p.y-other.y))
   scale(dist(next)/dist(prev),other.x,other.y)
  }else{
   x-=(next.x-prev.x)/zoom;y-=(next.y-prev.y)/zoom;draw()
  }
  touches.set(e.pointerId,next)
 }
 view.onpointerup=view.onpointercancel=e=>{touches.delete(e.pointerId)}
 draw();reset()
 return sites.map(([a,b,size],i)=>{
  const p=project(a,b),button=document.createElement("button")
  button.className="pin"
  button.innerHTML="<span></span>"
  button.style.cssText="left:"+p.x+"px;top:"+p.y+"px;width:"+size+"px;--pos:"+(i%2*100)+"% "+(i>1?100:0)+"%"
  button.onclick=e=>{
   if(moved&&e.detail)return
   go(p.x,p.y-size*.25,Math.max(zoom,minimum()*1.35))
   open(i)
  }
  world.append(button)
  return button
 })
}
