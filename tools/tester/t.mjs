// One tester action: node tools/tester/t.mjs <command> [args...]   (server.mjs must be running)
import http from 'http'
const [cmd, ...args] = process.argv.slice(2)
const port = Number(process.env.TESTER_PORT || 7788)
const req = http.request({ host: '127.0.0.1', port, method: 'POST', path: '/' }, (res) => {
  let b = ''
  res.on('data', (c) => (b += c))
  res.on('end', () => { const r = JSON.parse(b); console.log(r.error ? 'ERROR: ' + r.error : r.out) })
})
req.on('error', (e) => console.log('driver not running? ' + e.message))
req.end(JSON.stringify({ cmd, args }))
