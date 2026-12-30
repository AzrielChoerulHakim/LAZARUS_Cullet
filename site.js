const button=document.querySelector('header button'),links=document.querySelector('nav')
const mobile=matchMedia('(max-width:767px)')
function menu(open){button.setAttribute('aria-expanded',String(open));button.textContent=open?'Close':'Menu'}
button.hidden=!mobile.matches
mobile.onchange=()=>{menu(false);button.hidden=!mobile.matches}
button.onclick=()=>menu(button.getAttribute('aria-expanded')!=='true')
links.onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!button.hidden){menu(false);button.focus()}})

const canPlay=matchMedia('(min-width:1024px) and (min-height:600px) and (min-aspect-ratio: 13/10) and (prefers-reduced-motion:no-preference)')
const root=document.documentElement,seq=document.querySelector('.sequence'),stage=seq.firstElementChild,canvas=document.querySelector('canvas'),hero=document.querySelector('#monolith')
let studio,frame,pending,lost=false
function reset(){
 root.classList.remove('live');canvas.hidden=true;hero.inert=false
}
function paint(){
 frame=0
 if(!studio||!canPlay.matches||lost)return reset()
 const box=seq.getBoundingClientRect(),h=stage.clientHeight,w=stage.clientWidth
 if(box.bottom<0||box.top>innerHeight)return
 const p=Math.max(0,Math.min(1,-box.top/(box.height-h)))
 const ratio=Math.min(1.5,devicePixelRatio,2160/w)
 const W=Math.round(w*ratio),H=Math.round(h*ratio)
 if(canvas.width!==W||canvas.height!==H)studio.size(W,H)
 const out=Math.max(0,Math.min(1,(.32-p)/.2))
 stage.style.setProperty('--out',out)
 stage.style.setProperty('--in',Math.max(0,Math.min(1,(p-.68)/.15)))
 stage.style.setProperty('--lift',-90*(1-out)+'px')
 hero.inert=out===0
 studio.draw(p)
}
function request(){if(!frame&&root.classList.contains('live'))frame=requestAnimationFrame(paint)}
async function start(){
 if(!canPlay.matches||lost)return reset()
 if(pending)return
 pending=true
 try{
  if(!studio)studio=await (await import('./gallery.js')).gallery(canvas)
  if(!canPlay.matches||lost)return
  root.classList.add('live');canvas.hidden=false;paint()
  if(location.hash&&scrollY>0&&Math.abs((document.getElementById(location.hash.slice(1))?.getBoundingClientRect().top??0)-.6*innerHeight)<12)document.getElementById(location.hash.slice(1))?.scrollIntoView()
 }catch(e){reset();console.warn('Static gallery active',e)}
 finally{pending=false}
}
canvas.addEventListener('webglcontextlost',()=>{lost=true;reset()})
window.addEventListener('scroll',request,{passive:true})
window.addEventListener('resize',request)
window.addEventListener('pageshow',request)
canPlay.onchange=start
start()
