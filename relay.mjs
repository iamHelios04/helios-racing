import {WebSocketServer} from 'ws'
import {rooms,controls,validKey} from './rooms.mjs'
import {controlTimeout} from './src/motion.js'

export function relay(server,publicOrigin){
  const expectedOrigin=req=>publicOrigin||'https://'+req.headers.host
  const transport=publicOrigin?{noServer:true}:{server}
  const wss=new WebSocketServer({...transport,path:'/drive',maxPayload:2048,
    verifyClient:({origin,req})=>origin===expectedOrigin(req)})
  wss.on('error',error=>console.error('Controller relay',error.message))
  const lanes=new Map(),races=rooms()
  function lane(key){
    if(!lanes.has(key))lanes.set(key,{viewers:new Set(),state:{online:false},last:0})
    return lanes.get(key)
  }
  function send(peer,data){
    if(peer.readyState===1&&peer.bufferedAmount<24576)peer.send(JSON.stringify(data))
  }
  function broadcast(slot,state){
    slot.state=state;slot.last=Date.now()
    for(const viewer of slot.viewers)send(viewer,state)
  }
  function display(key,socket){
    const slot=lane(key)
    slot.panel?.close(4001,'Wheel replaced')
    slot.panel=socket
    socket.on('error',()=>socket.terminate())
    socket.on('close',()=>{
      if(slot.panel!==socket)return
      slot.panel=null
      if(socket.lastTouch&&!slot.pad?.phone)broadcast(slot,{online:false})
    })
    socket.on('message',raw=>{
      if(slot.panel!==socket||slot.pad?.phone)return
      let data
      try{data=JSON.parse(raw)}catch{return}
      if(!data?.touch||typeof data.touch!=='object')return
      const now=Date.now(),input=controls(data.touch)
      socket.lastTouch=now
      // Older WebViews supply tilt only through the native socket.
      const hasTilt=now-slot.tiltAt<controlTimeout('comote')
      if(!Number.isFinite(data.touch.steer))input.steer=hasTilt?slot.tilt:0
      broadcast(slot,{online:true,source:'comote',...input})
      if(!socket.ack||now-socket.ack>=500){
        socket.ack=now
        send(socket,{linked:slot.viewers.size>0,tilt:hasTilt?slot.tilt:null})
      }
    })
  }
  function select(slot,socket){
    const old=slot.pad
    slot.pad=socket
    if(socket.phone)slot.panel?.close(4001,'Controller replaced')
    if(old&&old!==socket)old.close(4001,'Controller replaced')
  }
  function release(key,socket){
    const slot=lanes.get(key)
    if(slot?.pad===socket){
      slot.pad=null
      slot.tiltAt=0
      if(!direct(slot))broadcast(slot,{online:false})
    }
  }
  const direct=slot=>Date.now()-slot.panel?.lastTouch<controlTimeout('comote')
  function native(key,socket,frame){
    if(socket.readyState!==1)return
    const slot=lane(key)
    if(slot.pad!==socket)select(slot,socket)
    slot.tilt=frame.steer
    slot.tiltAt=Date.now()
    // Consume the newest angle on the next WebView tick. Never replay a
    // backlog of native sensor frames over a direct pedal press or release.
    if(direct(slot))return
    broadcast(slot,{online:true,source:'comote',...frame})
  }
  const state=slot=>Date.now()-slot.last<controlTimeout(slot.state.source)?slot.state:{online:false}
  wss.on('connection',socket=>{
    let slot,key,role
    socket.on('error',()=>socket.terminate())
    socket.on('message',raw=>{
      let data
      try{data=JSON.parse(raw)}catch{return}
      if(!data||typeof data!=='object')return
      if(!role){
        if(!['race','pad','lan'].includes(data.role))return
        role=data.role
        key=data.key??''
        if(key!==''&&!validKey(key))return socket.close(4003)
        if(role==='lan')return
        slot=lane(key)
        if(role==='pad'){
          socket.phone=true
          select(slot,socket)
          broadcast(slot,{online:true,source:'phone'})
        }else{
          slot.viewers.add(socket)
          send(socket,state(slot))
        }
      }else if(data.ping===true){
        send(socket,{pong:true})
      }else if(role==='lan'){
        const result=handle({...data,op:'drive',key})
        if(Number.isFinite(data.echo))result.echo=data.echo
        send(socket,result)
      }else if(role==='race'&&slot?.viewers.has(socket)&&data.dash&&typeof data.dash==='object'){
        if(slot.pad?.phone)send(slot.pad,{dash:data.dash})
        if(slot.panel)send(slot.panel,{dash:data.dash})
      }else if(slot?.pad===socket&&Number.isFinite(data.steer)){
        broadcast(slot,{online:true,source:'phone',echo:Number.isFinite(data.echo)?data.echo:undefined,...controls(data)})
      }
    })
    socket.on('close',()=>{slot?.viewers.delete(socket);release(key,socket)})
  })
  // Sleep between races. One clock serves all active rooms.
  let sim
  function handle(data){
    const result=races.handle(data)
    if(!sim&&result.phase==='lights'){
      let next=performance.now()
      sim=setInterval(()=>{
        const time=performance.now()
        next=Math.max(next,time-250)
        while(next+1000/120<=time){
          if(!races.tick(1/120)){clearInterval(sim);sim=null;break}
          next+=1000/120
        }
      },8).unref()
    }
    return result
  }
  const timer=setInterval(()=>{
    races.clean()
    for(const [key,slot] of lanes){
      if(!slot.viewers.size&&!slot.pad&&!slot.panel&&Date.now()-slot.last>30000)lanes.delete(key)
    }
    for(const peer of wss.clients){
      if(peer.readyState!==1)continue
      if(peer.waiting)peer.terminate()
      else {peer.waiting=true;peer.once('pong',()=>peer.waiting=false);peer.ping()}
    }
  },5000).unref()
  wss.on('close',()=>{clearInterval(timer);clearInterval(sim)})
  function http(req,res){
    const url=new URL(req.url,'https://localhost')
    const key=url.searchParams.get('key')||''
    if(key&&!validKey(key))return res.writeHead(400).end()
    const lan=url.pathname==='/lan'
    const json=data=>res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify(data))
    if(!lan&&req.method==='GET')return json(state(lane(key)))
    if(req.method!=='POST'||req.headers.origin!==expectedOrigin(req))return res.writeHead(403).end()
    let raw=''
    req.on('data',chunk=>{raw+=chunk;if(raw.length>2048)req.destroy()})
    req.on('end',()=>{
      let data
      try{data=JSON.parse(raw)}catch{return res.writeHead(400).end()}
      if(lan)return json(handle(data))
      const slot=lane(key)
      if((slot.pad||slot.panel)&&state(slot).online)return res.writeHead(409).end()
      if(!Number.isFinite(data?.steer))return res.writeHead(400).end()
      broadcast(slot,{online:true,source:'phone',echo:Number.isFinite(data.echo)?data.echo:undefined,...controls(data)})
      res.writeHead(204).end()
    })
  }
  return {wss,http,native,release,display}
}
