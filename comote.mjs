import {createServer} from 'node:http'
import {WebSocketServer} from 'ws'
import {readFileSync} from 'node:fs'



export function settings(host,port,key,dash=false,publicOrigin){
  const base=publicOrigin||'http://'+host+':'+port
  const endpoint=base.replace(/^http/,'ws')+'/wheel/'+key
  const web=base+'/wheel'+(dash?'/'+key:'')
  return 'comote://settings?id=1&interval=16&ws-url='+endpoint+'&ws-enable=1&webview='+encodeURIComponent(web)
}
const pressed=x=>x===true||x===1||x==='1'
export function decoder(){
  const state={steer:0,gas:false,brake:false,drs:false,start:false}
  let neutral,angle,reverse=false,last=0,gain=1,dead=2
  return (packet,now=Date.now())=>{
    if(packet?.source!=='comote'||packet.api!=='v3')return null
    const g=packet.gravity??packet.accelerometer
    const c=packet.control??packet.controls
    const valid=g&&Number.isFinite(g.x)&&Number.isFinite(g.y)&&Math.hypot(g.x,g.y)>.15
    if(!c&&!valid)return null
    if(now-last>700){
      // Keep the driver's calibration across Wi-Fi gaps, including mid-corner.
      if(now-last>10000)neutral=angle=undefined
      for(const k in state)state[k]=k==='steer'?0:false
    }
    last=now
    if(valid)angle=Math.atan2(g.y,g.x)*180/Math.PI
    if(c){
      for(const [key,out] of Object.entries({buttonA:'gas',buttonB:'brake',gas:'gas',brake:'brake',drs:'drs',start:'start',ers:'ers',pit:'pit',up:'up',down:'down'})){
        if(c[key]!=null)state[out]=pressed(c[key])
      }
      if(Number(c.gain)>=.55&&Number(c.gain)<=1.75)gain=+c.gain
      if(c.dead!=null&&Number(c.dead)>=0&&Number(c.dead)<=8)dead=+c.dead
      if(c.invert!=null)reverse=pressed(c.invert)
      if(pressed(c.center)){neutral=angle;state.steer=0}
    }
    if(valid){
      neutral??=angle
      const delta=(angle-neutral+540)%360-180
      state.steer+=((reverse?-1:1)*Math.sign(delta)*Math.min(1,Math.max(0,Math.abs(delta)-dead)*gain/32)-state.steer)*.55
    }
    return {...state}
  }
}
export function nativeServer(pads,publicOrigin){
  const css=readFileSync(new URL('./src/wheel.css',import.meta.url),'utf8')
  const dash=readFileSync(new URL('./src/pad.js',import.meta.url),'utf8').replace('export function','function')
  const html=readFileSync(new URL('./wheel.html',import.meta.url),'utf8').replace('/*WHEEL_CSS*/',()=>css).replace('/*DASHBOARD*/',()=>dash)
  const server=createServer((req,res)=>{
    if(!/^\/wheel(?:\/[a-f0-9]{24})?$/.test(req.url))return res.writeHead(404).end()
    res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}).end(html)
  })
  const sockets=new WebSocketServer({server,maxPayload:16384,verifyClient:({origin,req})=>
    /^\/(wheel|display)\/[a-f0-9]{24}$/.test(req.url)&&(!publicOrigin||
      (req.url.startsWith('/display/')?origin===publicOrigin:!origin||origin===publicOrigin||origin===publicOrigin.replace(/^https/,'wss')))})
  sockets.on('error',()=>{})
  sockets.on('connection',(socket,req)=>{
    const key=req.url.split('/')[2]
    if(req.url.startsWith('/display/'))return pads.display(key,socket)
    const decode=decoder()
    socket.on('error',()=>socket.terminate())
    socket.on('message',buf=>{
      let frame
      try{frame=decode(JSON.parse(buf))}catch{return}
      if(frame)pads.native(key,socket,frame)
    })
    socket.on('close',()=>pads.release(key,socket))
  })
  return server
}
