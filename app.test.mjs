import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {Round} from './round.mjs'
import {summarize,connect} from './providers.mjs'

test('one eligible response per viewer, opt-in only, bounded input and deadline', () => {
  const r = new Round(['banned'])
  r.start('Next game?', 15)
  for (const m of ['hi','!takeover','!take BANNED','!take https://example.org','!take 555-123-4567','!take ' + 'x'.repeat(241)])
    r.receive('a',m)
  assert.equal(r.rejected,4)
  r.receive('a','!take go')
  r.receive('a','!take stop')
  assert.equal(r.entries.get('a'),'go')
  for(let n=0;n<10000;n++) r.receive(String(n),'!take yes')
  assert.equal(r.entries.size,500)
  r.entries.clear()
  r.end = Date.now()-1
  r.receive('b','!take late')
  assert.equal(r.entries.size,0)
})

test('empty, failed and unsafe drafts stay private', async () => {
  for (const generate of [null, () => Promise.reject(), () => 'bad phrase', () => '']) {
    const r = new Round(['bad phrase'])
    r.start('Next?',5)
    if (generate) r.receive('u','!take more')
    await r.close(generate)
    assert.equal(r.phase,'blocked')
    assert.throws(() => r.approve())
    assert.deepEqual(r.overlay(),{})
  }
})

test('mock OpenAI output needs explicit moderation clearance', async () => {
  for (const flagged of [true,undefined,false]) {
    const mock = async url => ({ok:true,json:async () => url.endsWith('/responses') ?
      {status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Again!'}]}]} :
      {results:[{flagged}]}})
    const result = summarize('Next?',['again'],{},mock)
    if (flagged === false) assert.equal(await result,'Again!')
    else await assert.rejects(result)
  }
})

test('mock Twitch subscription, delivery and shutdown', async () => {
  let socket
  class FakeSocket { constructor(){socket=this} close(){} }
  const states = [], messages = []
  const stop = connect({TWITCH_USER_ID:'42'}, s=>states.push(s), (...args)=>messages.push(args),
    FakeSocket,async (_,options) => {
      assert.equal(JSON.parse(options.body).transport.session_id,'abc')
      return {status:202}
    })
  const send = (message_type,payload) => socket.onmessage({data:JSON.stringify({metadata:{message_type},payload})})
  await send('session_welcome',{session:{id:'abc'}})
  await send('notification',{subscription:{type:'channel.chat.message'},event:{chatter_user_id:'1',message:{text:'!take wow'}}})
  stop()
  assert.deepEqual(states,['connected','disconnected'])
  assert.deepEqual(messages,[['1','!take wow']])
})

test('offline HTTP demo keeps drafts private and invalidates stale approvals', async t => {
  const origin = 'http://127.0.0.1:4317'
  const child = spawn(process.execPath,['server.mjs'],{env:{...process.env,TWITCH_CLIENT_ID:'',OPENAI_API_KEY:''}})
  t.after(()=>child.kill())
  await new Promise((resolve,reject) => {
    child.stdout.once('data',resolve)
    child.once('exit',()=>reject(Error('Demo failed to start. Is port 4317 busy?')))
  })
  const headers = {origin,'X-Studio':'1'}
  const get = async path => (await fetch(origin+path,{headers})).json()
  const rev = (await get('/state')).revision
  const post = path => fetch(origin+path+'?seconds=5&revision='+rev,{method:'POST',headers})
  assert.equal((await fetch(origin+'/approve',{method:'POST'})).status,403)
  assert.equal((await (await post('/start')).json()).count,8)
  await post('/close')
  await wait(25)
  assert.equal((await get('/state')).phase,'review')
  assert.deepEqual(await get('/public'),{})
  await post('/approve')
  assert.equal((await get('/public')).count,8)
  await post('/reset')
  assert.deepEqual(await get('/public'),{})
  assert.equal((await post('/start')).status,400)
})
