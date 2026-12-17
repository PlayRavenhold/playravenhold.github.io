const key="ravenhold.v1"
const s=JSON.parse(localStorage.getItem(key)||"null")??{wood:2840,iron:1720,army:5,wins:0,levels:[1,1,1,1],time:Date.now()}
const names=["Jarl Konağı","Demirhane","Savaşçı Salonu","Kereste"]
const modal=document.querySelector("dialog")!
const panel=document.querySelector("section")!
const pins=[[49,46],[18,45],[78,57],[36,69]].map(([x,y],i)=>{
 const b=document.createElement("button")
 b.className="pin"
 b.style.left=x+"%"
 b.style.top=y+"%"
 b.onclick=()=>building(i)
 document.querySelector("main")!.append(b)
 return b
})
function render(){
 const ticks=Math.min(720,Math.floor((Date.now()-s.time)/10000))
 if(ticks>0){
  s.wood+=ticks*5*s.levels[3]
  s.iron+=ticks*3*s.levels[1]
  s.time+=Math.floor((Date.now()-s.time)/10000)*10000
 }
 localStorage.setItem(key,JSON.stringify(s))
 const [wood,iron]=document.querySelectorAll("output")
 wood.value=s.wood.toLocaleString("tr-TR")
 iron.value=s.iron.toLocaleString("tr-TR")
 document.querySelector("#stats")!.textContent="Odun "+wood.value+" · Demir "+iron.value+" · Akıncı "+s.army
 pins.forEach((b,i)=>b.textContent=(innerWidth<600?["Konak","Demir","Ordu","Odun"][i]:names[i])+" "+s.levels[i])
}
function show(title:string,body:string){
 panel.innerHTML="<h2>"+title+"</h2><p>"+body+"</p>"
 modal.showModal()
}
function option(label:string,fn:()=>void,disabled=false){
 const b=document.createElement("button")
 b.textContent=label
 b.disabled=disabled
 b.onclick=()=>{fn();render()}
 panel.append(b)
}
function building(i:number){
 const n=s.levels[i],w=n*240,f=n*120
 show(names[i]+" · Sv. "+n,["Diğer binaların seviye sınırını artırır.", "10 saniyede "+3*n+" demir üretir.","Akıncı "+s.army+" / "+(8+n*2),"10 saniyede "+5*n+" odun üretir."][i]+"<br>Odun "+s.wood+" · Demir "+s.iron)
 if(i===2)option("Akıncı eğit · 60 odun, 40 demir",()=>{s.wood-=60;s.iron-=40;s.army++;building(i)},s.wood<60||s.iron<40||s.army>=8+n*2)
 const locked=i>0&&n>=s.levels[0]
 option(n>=10?"En yüksek seviye":locked?"Önce Jarl Konağı’nı yükselt":"Yükselt · "+w+" odun, "+f+" demir",()=>{s.wood-=w;s.iron-=f;s.levels[i]++;building(i)},locked||n>=10||s.wood<w||s.iron<f)
}
function build(){
 show("Köyü geliştir","Yükseltmek istediğin binayı seç.")
 names.forEach((name,i)=>option(name+" · "+s.levels[i],()=>building(i)))
}
function raid(){
 const power=Math.min(30,6+s.wins*2)
 show("Buz Fiyordu · "+(s.wins+1),"Savunma gücü "+power+" · Akıncı "+s.army+"<br>Kayalık kıyıda ilk iki akıncı savaşamaz. Limanda okçular her üç akıncıdan birini durdurur. Her savaşçı 2 güç verir.")
 function attack(loss:number){
 const strength=Math.max(0,s.army-loss)*2
 const won=strength>=power
 const dead=Math.min(s.army,loss+(won?1:2))
 s.army-=dead
 if(won){s.wins++;s.wood+=450;s.iron+=260}
 show(won?"Zafer":"Geri çekildik","Saldırı "+strength+" · Savunma "+power+"<br>Kayıp "+dead+" akıncı"+(won?"<br>Ganimet +450 odun · +260 demir":""))
 option("Savaşçı Salonu",()=>building(2))
 }
 option("Kayalık kıyıdan çık",()=>attack(2),!s.army)
 option("Limana saldır",()=>attack(Math.floor(s.army/3)),!s.army)
 option("Akıncı eğit",()=>building(2))
}
document.querySelectorAll<HTMLButtonElement>(".action,aside button").forEach((b,i)=>b.onclick=i%2?build:raid)
document.getElementById("close")!.onclick=()=>modal.close()
render()
setInterval(render,1000)
