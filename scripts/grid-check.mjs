import {WebSocket} from 'ws'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {request} from 'node:https'
import assert from 'node:assert/strict'
process.env.HELIOS_HOST='127.0.0.1'
process.env.PORT='5296'
process.env.COMOTE_PORT='5297'
const {server,native}=await import('../server.mjs')
server.listen(5296,'127.0.0.1');native.listen(5297,'127.0.0.1')
await Promise.all([once(server,'listening'),once(native,'listening')])
const ca=readFileSync('.apex/cert.pem')
const host='127.0.0.1:5296'
const origin='https://'+host
async function api(path,data){
  return new Promise((resolve,reject)=>{
    const req=request(origin+path,{ca,method:data?'POST':'GET',headers:{origin}},r=>{
      let txt=''
      r.on('data',b=>txt+=b)
      r.on('end',()=>resolve(JSON.parse(txt)))
    })
    req.on('error',reject);req.end(data?JSON.stringify(data):undefined)
  })
}
const sockets=[],keys=[]
const timer=setTimeout(()=>{console.error('timeout');process.exit(1)},26000)
async function socket(url){
 const ws=new WebSocket(url,{ca,origin})
 sockets.push(ws);await once(ws,'open');return ws
}
const next=async s=>JSON.parse((await once(s,'message'))[0])
const send=(s,v)=>s.send(JSON.stringify(v))
try{
 const drivers=[],wheels=[],links=[],panels=[]
 let code
 for(let i=0;i<8;i++){
   const key=randomBytes(12).toString('hex');keys.push(key)
   const pair=await api('/pair.json?key='+key)
   assert.ok(pair.nativeReady&&pair.nativeQR.startsWith('data:image'))
   const room=await api('/lan',{key,op:i?'join':'create',code,name:'SIM'+i,mode:'comote'})
   assert.equal(room.me,i);code=room.code
   const race=await socket('wss://'+host+'/drive')
   send(race,{key,role:'race'})
   assert.equal((await next(race)).online,false)
   drivers.push(race)
   const params=new URL(pair.comote).searchParams
   assert.equal(new URL(params.get('webview')).pathname,'/wheel/'+key)
   panels.push(await socket('ws://127.0.0.1:5297/display/'+key))
   wheels.push(await socket(params.get('ws-url')))
   const lan=await socket('wss://'+host+'/drive')
   send(lan,{role:'lan',key});links.push(lan)
 }
 const first=drivers.map(next)
 wheels.forEach((s,i)=>send(s,{source:'comote',api:'v3',id:'1',gravity:{x:9,y:0},control:{gas:String(i%2),drs:String(+(i===5))}}))
 const frames=await Promise.all(first)
 for(let i=0;i<8;i++)assert.ok(frames[i].source==='comote'&&frames[i].gas===!!(i%2)&&frames[i].drs===(i===5))
 console.log('8 native CoMote streams independently linked via QR settings')
 const reads=panels.map(next)
 drivers.forEach((s,i)=>send(s,{dash:{gear:i+1,v:i*30}}))
 const tel=await Promise.all(reads)
 tel.forEach((v,i)=>assert.equal(v.dash.gear,i+1))
 console.log('Eight independent dashboards received telemetry')
 const steering=drivers.map(next)
 wheels.forEach((s,i)=>send(s,{source:'comote',api:'v3',id:'1',gravity:{x:8,y:i-3.5}}))
 const input=await Promise.all(steering)
 assert.equal(new Set(input.map(v=>v.steer)).size,8)
 const watch=randomBytes(12).toString('hex')
 keys.push(watch)
 const watcher=await api('/lan',{key:watch,op:'watch',code})
 assert.ok(watcher.spectator&&!watcher.host)
 const grid=await api('/lan',{op:'start',key:keys[0]})
 assert.equal(grid.cars.length,8)
 let packet
 for(let i=0;i<100;i++){
   // Drop one active driver's WSS and continue steering over HTTPS.
   if(i===79){links[3].terminate();links[3]=null}
   if(i===91){
     links[3]=await socket('wss://'+host+'/drive')
     send(links[3],{role:'lan',key:keys[3]})
   }
   const response=links.map((s,j)=>s?next(s):api('/lan',{
     op:'drive',key:keys[j],round:1,sequence:i,compact:true,input:input[j]}))
   links.forEach((s,j)=>s&&send(s,{round:1,sequence:i,compact:true,input:input[j]}))
   const previous=packet
   packet=await Promise.all(response)
   assert.ok(packet.every((d,j)=>d.me===j&&d.code===code&&(!previous||
     d.revision>previous[j].revision&&d.clock>=previous[j].clock)))
   await new Promise(done=>setTimeout(done,46))
 }
 assert.ok(packet.every((d,i)=>d.phase==='race'&&d.me===i&&d.cars.length===8))
 assert.ok(packet[0].cars[1].v>packet[0].cars[0].v)
 const view=await api('/lan',{op:'drive',key:watch,compact:true,focus:4})
 assert.ok(view.me===4&&view.cars.length===8&&view.cars[4].gear)
 console.log('Driver 4 continued over HTTPS and reconnected to WSS in the same slot')
 console.log('Live spectator following car 5')
 console.log('8 live race clients in sync',packet.map(d=>d.clock.toFixed(2)),packet[0].cars.map(p=>p.v.toFixed(1)))
}finally{
 await Promise.allSettled(keys.map(key=>api('/lan',{key,op:'leave'})))
 sockets.forEach(s=>s.close())
 clearTimeout(timer);server.close();native.close()
}
