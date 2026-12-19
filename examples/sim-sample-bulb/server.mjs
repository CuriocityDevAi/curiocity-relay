import http from 'node:http'

const PORT = Number(process.env.PORT) || 8099
const SIM_CLOCK = process.env.SIM_CLOCK_MODE === 'tick'

let virtualNow = 0
let bulb = 'off'          // 'off' | 'on' | 'dim'
let onStartedAt = null    // virtual ms when bulb turned on (or re-on from dim)

function now() {
  return SIM_CLOCK ? virtualNow : Date.now()
}

function applyTimers() {
  if (bulb === 'on' && onStartedAt !== null && now() >= onStartedAt + 5000) {
    bulb = 'dim'
  }
  if (bulb === 'dim' && onStartedAt !== null && now() >= onStartedAt + 10000) {
    bulb = 'off'
    onStartedAt = null
  }
}

function getState() {
  applyTimers()
  const dimAt = onStartedAt !== null ? onStartedAt + 5000 : null
  const offAt = onStartedAt !== null ? onStartedAt + 10000 : null
  return { state: bulb, virtualNow: now(), dimAt, offAt }
}

function toggle() {
  applyTimers()
  if (bulb === 'off') {
    bulb = 'on'
    onStartedAt = now()
  } else if (bulb === 'on') {
    bulb = 'off'
    onStartedAt = null
  } else if (bulb === 'dim') {
    bulb = 'on'
    onStartedAt = now()
  }
  applyTimers()
  return getState()
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', c => { raw += c })
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}) }
      catch { reject(new Error('invalid JSON')) }
    })
    req.on('error', reject)
  })
}

function json(res, status, body) {
  const data = JSON.stringify(body)
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' })
  res.end(data)
}

function html(res, filePath) {
  import('node:fs').then(({ readFileSync }) => {
    import('node:path').then(({ dirname, join }) => {
      import('node:url').then(({ fileURLToPath }) => {
        const __dir = dirname(fileURLToPath(import.meta.url))
        try {
          const content = readFileSync(join(__dir, filePath), 'utf8')
          res.writeHead(200, { 'Content-Type': 'text/html' })
          res.end(content)
        } catch {
          res.writeHead(404); res.end('not found')
        }
      })
    })
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const path = url.pathname
  const method = req.method

  if (method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type' })
    res.end(); return
  }

  if (path === '/bulb-ctrl.html' && method === 'GET') { html(res, 'bulb-ctrl.html'); return }
  if (path === '/bulb-log.html' && method === 'GET') { html(res, 'bulb-log.html'); return }

  if (path === '/bulb/state' && method === 'GET') { json(res, 200, getState()); return }

  if (path === '/bulb/toggle' && method === 'POST') { json(res, 200, toggle()); return }

  // 재생기가 묻는 시작 재료 (M1-1219-W). 전구에는 지역 · 통화 · 계산대가 없지만 재생기가 아직 요구해 빈 뜻의 값을 준다.
  if (path === '/__sim/replay-material' && method === 'GET') {
    json(res, 200, { items: [{ name: 'bulb', state: 'off' }], region: { name: 'none', currency_code: 'none' }, registers: [] }); return
  }

  if (path === '/__sim/clock') {
    if (!SIM_CLOCK) { res.writeHead(404); res.end('clock disabled'); return }
    if (method === 'GET') { json(res, 200, { now: virtualNow }); return }
    if (method === 'POST') {
      let body
      try { body = await readBody(req) } catch { json(res, 400, { error: 'bad json' }); return }
      if (body.action === 'advance') {
        virtualNow += Number(body.ms) || 0
        applyTimers()
        json(res, 200, { now: virtualNow }); return
      }
      if (body.action === 'reset') {
        virtualNow = 0
        bulb = 'off'
        onStartedAt = null
        json(res, 200, { now: virtualNow }); return
      }
      json(res, 400, { error: 'unknown action' }); return
    }
  }

  res.writeHead(404); res.end('not found')
})

server.listen(PORT, () => {
  process.stdout.write(`READY ${PORT}\n`)
})

process.on('SIGTERM', () => server.close(() => process.exit(0)))
process.on('SIGINT',  () => server.close(() => process.exit(0)))
