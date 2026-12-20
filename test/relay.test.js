import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Duplex} from 'node:stream'
import {once} from 'node:events'
import {request} from 'node:https'
import {connect} from 'node:tls'
import {readFileSync} from 'node:fs'
import {WebSocket} from 'ws'
import {runInNewContext} from 'node:vm'
import {server,wss,native,checkGame} from '../server.mjs'
import {car,drive} from '../src/car.js'

// Exercise real TLS and WebSocket framing without opening a listening port.
const cert=readFileSync('.apex/cert.pem')
function wire(listener){
  function pipe(){
    return new Duplex({read(){},write(chunk,enc,done){this.other.push(Buffer.from(chunk));done()},final(done){this.other.push(null);done()}})
  }
  const a=pipe(),b=pipe()
  a.other=b;b.other=a
  listener.emit('connection',b)
  return a
}
function createConnection(){
  const a=wire(server)
  return connect({socket:a,servername:'localhost',ca:cert})
}

test('native QR loads a private wheel, relays tilt and updates its live instruments',{timeout:8000},async t=>{
  const key='0'.repeat(24)
  const pair=JSON.parse((await get('/pair.json?key='+key)).body)
  const params=new URL(pair.comote).searchParams
  const page=new URL(params.get('webview'))
  assert.equal(page.pathname,'/wheel/'+key)
  let html
  native.emit('request',{url:page.pathname},{writeHead(status){assert.equal(status,200);return this},end(data){html=data}})
  assert.ok(html.includes('id="rpmNow"'))
  const els={},timers=[]
  let panel
  const wheelSocket=url=>new WebSocket(url,{createConnection:()=>wire(native)})
  const game=new WebSocket('wss://localhost:5173/drive',{origin:'https://localhost:5173',createConnection})
  const stream=wheelSocket(params.get('ws-url'))
  t.after(()=>{for(const ws of [panel,stream,game])ws?.terminate()})
  const ready=Promise.all([once(game,'open'),once(stream,'open')])
  await ready
  const send=(ws,data)=>ws.send(JSON.stringify(data))
  const next=async()=>JSON.parse((await once(game,'message'))[0])
  send(game,{role:'race',key})
  assert.equal((await next()).online,false)
  for(const y of [0,4]){
    send(stream,{source:'comote',api:'v3',gravity:{x:9,y},control:{gas:1}})
    const frame=await next()
    assert.equal(frame.gas,true)
    assert.equal(frame.steer>0,y>0)
  }
  const listeners={}
  let tick
  runInNewContext(html.match(/<script>([\s\S]+)<\/script>/)[1],{
    location:page,performance,window:{innerHeight:390,innerWidth:844,addEventListener(name,fn){listeners[name]=fn}},
    document:{getElementById(id){
      assert.ok(html.includes('id="'+id+'"'),id)
      return els[id]??={style:{},classList:{toggle(){},add(){},remove(){}},getBoundingClientRect:()=>({left:100,width:200})}
    }},
    setTimeout(fn){timers.push(fn)},clearTimeout(){},setInterval(fn){tick=fn},
    WebSocket:class {constructor(url){panel=wheelSocket(url);return panel}}
  })
  const ack=once(panel,'message')
  const initial=await next()
  await ack
  assert.equal(initial.gas,false)
  assert.ok(initial.steer>0)
  assert.match(els.status.textContent,/LINKED/)
  const press=async(id,pointerId,clientX)=>{
    const frame=next()
    els[id].onpointerdown({pointerId,clientX})
    return frame
  }
  const release=async(id,pointerId)=>{
    const frame=next()
    els[id].onpointerup({pointerId})
    return frame
  }
  assert.ok((await press('gas',1)).gas)
  const turn=await press('wheel',2,120)
  assert.ok(turn.gas&&turn.steer<-.7)
  assert.ok((await press('up',3)).up)
  assert.equal((await release('up',3)).up,false)
  const released=await release('wheel',2)
  assert.ok(released.gas&&released.steer>0)
  listeners.comote({detail:{gravity:{x:9,y:0}}})
  listeners.comote({detail:{gravity:{x:9,y:-5}}})
  const fresh=next();tick()
  assert.ok((await fresh).steer<-.3)
  const centered=next();els.center.onclick()
  assert.equal((await centered).steer,0)
  assert.equal((await release('gas',1)).gas,false)
  assert.ok((await press('brake',4)).brake)
  const lost=next();els.brake.onlostpointercapture({pointerId:4})
  assert.equal((await lost).brake,false)
  for(const gear of [4,5]){
    const packet=once(panel,'message')
    send(game,{dash:{gear,v:182,rpm:gear===4?14160:12300,wear:13,battery:87}})
    await packet
    assert.equal(els.gearNow.textContent,gear)
    assert.equal(els.km.textContent,'182 KM/H')
    assert.equal(els.rpmNow.textContent,gear===4?'14160 RPM':'12300 RPM')
    assert.equal(els.shift.textContent,gear===4?'SHIFT ↑':'GEAR')
  }
  timers.at(-1)()
  assert.equal(els.km.textContent,'0 KM/H')
  const replaced=once(panel,'close')
  const replacement=wheelSocket('ws://localhost:5174/display/'+key)
  t.after(()=>replacement.terminate())
  await once(replacement,'open')
  assert.equal((await replaced)[0],4001)
  assert.equal(els.status.textContent,'REPLACED')
  const pedal=next()
  send(replacement,{touch:{gas:true,steer:2}})
  const response=await pedal
  assert.ok(response.gas&&response.steer===1)
  const offline=next()
  replacement.close()
  assert.equal((await offline).online,false)
})

test('wheel to race over TLS, drive, brake and disconnect',{timeout:10000},async t=>{
  t.after(()=>{for(const client of wss.clients)client.terminate();wss.close()})
  async function client(role){
    const socket=new WebSocket('wss://localhost:5173/drive',{
      origin:'https://localhost:5173',createConnection
    })
    await once(socket,'open')
    socket.send(JSON.stringify({role}))
    return socket
  }
  const race=await client('race')
  const next=async()=>JSON.parse((await once(race,'message'))[0])
  assert.equal((await next()).online,false)
  const pad=await client('pad')
  assert.equal((await next()).online,true)
  const heartbeat=once(pad,'message')
  pad.send(JSON.stringify({ping:true}))
  assert.deepEqual(JSON.parse((await heartbeat)[0]),{pong:true})
  const p=car()
  async function simulate(input){
    pad.send(JSON.stringify(input))
    const data=await next()
    for(let i=0;i<120;i++)drive(p,data,1/120)
  }
  await simulate({gas:true,steer:.65})
  assert.ok(p.v>5 && p.d>0)
  const speed=p.v
  await simulate({steer:0,brake:true})
  assert.ok(p.v<speed)
  const closed=once(pad,'close');pad.close()
  assert.equal((await next()).online,false)
  await closed; const done=once(race,'close');race.close();await done
})

function get(path,data,origin='https://localhost:5173'){
  return new Promise((resolve,reject)=>{
    const req=request({hostname:'localhost',port:5173,method:data?'POST':'GET',headers:{origin,connection:'close'},path,createConnection},res=>{
      let body=''
      res.on('data',chunk=>body+=chunk)
      res.on('end',()=>resolve({status:res.statusCode,body}))
    })
    req.on('error',reject)
    req.end(data?JSON.stringify(data):undefined)
  })
}
test('packaged HTTPS pages and phone URL',{timeout:10000},async()=>{
  await checkGame('localhost',createConnection)
  const pair=JSON.parse((await get('/pair.json')).body)
  assert.match(pair.link,/^https:\/\/[0-9.]+:\d+\/controller\.html$/)
  assert.ok(pair.qr.startsWith('data:image/png;base64,'))
  for(const page of ['/','/controller.html']){
    const {status,body}=await get(page)
    assert.equal(status,200)
    const src=body.match(/src="(\/assets\/[^"]+\.js)"/)[1]
    const js=await get(src)
    assert.equal(js.status,200)
    assert.ok(js.body.length>1000)
  }
  assert.equal((await get('/.apex/key.pem')).status,404)
})
test('HTTPS pedal fallback without WebSocket',{timeout:10000},async()=>{
  assert.equal((await get('/input',{gas:true,steer:.35},'https://example.com')).status,403)
  assert.equal((await get('/input',{gas:true,steer:.35})).status,204)
  const p=JSON.parse((await get('/input')).body)
  assert.ok(p.online&&p.gas&&p.steer===.35)
  assert.equal((await get('/input',{brake:true,steer:-2})).status,204)
  const b=JSON.parse((await get('/input')).body)
  assert.ok(b.online&&!b.gas&&b.brake&&b.steer===-1)
})
