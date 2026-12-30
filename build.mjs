import fs from 'node:fs'
import {createServer} from 'node:http'
import {build} from 'esbuild'
import chromium from '@sparticuz/chromium'
import {chromium as pw} from 'playwright-core'
import sharp from 'sharp'
const dir='dist/'
fs.mkdirSync(dir,{recursive:true})
const copy=(a,b)=>fs.copyFileSync(a,dir+b)
for(const file of ['index.html','site.css','site.js'])copy(file,file)
for(const [pkg,name,weight] of [['@fontsource-variable/space-grotesk','space-grotesk','wght'],['@fontsource/ibm-plex-mono','ibm-plex-mono','400']]){
 const root='node_modules/'+pkg+'/'
 copy(root+'files/'+name+'-latin-'+weight+'-normal.woff2',name+'.woff2')
 copy(root+'LICENSE',name+'-license.txt')
}
copy('node_modules/three/LICENSE','three-license.txt')
const get=async url=>{
 for(let i=0;i<3;i++){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(45000)})
   if(r.ok)return Buffer.from(await r.arrayBuffer())
  }catch(e){console.warn(e.message)}
 }
 throw Error('Cannot download '+url)
}
const src='https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/boulder_01/boulder_01_1k.gltf'
const data=JSON.parse(await get(src))
for(let [i,b] of data.buffers.entries()){
 if(b.uri.startsWith('data:'))continue
 const addr=new URL(b.uri,src)
 if(addr.origin!==new URL(src).origin)throw Error('unexpected source')
 const bytes=await get(addr)
 if(bytes.length!==b.byteLength)throw Error('truncated model')
 b.uri='mesh'+i+'.bin';fs.writeFileSync(dir+b.uri,bytes)
}
for(const m of data.meshes)for(const p of m.primitives)delete p.material
delete data.materials;delete data.images;delete data.textures
fs.writeFileSync(dir+'boulder.gltf',JSON.stringify(data))
for(const file of ['gallery','cast'])await build({entryPoints:[file+'.js'],outfile:dir+file+'.js',bundle:true,format:'esm',minify:true})
const server=createServer((req,res)=>{
 const f=req.url.slice(1)||'index.html'
 if(!/^[\w.-]+$/.test(f)||!fs.existsSync(dir+f)||!fs.statSync(dir+f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2'})[f.split('.').pop()]||'application/octet-stream')
 fs.createReadStream(dir+f).pipe(res)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port
import {brotliDecompressSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
// Vercel builds do not trigger the Lambda-specific NSS extraction.
const libs='node_modules/@sparticuz/chromium/bin/al2023.tar.br'
if(fs.existsSync(libs)){
 fs.mkdirSync('/tmp/al2023',{recursive:true})
 execFileSync('tar',['-xf','-','-C','/tmp/al2023'],{input:brotliDecompressSync(fs.readFileSync(libs))})
 process.env.LD_LIBRARY_PATH=['/tmp/al2023/lib','/tmp/al2023','/tmp/al2023/al2023/lib',process.env.LD_LIBRARY_PATH].filter(Boolean).join(':')
}
const browser=await pw.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true})
try{
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text().slice(0,180)))
 fs.writeFileSync(dir+'bake.html','<canvas></canvas>')
 await page.goto(base+'/bake.html')
 const [master,lod,chip]=await page.evaluate(async()=> (await import('./cast.js')).cast())
 for(const [file,buf] of [['master',master],['monolith',lod],['chip',chip]])fs.writeFileSync(dir+file+'.glb',Buffer.from(buf,'base64'))
 await page.reload()
 await page.evaluate(async()=>{window.studio=await (await import('./gallery.js')).gallery(document.querySelector('canvas'),true)})
 for(const args of [['hero',1920,1200],['phone',860,980],['macro',1920,1200],['portrait',860,1075],['raw',1280,960],['process',880,960],['fragment',1100,1300],['stratum',1280,960],['fault',1800,820],['spatial',1920,1080],['studio',1100,1260],['last',520,520]]){
  const encoded=await page.evaluate(a=>{window.studio.still(...a);return document.querySelector('canvas').toDataURL().split(',')[1]},args)
  const img=sharp(Buffer.from(encoded,'base64'))
  const stats=await img.stats()
  if(stats.channels[0].stdev<3)throw Error('Flat render: '+args[0])
  await img.webp({quality:93}).toFile(dir+args[0]+'.webp')
  console.log('Rendered',...args)
 }
 for(const f of ['master.glb','chip.glb','bake.html','cast.js','boulder.gltf',...data.buffers.map(b=>b.uri).filter(u=>u.endsWith('.bin'))])fs.unlinkSync(dir+f)
 await page.goto(base)
 await (await import('./check.mjs')).check(page,base)
}finally{await browser.close();server.close()}
