import {randomInt} from 'node:crypto'
import {car,clamp,impact} from './src/car.js'
import {circuit} from './src/track.js'
import {colors,ai} from './src/race.js'
import {strategy,prep,rain} from './src/strategy.js'
import {cleanName,validColor,points} from './src/season.js'

const modes=['keyboard','phone','comote']
const empty={gas:false,brake:false,steer:0,drs:false}
export const validKey=k=>typeof k==='string'&&/^[a-f0-9]{24}$/.test(k)
export function controls(data){
  return {steer:Number.isFinite(data.steer)?clamp(data.steer,-1,1):0,
    gas:!!data.gas,brake:!!data.brake,drs:!!data.drs,start:!!data.start,
    ers:!!data.ers,pit:!!data.pit,up:!!data.up,down:!!data.down,rear:!!data.rear}
}
function settings(o={}){
  return {track:circuit(o.track).id,laps:[1,2,3,5,8].includes(o.laps)?o.laps:3,
    weather:['Clear','Rain','Changing'].includes(o.weather)?o.weather:'Clear',
    light:['Circuit','Day','Sunset','Night','Transition'].includes(o.light)?o.light:'Circuit',
    standing:!!o.standing,fill:!!o.fill,teams:!!o.teams,damage:!!o.damage,ready:!!o.ready}
}
function makeCode(){
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('')
}
const fail=error=>({error})
function reset(room){
  room.phase='lobby'
  room.players=room.players.filter(p=>!p.left&&!p.bot)
  for(const p of room.players)p.ready=p.vote=false
  room.drivers=null
}
function grid(room){
  room.round++;room.phase='lights';room.clock=-3.5;room.steps=0
  const o=room.settings
  room.deadline=Math.max(600,o.laps*170)
  if(o.fill)while(room.players.length<8){
    const id=room.players.length
    room.players.push({bot:true,team:id%2,mode:'bot',name:'AI '+(id+1),score:0,paint:colors[id],number:80+id})
  }
  room.drivers=room.players.map((p,id)=>{
    const paint=o.teams?(p.team?0x22cbef:0xff401c):p.paint
    p.driver=prep({...car(),name:p.name,id,paint,number:p.number,helmet:p.helmet,team:p.team,
      s:(o.standing?0:-84)-id*6,d:id%2?-2.2:2.2,v:o.standing?0:24,gear:o.standing?1:2,rpm:10300,
      target:70,line:0,lap:1,lapStart:0,splitStart:0,sector:0,splits:[],best:null},{...o,...p.assists})
    p.input=empty;p.inputAt=0;p.sequence=-1;p.vote=false
    return p.driver
  })
}
function step(room,dt,now){
  room.clock=++room.steps*dt-3.5
  const {drivers,map,settings:o,clock:t}=room
  if(t<=0){
    for(const p of drivers)p.s=t*p.v-p.id*6
    if(t===0)room.phase='race'
    return
  }
  const wet=rain(o.weather,t)
  for(const player of room.players){
    const p=player.driver
    if(p.finished||p.dnf)continue
    if(!player.bot&&now-player.last>30000){p.dnf=true;continue}
    const prev=p.s
    if(player.bot){p.hit=Math.max(0,p.hit-dt);ai(p,dt,drivers,room.steps,map,wet)}
    else strategy(p,now-player.inputAt<400?player.input:empty,dt,drivers,t,o.weather,map)
    const gate=(p.sector+1)*map.length/3
    if(p.s>=gate){
      const stamp=t-dt*(p.s-gate)/(p.s-prev)
      const i=p.sector%3,split=stamp-p.splitStart
      const color=!p.splits[i]?'purple':split<p.splits[i].value?'green':'yellow'
      p.splits[i]={value:split,color}
      p.sector++;p.splitStart=stamp
      if(i===2){
        p.best=Math.min(p.best??Infinity,stamp-p.lapStart)
        p.lapStart=stamp
        if(p.lap===o.laps){
          p.finished=stamp+p.penalty
          room.deadline=Math.min(room.deadline,stamp+60)
        }else p.lap++
      }
    }
  }
  for(let i=0;i<drivers.length;i++)for(let j=0;j<i;j++){
    const a=drivers[i],b=drivers[j]
    if(a.finished||b.finished||a.dnf||b.dnf||a.hit||b.hit||a.boxing||b.boxing)continue
    if(Math.abs(map.wrap(a.s-b.s+map.length/2)-map.length/2)<4.7&&Math.abs(a.d-b.d)<2.02){
      const dir=a.d>b.d?1:-1,mid=clamp((a.d+b.d)/2,-12,12)
      impact(a,dir);impact(b,-dir)
      if(o.damage)for(const p of [a,b])p.damage=Math.min(1,p.damage+.1)
      a.d=mid+dir*1.08;b.d=mid-dir*1.08
    }
  }
  if(t>=room.deadline)for(const p of drivers)if(!p.finished)p.dnf=true
  if(drivers.every(p=>p.finished||p.dnf)){
    room.phase='results'
    const order=[...drivers].sort((a,b)=>(a.finished??Infinity)-(b.finished??Infinity)||b.s-a.s)
    order.forEach((p,i)=>{
      const player=room.players[p.id]
      if(!p.dnf)player.score+=points[i]
      p.score=player.score
    })
  }
}
export function rooms(){
  const all=new Map(),members=new Map(),viewers=new Map()
  function leave(key){
    if(viewers.delete(key))return
    const room=members.get(key)
    if(!room)return
    const player=room.players.find(p=>p.key===key)
    members.delete(key)
    if(room.phase==='lobby')room.players.splice(room.players.indexOf(player),1)
    else{
      player.left=true
      if(!player.driver.finished)player.driver.dnf=true
    }
    const next=room.players.filter(p=>!p.left&&!p.bot).sort((a,b)=>b.last-a.last)[0]
    if(!next){
      all.delete(room.code)
      for(const [k,v] of viewers)if(v.room===room)viewers.delete(k)
    }else if(room.host===key)room.host=next.key
  }
  function snapshot(room,key,now,compact=false){
    const viewer=viewers.get(key),active=room.phase!=='lobby'
    const me=viewer?Math.min(viewer.focus,room.players.length-1):room.players.findIndex(p=>p.key===key)
    function visible(p){
      const d=p.driver
      if(!compact||d.id===me||room.phase==='results')return d
      return {id:d.id,name:p.name,paint:d.paint,number:d.number,s:+d.s.toFixed(3),v:+d.v.toFixed(2),d:+d.d.toFixed(3),yaw:+d.yaw.toFixed(4),
        drs:d.drs,brake:d.brake>.16,finished:d.finished,dnf:d.dnf}
    }
    return {revision:++room.revision,code:room.code,phase:room.phase,round:room.round,clock:room.clock,settings:room.settings,
      host:room.host===key,me,spectator:!!viewer,
      votes:room.phase==='results'?room.players.filter(p=>p.vote&&!p.left).length:undefined,
      players:compact&&active?undefined:room.players.map(p=>({name:p.name,mode:p.mode,paint:p.paint,number:p.number,ready:p.ready,score:p.score,team:p.team,host:p.key===room.host,online:!p.left&&(p.bot||now-p.last<5000)})),
      cars:active?room.players.map(visible):undefined}
  }
  function handle(msg,now=Date.now()){
    const {key,op}=msg||{}
    if(!validKey(key))return fail('Invalid driver session')
    if(op==='leave'){leave(key);return {left:true}}
    let room=members.get(key)
    const mode=modes.includes(msg.mode)?msg.mode:'keyboard'
    const code=String(msg.code||'').trim().toUpperCase()
    if(op==='watch'&&!room){
      const target=all.get(code)
      if(!target)return fail('Room not found. Check the code and host URL.')
      viewers.set(key,{room:target,last:now,focus:0})
    }
    const viewer=viewers.get(key)
    if(viewer){
      if(!['watch','drive','sync'].includes(op))return fail('Spectators cannot change the race')
      viewer.last=now
      if(Number.isInteger(msg.focus))viewer.focus=clamp(msg.focus,0,7)
      return snapshot(viewer.room,key,now,msg.compact===true)
    }
    if(op==='create'||op==='join'){
      if(room&&(op==='create'||room.code===code))return snapshot(room,key,now)
      if(room)return fail('Leave your current room first')
      if(op==='create'){
        let code
        do{code=makeCode()}while(all.has(code))
        const o=settings(msg.settings||{})
        room={code,revision:0,host:key,settings:o,map:circuit(o.track),players:[],round:0,clock:0,phase:'lobby'}
        all.set(code,room)
      }else room=all.get(code)
      if(!room)return fail('Room not found. Check the code and host URL.')
      if(room.phase!=='lobby')return fail('Already racing. Watch live or wait for the lobby.')
      if(room.players.length>=8)return fail('Room full. Eight drivers are already on the grid.')
      const name=cleanName(msg.name)||'DRIVER'
      let label=name,n=2
      while(room.players.some(p=>p.name===label))label=name.slice(0,10)+' '+n++
      const info=msg.driver||{},id=room.players.length
      let number=clamp(Math.round(Number(info.number)||7),1,99)
      while(room.players.some(p=>p.number===number))number=number%99+1
      let paint=validColor(info.paint)?info.paint:colors[id]
      if(room.players.some(p=>p.paint===paint))paint=colors.find(c=>room.players.every(p=>p.paint!==c))
      const team=info.team===0||info.team===1?info.team:id%2
      const assists={manual:!!info.manual,tc:info.tc!==false,abs:info.abs!==false,tyre:typeof info.tyre==='string'?info.tyre.slice(0,15):'Auto',
        sensitivity:clamp(Number(info.sensitivity)||1,.65,1.3)}
      room.players.push({key,name:label,mode,last:now,input:empty,inputAt:0,number,paint,team,score:0,
        helmet:validColor(info.helmet)?info.helmet:0xffce31,ready:false,assists})
      members.set(key,room)
    }
    if(!room)return {left:true}
    const player=room.players.find(p=>p.key===key)
    player.last=now
    if(modes.includes(msg.mode))player.mode=msg.mode
    if(op==='ready'&&room.phase==='lobby')player.ready=!player.ready
    if(op==='vote'&&room.phase==='results')player.vote=!player.vote
    if(op==='start'||op==='reset'){
      if(room.host!==key)return fail('Only the host can start a race')
      if(op==='reset')reset(room)
      else{
        if(room.phase!=='lobby')return fail('Return to the lobby before starting')
        if(room.players.length<2&&!room.settings.fill)return fail('Waiting for another driver')
        if(room.players.some(p=>now-p.last>5000))return fail('Waiting for a disconnected driver')
        if(room.settings.ready&&room.players.some(p=>p.key!==key&&!p.ready))return fail('Waiting for ready drivers')
        grid(room)
      }
    }
    if(op==='drive'&&msg.round===room.round&&msg.input&&
       (!Number.isFinite(msg.sequence)||msg.sequence>player.sequence)){
      if(Number.isFinite(msg.sequence))player.sequence=msg.sequence
      player.input=controls(msg.input);player.inputAt=now
    }
    return snapshot(room,key,now,msg.compact===true)
  }
  function tick(dt,now=Date.now()){
    let running=false
    for(const room of all.values()){
      if(room.phase==='lights'||room.phase==='race'){
        step(room,dt,now);running=true
      }
    }
    return running
  }
  function clean(now=Date.now()){
    for(const room of all.values())for(const p of [...room.players]){
      if(!p.left&&!p.bot&&now-p.last>30000)leave(p.key)
    }
    for(const [key,v] of viewers)if(now-v.last>30000)viewers.delete(key)
  }
  return {handle,tick,clean}
}
