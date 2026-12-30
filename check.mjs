import {execFileSync} from 'node:child_process'
export async function check(page,base){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[1440,900],[1920,1080],[2560,1080],[1280,720],[1024,768],[768,1024],[640,800],[430,932],[390,844],[360,800],[320,568],[844,390]]){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Overflow '+width)
  if(width===390||width===1440){
   await page.evaluate(async()=>{for(const i of document.images){i.loading='eager';await i.decode()}})
   await page.screenshot({path:'dist/hero-'+width+'.jpg'})
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.screenshot({path:'dist/page-'+width+'.jpg',fullPage:true})
   await page.emulateMedia({reducedMotion:'no-preference'})
  }
  if(width===390){
   await page.getByRole('button',{name:'Menu'}).click()
   await page.getByRole('link',{name:'Contact',exact:true}).click()
   if(!page.url().endsWith('#contact'))throw Error('Contact')
   await page.goto(base+'/')
  }
  console.log('Layout',width,height)
 }
 await page.setViewportSize({width:1440,height:900})
 await page.waitForSelector('.live canvas',{timeout:15000})
 for(const p of [0,.32,.68,.88,1,.5,0]){
  await page.evaluate(n=>scrollTo(0,n*(document.querySelector('.sequence').offsetHeight-innerHeight)),p)
  await page.waitForTimeout(180)
  await page.screenshot({path:'dist/frame-'+Math.round(p*100)+'.jpg'})
 }
 // Sample the actual browser presentation at equal scroll intervals.
 for(let i=0;i<=48;i++){
  await page.evaluate(t=>new Promise(resolve=>{scrollTo(0,t*(document.querySelector('.sequence').offsetHeight-innerHeight));requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))}),i/48)
  await page.screenshot({path:'/tmp/cullet-'+i+'.jpg',quality:89})
 }
 execFileSync('node_modules/@ffmpeg-installer/linux-x64/ffmpeg',['-loglevel','error','-y','-framerate','12','-i','/tmp/cullet-%d.jpg','-pix_fmt','yuv420p','-c:v','libx264','-movflags','+faststart','dist/scroll.mp4'])
 await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost')))
 await page.waitForSelector('canvas',{state:'hidden'})
 if(errors.length)throw Error(errors.join(','))
 console.log('Cullet QA complete',process.env.VERCEL_GIT_COMMIT_SHA)
}