import {Race,colors,time} from './race.js'
import {corner,zone} from './track.js'
import {circuits} from './circuits.js'
import {get,put} from './season.js'
import {ease} from './car.js'
const $=id=>document.getElementById(id)
const names={keyboard:'Keyboard',phone:'Phone gyro',comote:'CoMote'}
export function driverKey(){
  const bytes=crypto.getRandomValues(new Uint8Array(12))
  let key=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
  try{
    if(performance.getEntriesByType('navigation')[0]?.type==='reload')key=sessionStorage.apexDriver||key
    sessionStorage.apexDriver=key
  }catch{}
  return key
}

// HTTPS replies can arrive after a newer WebSocket packet, including a lobby reset.
export function stale(current,data){
  return current && (current.code!==data.code || data.round<current.round ||
    (Number.isFinite(current.revision)&&data.revision<=current.revision))
}
export function socketHealth(now,opened,ack,racing){
  const silence=now-(ack||opened)
  return {fallback:!ack||silence>(racing?155:710),expired:silence>1600}
}

// Server owns physics and rankings. Between snapshots only project the visible
// cars forward a fraction of a second, with smoothing for arrival jitter.
export class SharedRace extends Race{
  constructor(data){
    super({},false,{...data.settings,mode:'Quick'})
    this.spectator=data.spectator
    this.lan=true
    this.round=data.round
    this.code=data.code
    this.clock=-3.5
    this.cars=[]
    this.receive(data)
    this.events.push('beep')
  }
  receive(data){
    const prev=this.p,lights=this.lights
    this.packet=data
    this.received=performance.now()
    const me=data.cars[data.me]
    if(prev.id!==me.id){this.until=0;this.radio=''}
    if(this.spectator&&prev.id!==me.id)this.cars=[]
    if(!this.cars.length)this.cars=data.cars.map(p=>({...p}))
    if(this.clock<0&&data.clock>=0){
      this.events.push('go');this.say('Green flag. Go, go, go!')
    }
    this.clock=Math.max(this.clock,data.clock)
    if(this.lights&&this.lights!==lights)this.events.push('beep')
    if(prev.gear!==me.gear)this.events.push('shift')
    if(prev.hit<=0&&me.hit>0)this.events.push('hit')
    if(me.wet<.48&&!zone(prev.s)&&zone(me.s))this.say('DRS available. Hold to deploy.')
    for(let i=0;i<this.cars.length;i++){
      const p=this.cars[i],{s,d,yaw}=p
      Object.assign(p,data.cars[i],{s,d,yaw})
    }
    this.p=this.cars[data.me]
    this.phase=data.phase
    if(!me.finished&&me.best&&me.best<this.best&&prev.id===me.id)this.fastestUntil=data.clock+3
    this.lap=me.lap;this.splits=me.splits
    this.lapStart=me.lapStart;this.best=me.best??Infinity
    this.next=corner(me.s)
    this.positions()
    if(me.finished||me.dnf){
      this.radio=me.dnf?'Retired. Waiting for the field.':'Chequered flag! Waiting for the field.'
      this.until=Infinity
    }
  }
  advance(now,dt){
    const age=Math.max(0,Math.min(.10,(now-this.received)/1000))
    const projected=this.packet.clock+age
    this.clock=Math.max(this.clock,this.packet.phase==='lights'?Math.min(-.0001,projected):projected)
    // Stop predicting when the stream stalls, even if the last velocity was high.
    this.cars.forEach((p,i)=>{
      const target=this.packet.cars[i]
      const moving=!target.finished&&!target.dnf
      const s=target.s+(moving?age*target.v:0)
      p.s=age>=.1||!moving||Math.abs(s-p.s)>12?s:ease(p.s+p.v*dt,s,16,dt)
      p.d=ease(p.d,target.d,36,dt)
      p.yaw=ease(p.yaw,target.yaw,30,dt)
    })
  }
}
export function createLAN(key,read,mode,onState,notify,profile=()=>({}),hosted=false){
  let current=null,socket,busy=false,last=0,attempt=0,polling=false,lastSync=0
  let roster='',syncTimer
  let opened=0,ack=0,transport='HTTPS',lastNotice=0
  let ping=0,focus=0,lastRoom='',autoFollow=true
  const dialog=$('lobby')
  function hostInfo(){
    $('hostInfo').textContent=circuits[0].name+'  •  '+$('lanLaps').value+' laps  •  '+$('lanWeather').value
  }
  $('hostOptions').onchange=hostInfo
  $('watch').onclick=()=>command('watch')
  $('inviteQR').onclick=()=>{
    $('inviteImage').src='/invite.svg?code='+current.code
    $('inviteSheet').showModal()
  }
  $('hideInvite').onclick=()=>$('inviteSheet').close()
  function open(){
    if(!dialog.open)dialog.showModal()
    $('entry').hidden=!!current
    $('grid').hidden=!current
    $('lobbyError').textContent=''
    $('back').textContent=current?'Leave room':'Back'
    $('panelTitle').textContent=current?'Starting grid':hosted?'Room race':'LAN race'
    $('wheelChoice').value=mode()
    if(!current){
      const p=profile()
      $('lanLaps').value=p.laps||3
      $('lanWeather').value=p.weather||'Clear';$('stand').checked=!!p.standing
      $('squads').checked=p.mode==='Team Battle'
      hostInfo();$('nickname').focus()
    }
  }
  function receive(data){
    if(data.error){$('lobbyError').textContent=data.error;notify(data.error);return}
    if(data.left){
      try{sessionStorage.removeItem('heliosRoom')}catch{}
      if(current&&!busy)notify('Room closed or session expired. Rejoin from LAN Race.')
      current=null;roster='';attempt=lastSync=ack=ping=0;transport='HTTPS'
      clearInterval(syncTimer);syncTimer=null
      socket?.close();socket=null;dialog.close()
      if($('inviteSheet').open)$('inviteSheet').close()
      focus=0;autoFollow=true;lastRoom='' 
      onState(null);return
    }
    if(stale(current,data))return
    const entering=!current||data.phase!==current.phase||data.round!==current.round
    const hostChanged=current?.host!==data.host||current?.votes!==data.votes
    current=data
    last=performance.now()
    if(entering){
      try{sessionStorage.heliosRoom=data.code}catch{}
      clearInterval(syncTimer)
      syncTimer=setInterval(sync,data.phase==='race'||data.phase==='lights'?33:300)
      lastSync=0
    }
    if(!entering&&!hostChanged&&data.phase==='results')return
    if(data.spectator&&autoFollow&&data.phase==='race'){
      const running=data.cars.filter(q=>!q.finished&&!q.dnf).sort((a,b)=>b.s-a.s)
      const index=Math.floor(Math.max(0,data.clock)/9)
      if(running.length)focus=running[index%Math.min(3,running.length)].id
    }
    if(data.phase==='results'&&lastRoom!==data.code+data.round&&!data.spectator){
      lastRoom=data.code+data.round
      const p=data.cars[data.me]
      put('mumbai-history',[{name:p.name,place:[...data.cars].sort((a,b)=>(a.finished??Infinity)-(b.finished??Infinity)||b.s-a.s).indexOf(p)+1,
        time:p.finished,track:data.settings.track,mode:'LAN'},...get('mumbai-history',[])].slice(0,24))
    }
    if(data.phase==='lobby'){
      const status=transport+' · '+(ping?ping+' ms':'Connected')
      if($('netStatus').textContent!==status)$('netStatus').textContent=status
      if($('lobbyError').textContent.includes('Retrying'))$('lobbyError').textContent=''
      if(entering)open()
      const list=JSON.stringify(data.players)+data.me+data.code
      if(list!==roster||entering){
        roster=list
        $('roomCode').textContent=data.code
        $('population').textContent=data.players.length+' / 8'
        const o=data.settings
        $('roomInfo').textContent=circuits[o.track].name+' • '+o.weather+' • '+o.laps+' laps'+(o.fill?' • AI grid':'')+(o.teams?' • Teams':'')
        const waiting=data.players.length<2&&!o.fill||data.players.some(p=>!p.online||o.ready&&!p.ready&&!p.host)
        $('gridStart').disabled=data.spectator||data.host&&waiting
        $('gridStart').textContent=data.spectator?'WAITING FOR START':!data.host?data.players[data.me].ready?'READY　✓　 /　 UNREADY':'I AM READY　→':waiting?'WAITING FOR DRIVERS':'START RACE　→'
        $('drivers').replaceChildren(...data.players.map((p,i)=>{
          const row=document.createElement('li'),name=document.createElement('strong'),badge=document.createElement('span')
          name.textContent='#'+p.number+' '+p.name+(!data.spectator&&i===data.me?'  •  YOU':'')
          badge.textContent=p.online?(p.host?'HOST / ':p.ready?'✓ ':'')+names[p.mode]+(p.score?' • '+p.score:''):'Reconnecting'
          row.style.setProperty('--paint','#'+(o.teams?(p.team?0x22cbef:0xff401c):p.paint??colors[i]).toString(16).padStart(6,'0'))
          row.append(name,badge);return row
        }))
      }
    }else{
      if($('inviteSheet').open)$('inviteSheet').close()
      if($('pairLarge').open)$('pairLarge').close()
      if(dialog.open)dialog.close()
    }
    onState(data,entering)
  }
  function payload(){
    if(current?.spectator)return {compact:true,focus}
    if(current?.phase!=='race'&&current?.phase!=='lights')return {compact:true,mode:mode()}
    // The paired socket already identifies this driver's session.
    const {gas,brake,drs,steer,ers,pit,up,down}=document.hidden?{}:read()
    return {compact:true,round:current.round,sequence:performance.timeOrigin+performance.now(),input:{gas,brake,drs,steer,ers,pit,up,down}}
  }
  async function request(op,extra={}){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),op==='drive'?700:2500)
    try{
      const res=await fetch('/lan',{method:'POST',cache:'no-store',body:JSON.stringify({...payload(),op,key,...extra}),signal:ctl.signal})
      if(!res.ok)throw Error()
      return await res.json()
    }finally{clearTimeout(timer)}
  }
  async function command(op){
    if(busy)return
    restoring=false;busy=true
    $('lobbyError').textContent=''
    try{
      const extra={code:$('joinCode').value,name:$('nickname').value}
      if(op==='join'||op==='create')extra.driver={...profile(),team:+$('team').value}
      if(op==='create')extra.settings={track:0,weather:$('lanWeather').value,laps:+$('lanLaps').value,light:profile().light,
        fill:$('fill').checked,teams:$('squads').checked,standing:$('stand').checked,damage:profile().damage,ready:true}
      const data=await request(op,extra)
      receive(data)
    }catch{
      if(op==='leave'){
        receive({left:true});notify('Left offline. The old slot expires after 30 seconds.')
        return
      }
      $('lobbyError').textContent='Host unreachable. Check Wi-Fi and retry.'
      notify('Check the host connection')
    }finally{busy=false}
  }
  function connect(){
    attempt=performance.now()
    try{socket=new WebSocket('wss://'+location.host+'/drive')}catch{return}
    const s=socket
    ack=0;opened=attempt
    s.onopen=()=>{
      if(s!==socket)return s.close()
      opened=performance.now()
      s.send(JSON.stringify({role:'lan',key}))
      lastSync=0;sync()
    }
    s.onmessage=e=>{
      if(s!==socket)return
      ack=performance.now();transport='WSS'
      const data=JSON.parse(e.data)
      if(Number.isFinite(data.echo))ping=Math.round(performance.now()-data.echo)
      if(!busy&&s===socket&&current&&(!data.code||data.code===current.code)&&(!data.code||data.round>=current.round))receive(data)
    }
    s.onclose=()=>{if(socket===s)socket=null}
  }
  async function sync(){
    if(!current||busy)return
    const now=performance.now()
    const racing=['race','lights'].includes(current.phase)
    if(now-lastSync<(racing?24:265))return
    lastSync=now
    if(!socket&&(!attempt||now-attempt>5000))connect()
    if(socket){
      const health=socketHealth(now,opened,ack,racing)
      if(health.expired){
        const dead=socket;socket=null;dead.close()
      }else if(socket.readyState===1&&socket.bufferedAmount<2048){
        socket.send(JSON.stringify({...payload(),echo:now}))
        if(!health.fallback)return
      }
    }
    if(now-last>2000){
      if(dialog.open)$('lobbyError').textContent='Connection lost. Retrying…'
      else if(!document.hidden&&now-lastNotice>2200){lastNotice=now;notify('RECONNECTING')}
    }
    if(polling)return
    polling=true
    const before=last
    try{
      const data=await request('drive')
      if(current&&!busy&&before===last){
        ping=Math.round(performance.now()-now);transport='HTTPS';receive(data)
      }
    }catch{}finally{polling=false}
  }
  $('lan').onclick=open
  $('copyRoom').onclick=async()=>{
    if(!current)return
    if(!$('lanURL').textContent&&['localhost','127.0.0.1'].includes(location.hostname)){
      $('lobbyError').textContent='Waiting for the Wi-Fi address. Try Copy again shortly.'
      return
    }
    const url=new URL($('lanURL').textContent||location.origin)
    url.searchParams.set('join',current.code)
    try{
      await navigator.clipboard.writeText(url.href)
      $('copyRoom').textContent='Copied!'
      setTimeout(()=>$('copyRoom').textContent='Copy invite link',1800)
    }catch{
      $('lanURL').textContent=url.href
      const range=document.createRange()
      range.selectNodeContents($('lanURL'))
      const selection=window.getSelection()
      selection.removeAllRanges();selection.addRange(range)
      $('lobbyError').textContent='Select Copy to share the highlighted link.'
    }
  }
  const invite=new URLSearchParams(location.search).get('join')?.toUpperCase()
  if(/^[A-Z0-9]{5}$/.test(invite||'')){
    $('joinCode').value=invite
    $('invitation').textContent='Invited to room '+invite+' · choose your name and press Join'
    $('invitation').hidden=false
    open()
    history.replaceState(null,'',location.pathname)
  }
  $('host').onclick=()=>command('create')
  $('join').onclick=()=>command('join')
  $('joinCode').oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
  $('joinCode').onkeydown=e=>{if(e.key==='Enter')command('join')}
  $('gridStart').onclick=()=>command(current.host?'start':'ready')
  $('back').onclick=()=>current?command('leave'):dialog.close()
  dialog.oncancel=e=>{if(current)e.preventDefault()}
  // Keep a driver's slot on reload, even if the first request loses Wi-Fi.
  let restoring=false
  async function restore(until){
    if(!restoring||current||document.body.dataset.phase!=='menu')return
    try{
      const data=await request('sync')
      if(restoring&&!current&&!busy&&document.body.dataset.phase==='menu'){
        if(data.code)receive(data)
        else{sessionStorage.removeItem('heliosRoom');notify('Room expired. Join a new LAN race.')}
      }
      restoring=false
    }catch{
      if(restoring&&performance.now()<until)setTimeout(()=>restore(until),900)
      else if(restoring)notify('Host unreachable. Rejoin from LAN Race.')
    }
  }
  try{
    if(!invite&&sessionStorage.heliosRoom&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
      restoring=true;restore(performance.now()+18000)
    }else sessionStorage.removeItem('heliosRoom')
  }catch{}
  return {get state(){return current},get status(){return performance.now()-last>1500?'RECONNECTING':transport+' '+ping+' ms'},command,open,follow(dir){
    if(!current?.spectator||!current.cars)return
    autoFollow=false;focus=(focus+dir+current.cars.length)%current.cars.length
  }}
}
export function results(data){
  $('eventTitle').textContent='ROOM '+data.code+'　 /　 ROUND '+data.round+'　 /　 '+data.votes+' REMATCH VOTES'
  $('title').textContent='RACE RESULTS'
  const order=[...data.cars].sort((a,b)=>(a.finished??Infinity)-(b.finished??Infinity)||b.s-a.s)
  const table=document.createElement('table')
  const best=Math.min(...order.map(p=>p.best||Infinity))
  const team=[0,0]
  for(const [i,p] of order.entries()){
    const row=table.insertRow()
    if(p.id===data.me&&!data.spectator)row.className='me'
    if(p.best===best)row.style.color='#cb93ff'
    team[p.team]+=p.score
    for(const v of ['P'+(i+1),p.name,p.best?'Best '+time(p.best):'—',p.finished?time(p.finished):'DNF',p.score+' pts'])row.insertCell().textContent=v
  }
  $('summary').replaceChildren(table)
  if(data.settings.teams)$('summary').append('Ember '+team[0]+' pts  /  Ocean '+team[1]+' pts')
  $('again').disabled=data.spectator
  $('again').textContent=data.host?'RETURN TO LOBBY':data.spectator?'SPECTATING':'VOTE REMATCH'
  $('home').textContent='Leave room'
}
