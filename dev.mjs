import { createServer } from 'node:http'
import { watch } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { extname } from 'node:path'

let port = 4173
const host = '127.0.0.1'
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.wav':'audio/wav'}
const publicFile = /^(index\.html|styles\.css|app\.js|services\.js|applause\.wav|assets\/[\w-]+\.svg)$/
const clients = new Set()
const changes = new Set()
let timer
let apiVersion = 0

// Watch directories so that editors can replace files during a save.
for (const dir of ['./', 'assets/', 'api/']) {
  watch(new URL(dir, import.meta.url), (_, filename) => {
    const name = dir === './' ? filename : dir + filename
    if (!publicFile.test(name) && name !== 'api/photos.js') return
    changes.add(name)
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (changes.has('api/photos.js')) apiVersion++
      const action = changes.size === 1 && changes.has('styles.css') ? 'css' : 'reload'
      changes.clear()
      for (const client of clients) client.write('data: ' + action + '\n\n')
    }, 100)
  })
}

// Inject only in local development. Keep the current slideshow when editing CSS.
const liveReload = `<script>
  const updates = new EventSource('/__updates')
  updates.onmessage = event => {
    const link = document.querySelector('link[rel="stylesheet"][href*="styles.css"]')
    if (event.data !== 'css' || !link) return location.reload()
    const next = link.cloneNode()
    next.href = '/styles.css?v=' + Date.now()
    next.onload = () => link.remove()
    next.onerror = () => next.remove()
    link.after(next)
  }
  window.addEventListener('pagehide', () => updates.close())
</script>`

const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://' + host + ':' + port)
    if (url.pathname === '/__updates') {
      res.writeHead(200, {'Content-Type':'text/event-stream','Cache-Control':'no-store'})
      res.write(': connected\n\n')
      clients.add(res)
      res.on('close', () => clients.delete(res))
      return
    }
    if (url.pathname === '/api/photos') {
      const { default: api } = await import('./api/photos.js?v=' + apiVersion)
      const response = await api.fetch(new Request(url,{method:req.method}))
      res.writeHead(response.status,Object.fromEntries(response.headers))
      if (response.body) return Readable.fromWeb(response.body).pipe(res)
      return res.end()
    }
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
    if (!publicFile.test(name)) throw Error()
    const data = await readFile(new URL(name,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(name)]+'; charset=utf-8','Cache-Control':'no-store'})
    res.end(name === 'index.html' ? data.toString().replace('</body>',liveReload + '</body>') : data)
  } catch {
    res.writeHead(404).end()
  }
})
server.on('error',error => {
  if (error.code !== 'EADDRINUSE' || port >= 4183) throw error
  server.listen(++port,host)
})
server.on('listening',()=>console.log('http://' + host + ':' + port))
server.listen(port,host)
