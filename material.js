(() => {
  "use strict";
  const root=document.documentElement, $=s=>document.querySelector(s);
  if(window.parent!==window && new URLSearchParams(location.search).get("embed")==="1")root.classList.add("embedded");
  const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
  // Original, reproducible planar partition of a single irregular mineral mass.
  const shell=[[-.82,-.26],[-.62,-.75],[-.18,-.91],[.30,-.82],[.68,-.59],[.88,-.12],[.78,.44],[.41,.78],[-.12,.88],[-.65,.60],[-.89,.14]];
  const seeds=[[-.49,-.49],[-.02,-.58],[.47,-.44],[-.55,.06],[-.06,-.06],[.52,.05],[-.36,.52],[.17,.49],[.58,.48]];
  function partition(poly,a,b){
    const out=[],nx=b[0]-a[0],ny=b[1]-a[1],limit=(b[0]*b[0]+b[1]*b[1]-a[0]*a[0]-a[1]*a[1])/2;
    const distance=p=>p[0]*nx+p[1]*ny-limit;
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],dp=distance(p),dq=distance(q);
      if(dp<=1e-9)out.push(p);
      if((dp<0&&dq>0)||(dp>0&&dq<0)){const t=dp/(dp-dq);out.push([mix(p[0],q[0],t),mix(p[1],q[1],t)]);}
    }return out;
  }
  const cells=seeds.map((seed,i)=>{let points=shell;seeds.forEach((other,j)=>{if(i!==j)points=partition(points,seed,other)});return {id:i,seed,points}});
  function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  const surfaceCanvas=document.createElement("canvas");surfaceCanvas.width=280;surfaceCanvas.height=280;
  const surface=surfaceCanvas.getContext("2d");
  if(surface){const r=rng(612);for(let i=0;i<17000;i++){const x=r()*280,y=r()*280,a=r()*.18;surface.fillStyle=i%3===0?"rgba(245,221,188,"+a+")":"rgba(17,12,10,"+a+")";surface.fillRect(x,y,.35+r()*1.7,.35+r()*1.1)}for(let i=0;i<90;i++){const x=r()*280,y=r()*280;surface.strokeStyle="rgba(245,211,180,.09)";surface.beginPath();surface.moveTo(x,y);surface.lineTo(x+r()*8,y-r()*4);surface.stroke()}}
  const names=["Monolit","Tekanan","Retak","Pergeseran","Susun ulang","Residu"];
  const descriptions=["Massa yang utuh. Jejak bidang internal masih tersimpan di dalam bentuk.","Kontur menyempit. Sambungan mulai membuka bidang internal.","Bidang terpisah; hubungan kontur asal masih dapat dikenali.","Ruang di antara fragmen menjadi bagian dari komposisi.","Fragmen menemukan susunan baru, bukan bentuk semula.","Jejak perubahan bertahan di dalam bentuk akhir."];
  const gaps=[.013,.027,.094,.40,.18,.065], twists=[0,.018,.035,.20,.11,.075], squeezes=[1,.86,.94,1,1,1], stretches=[1,1.06,1.02,1.05,.94,.90];
  const front=["#a39176","#7c7060","#988469","#746354","#b0a087","#86755e","#93846e","#665a50","#8b7761"];
  const dark=["#54483c","#3a332d","#5a4637","#3b332d","#655345","#524439","#5a4a3d","#332c27","#5d483a"];
  function phase(t){const pos=clamp(t)*5,i=Math.min(4,Math.floor(pos)),f=smooth(pos-i);return {gap:mix(gaps[i],gaps[i+1],f),twist:mix(twists[i],twists[i+1],f),sx:mix(squeezes[i],squeezes[i+1],f),sy:mix(stretches[i],stretches[i+1],f),reform:smooth(clamp((pos-3)/2)),heat:smooth(clamp(pos/3))}}
  const outline=(ctx,points)=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()};
  function drawStone(ctx,w,h,t,opts={}){
    const q=phase(t),size=Math.min(w,h)*(opts.scale||.38),cx=w*(opts.x??.51),cy=h*(opts.y??.49);
    ctx.save();ctx.translate(cx,cy);ctx.rotate(opts.rotation??-.19);
    // Broad ambient shadow, with no emissive or glowing edges.
    ctx.save();ctx.scale(1,.30);const sh=ctx.createRadialGradient(0,size*2.15,0,0,size*2.15,size*1.18);sh.addColorStop(0,"rgba(9,7,5,.42)");sh.addColorStop(1,"rgba(9,7,5,0)");ctx.fillStyle=sh;ctx.fillRect(-size*1.3,size*.9,size*2.6,size*2.5);ctx.restore();
    const parts=cells.map(({id,seed,points})=>{
      const direction=(id%2?1:-1),r=q.twist*direction*(.7+id%3*.2),c=Math.cos(r),s=Math.sin(r);
      const ox=seed[0]*q.gap*size+q.reform*size*(id%3-1)*.11,oy=seed[1]*q.gap*size+q.reform*size*(id%2-.5)*.15;
      return {id,seed,poly:points.map(([x,y])=>{const dx=(x-seed[0])*.985,dy=(y-seed[1])*.985;return [(seed[0]+dx*c-dy*s)*q.sx*size+ox,(seed[1]+dx*s+dy*c)*q.sy*size+oy]})};
    }).sort((a,b)=>a.seed[1]-b.seed[1]);
    for(const {id,poly,seed} of parts){
      const depth=size*(.105+(id%3)*.012),dx=depth*.58,dy=depth*.83;
      const underside=poly.map(p=>[p[0]+dx,p[1]+dy]);
      outline(ctx,underside);ctx.fillStyle="#382b24";ctx.fill();
      // Extruded faces: warm, nonluminous oxide where the common plane breaks.
      for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],u=underside[j],v=underside[(j+1)%poly.length];const face=[a,b,v,u];outline(ctx,face);const grad=ctx.createLinearGradient(a[0],a[1],u[0],u[1]);const internal=(j+id)%3!==0;grad.addColorStop(0,internal&&q.heat>.22?(id%2?"#b36a46":"#98533b"):"#685345");grad.addColorStop(1,internal?"#57372d":"#392e28");ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle="rgba(31,23,18,.45)";ctx.lineWidth=Math.max(.35,size*.0022);ctx.stroke()}
      outline(ctx,poly);const g=ctx.createLinearGradient(-size*.74,-size*.86,size*.65,size*.7);g.addColorStop(0,front[id]);g.addColorStop(.46,front[id]);g.addColorStop(1,dark[id]);ctx.fillStyle=g;ctx.fill();ctx.save();outline(ctx,poly);ctx.clip();
      // Mineral planes, fault marks and embedded surface grain follow each fragment.
      const avg=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);
      for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length];outline(ctx,[a,b,[avg[0]+size*.035*Math.sin(id+j),avg[1]-size*.045*Math.cos(id+j)]]);ctx.fillStyle=j%3===0?"rgba(244,219,179,.075)":j%3===1?"rgba(36,25,20,.105)":"rgba(255,245,213,.025)";ctx.fill()}
      if(surface){ctx.save();ctx.translate(avg[0],avg[1]);ctx.fillStyle=ctx.createPattern(surfaceCanvas,"repeat");ctx.globalAlpha=.78;ctx.fillRect(-size*1.5,-size*1.5,size*3,size*3);ctx.restore()}
      const random=rng(31+id*67);
      for(let k=0;k<23;k++){const y=avg[1]+(random()-.5)*size*.65,x=avg[0]+(random()-.5)*size*.65,len=size*(.03+random()*.11);ctx.strokeStyle=k%5===0?"rgba(224,174,124,.30)":"rgba(40,30,25,.15)";ctx.lineWidth=Math.max(.35,size*.0017);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y-len*.16);ctx.lineTo(x+len*1.5,y-len*.09);ctx.stroke()}
      ctx.restore();outline(ctx,poly);ctx.lineWidth=Math.max(.6,size*.003);ctx.strokeStyle="rgba(40,28,21,.55)";ctx.stroke();
      const a=poly[0],b=poly[1];ctx.strokeStyle="rgba(237,211,174,.28)";ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    }ctx.restore();
  }
  function paint(canvas,t,opts={}){
    if(!canvas)return false;const ctx=canvas.getContext("2d");if(!ctx)return false;
    const r=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.65,1500/Math.max(1,r.width,r.height)),w=Math.round(r.width*d),h=Math.round(r.height*d);
    if(w<2||h<2)return false;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.clearRect(0,0,w,h);drawStone(ctx,w,h,t,opts);canvas.parentElement.classList.add("ready");canvas.dataset.artReady="true";return true;
  }
  function print(canvas,n){
    const ctx=canvas.getContext("2d");if(!ctx)return;const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5,1200/Math.max(1,r.width,r.height)),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w<2||h<2)return;
    canvas.width=w;canvas.height=h;ctx.clearRect(0,0,w,h);
    if(n===0){drawStone(ctx,w,h,.58,{scale:.48,x:.58,y:.64,rotation:.21});}
    if(n===1){drawStone(ctx,w,h,.82,{scale:.46,x:.58,y:.35,rotation:-.54});}
    if(n===2){for(let a=0;a<3;a++)for(let b=0;b<2;b++){drawStone(ctx,w,h,.66,{scale:.25,x:(a+.1)*.5,y:(b+.05)*.76,rotation:(a-b)*.42})}}
  }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)"),wide=matchMedia("(min-width:900px) and (min-height:780px)");
  const track=$("#process-track"),stage=$("#material-stage"),range=$("#process-range"),percent=$("#percent"),buttons=[...document.querySelectorAll("[data-state]")],matter=$("#matter");
  const visible=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
  let progress=0,manualAt=null,frame=0,resizeDirty=true,previous=-1,activeLabel=-1;
  const posterDraw=()=>{paint($("#hero-art"),.02,{scale:.43,rotation:-.23});paint($("#residue-art"),1,{scale:.42,rotation:.18});document.querySelectorAll("[data-print]").forEach(c=>print(c,+c.dataset.print))};
  function apply(t,force=false){progress=clamp(t);const i=Math.round(progress*5),n=Math.round(progress*100);range.value=String(n);percent.value=n+"%";stage.dataset.progress=progress.toFixed(3);if(i!==activeLabel){activeLabel=i;$("#state-title").textContent=names[i];$("#state-copy").textContent=descriptions[i];buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));}
    if((force||Math.abs(previous-progress)>.001)&&visible(stage)){if(paint(matter,progress,{scale:.385,rotation:-.20}))previous=progress;}
  }
  function update(){frame=0;if(document.hidden)return;const isWide=wide.matches&&!reduced.matches;root.classList.toggle("motion",isWide);if(resizeDirty){resizeDirty=false;posterDraw();previous=-1;}const r=track.getBoundingClientRect(),span=Math.max(1,r.height-stage.offsetHeight);
    if(!reduced.matches&&visible(track)&&manualAt!==null&&Math.abs(scrollY-manualAt)>45&&!stage.contains(document.activeElement))manualAt=null;
    if(!reduced.matches&&visible(track)&&manualAt===null&&!stage.contains(document.activeElement)){
      const p=isWide?clamp(-r.top/span):clamp((innerHeight*.76-r.top)/Math.max(1,r.height+innerHeight*.3));apply(p);
    } else apply(progress);
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  function manual(t){manualAt=scrollY;apply(t,true)}
  if(matter.getContext("2d")){$(".controls").hidden=false;range.addEventListener("input",()=>manual(+range.value/100));buttons.forEach((b,i)=>b.addEventListener("click",()=>manual(i/5)));addEventListener("scroll",schedule,{passive:true});addEventListener("resize",()=>{resizeDirty=true;schedule()},{passive:true});const sync=()=>{resizeDirty=true;schedule()};reduced.addEventListener("change",sync);wide.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);document.fonts?.ready.then(sync);posterDraw();paint(matter,0,{scale:.385});apply(0);schedule();}
})();