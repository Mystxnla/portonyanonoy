import { defineConfig } from 'vite'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Local review only. Neither the PMX package nor its skinned conversion goes into dist.
const rain = fileURLToPath(new URL('./Evelyn_MMD/rain.glb', import.meta.url))
const studio = fileURLToPath(new URL('./Evelyn_MMD/studio-face.glb', import.meta.url))
function localModel(server) {
  const files = new Map(['sip.mp4','idle.mp4','reading.mp4','reaction.mp4','tea-release.mp4','status.json'].map(name =>
    [name, fileURLToPath(new URL('./renders/rain-master/'+name, import.meta.url))]))
  files.set('progress.html',fileURLToPath(new URL('./renders/rain-status.html',import.meta.url)))
  files.set('coffee.mp4',fileURLToPath(new URL('./renders/Evelyn-Rain-328.mp4',import.meta.url)))
  for (const frame of [0,500,890,992]) {
    files.set(frame+'.png', fileURLToPath(new URL('./renders/rain'+frame+'.png', import.meta.url)))
  }
  server.middlewares.use('/__cafe/rain', (req,res) => {
    const file=files.get(req.url.slice(1).split('?')[0])
    if(!['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
       !file || !existsSync(file))return res.writeHead(404).end()
    const size=statSync(file).size
    const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.mp4')?'video/mp4':file.endsWith('.png')?'image/png':'application/json'
    res.setHeader('Content-Type',type)
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Accept-Ranges','bytes')
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
    const start=range?Number(range[1]):0
    const end=range?.[2]?Math.min(size-1,Number(range[2])):size-1
    if(start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
    if(range){
      res.statusCode=206
      res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
    }
    res.setHeader('Content-Length',end-start+1)
    if(req.method==='HEAD')return res.end()
    createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
  })
  server.middlewares.use('/__cafe/model.glb', (req, res) => {
    const model = existsSync(rain) ? rain : studio
    if (!['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || !existsSync(model)) {
      res.writeHead(404).end()
      return
    }
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Type', 'model/gltf-binary')
    createReadStream(model).on('error', () => res.destroy()).pipe(res)
  })
}
export default defineConfig({
  server: { watch:{ignored:['**/renders/rain-master/**','**/renders/rain-*.log']}, fs: { deny: [
    '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml',
    '**/.git/**', '**/Evelyn_MMD/**', '**/renders/**'
  ] } },
  plugins: [{
    name: 'local-cafe',
    configureServer: localModel
  }]
})
