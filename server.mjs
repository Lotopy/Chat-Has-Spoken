import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {Round, demoAnswers, demoQuestion, demoResult} from './round.mjs'
import {connect, summarize} from './providers.mjs'

const env = process.env
const keys = ['TWITCH_CLIENT_ID','TWITCH_USER_TOKEN','TWITCH_USER_ID','OPENAI_API_KEY']
const live = keys.every(k => env[k])
if (!live && keys.some(k => env[k])) console.warn('Incomplete settings. Running offline demo only.')
const terms = (env.BLOCKED_TERMS || '').split(',').map(x => x.trim()).filter(Boolean)
let revision = crypto.randomUUID()
let round = new Round(terms), timer, connection = live ? 'connecting' : 'demo'
function close() {
  clearTimeout(timer)
  void round.close(live ? summarize : () => demoResult)
}
function action(name, url) {
  if (url.searchParams.get('revision') !== revision) throw Error()
  switch (name) {
    case '/start':
      if (live && connection !== 'connected') throw Error()
      round.start(live ? url.searchParams.get('q')?.trim() : demoQuestion, Number(url.searchParams.get('seconds')))
      if (!live) demoAnswers.forEach((answer,i) => round.receive(String(i), '!take ' + answer))
      timer = setTimeout(close, Math.max(0,round.end - Date.now()))
      break
    case '/close':
      if (round.phase !== 'collecting') throw Error()
      close()
      break
    case '/approve': round.approve(); break
    case '/reset':
      clearTimeout(timer)
      round = new Round(terms)
      revision = crypto.randomUUID()
      break
    default: throw Error()
  }
}
const page = readFileSync(new URL('index.html', import.meta.url))
const origin = 'http://127.0.0.1:4317'
createServer((req,res) => {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'")
  const deny = code => { res.writeHead(code); res.end() }
  if (req.headers.host !== '127.0.0.1:4317' || (req.headers.origin && req.headers.origin !== origin)) return deny(403)
  try {
    const url = new URL(req.url, origin), path = url.pathname
    if (req.method === 'GET' && ['/', '/overlay'].includes(path)) {
      res.setHeader('Content-Type','text/html; charset=utf-8')
      return res.end(page)
    }
    res.setHeader('Content-Type','application/json')
    if (req.method === 'GET' && path === '/public') return res.end(JSON.stringify(round.overlay()))
    if (req.headers['x-studio'] !== '1') return deny(403)
    if (req.method === 'POST' && req.headers.origin === origin) action(path,url)
    else if (path !== '/state' || req.method !== 'GET') return deny(404)
    const {phase, end, draft, error, rejected, entries, question} = round
    res.end(JSON.stringify({revision,phase,end,draft,error,rejected,count:entries.size,connection,
      question:question || (live ? '' : demoQuestion)}))
  } catch { deny(400) }
}).listen(4317,'127.0.0.1', () => {
  console.log('Chat Has Spoken | ' + origin + (live ? ' | LIVE' : ' | offline demo'))
  if (live) connect(env, state => {
    connection = state
    if (state === 'disconnected' && round.phase === 'collecting') {
      clearTimeout(timer)
      round.fail('Twitch disconnected. Restart the server.')
    }
  }, (id,message) => round.receive(id,message))
})

