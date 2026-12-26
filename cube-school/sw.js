const prefix='cube-school-'+self.registration.scope+'-'
const version=prefix+'8'
const assets=['./','index.html','style.css','art.js','app.js','photo.js','icons.js',
  'vision.js','live.js','guide.js','lesson.js','method.js','school.js','workshop.js','checkpoint.js','cube.js','solve.js','solver.js','manifest.webmanifest',
  'icon-180.png','icon-192.png','icon-512.png','icon-maskable.png']
const urls=new Set(assets.map(path=>new URL(path,self.registration.scope).href))
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(version).then(cache=>cache.addAll(
    [...urls].map(url=>new Request(url,{cache:'reload'}))
  )).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return
  const url=new URL(e.request.url)
  url.search=''
  if(!urls.has(url.href))return
  e.respondWith(caches.open(version).then(cache=>cache.match(url.href)).then(hit=>hit||fetch(e.request)))
})
