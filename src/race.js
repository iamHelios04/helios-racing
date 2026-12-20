import {car,impact,clamp} from './car.js'
import {track,length,wrap,curvature,corner,zone} from './track.js'
import {prep,strategy,rain} from './strategy.js'
import {rules,recordKey,points} from './season.js'
export const laps=3

export const colors=[0xff3514,0x23d7fd,0xffc228,0xb487ff,0x43e593,0xff66a8,0xeff5ff,0x4e80ff]
const drivers=['YOU','ITO','FOX','LÉO','RAI','ZOE','KAI','NIA']
const interval=.08
const ratios=[0,22,31,41,50,59,68,77,94]
export function time(t){
  if(!Number.isFinite(t))return '–:––.–––'
  const ms=Math.round(t*1000)
  return Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0')
}
export function load(key=recordKey(rules())){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
function save(data,key){
  try{localStorage.setItem(key,JSON.stringify(data))}catch{}
}
export function ai(p,dt,cars,tick,map=track,wet=0,safety=false){
  if(p.finished||p.dnf)return
  if(tick%8===p.id){
    const skill=[1,1,.96,.91,.86,.9,.94,.88][p.id]*(1-.17*wet)
    const ahead=map.corner(p.s+5)
    p.target=Math.min(safety?32:83*skill,ahead.limit*skill)
    const line=clamp(map.curvature(p.s+12)*300-map.curvature(p.s+62)*175,-4,4)
    p.line=line+Math.sin(p.id*7+p.s/80)*.7
    for(const other of cars){
      if(other===p||other.finished||other.dnf||other.boxing)continue
      const gap=other.s-p.s
      if(gap>0&&gap<25 && Math.abs(other.d-p.d)<2.75){
        p.line=clamp(other.d+(other.d>0?-3.5:3.5),-6,6)
        if(gap<8)p.target=Math.min(p.target,Math.max(14,other.v-3))
      }
    }
  }
  p.v+=clamp(p.target-p.v,-26*dt,dt*Math.min(13,680/p.v))
  const change=clamp((p.line-p.d)*2,-4,4)
  p.d+=change*dt
  p.yaw=Math.atan2(change,p.v)
  p.brake=p.v>p.target+1?1:0
  p.gear=1
  while(p.gear<8&&p.v>ratios[p.gear])p.gear++
  p.rpm=Math.max(4500,p.v/ratios[p.gear]*14800)
  p.throttle=p.brake?0:1;p.steer=clamp(change*.18,-1,1)
  p.drs=map.zone(p.s)&&wet<.48&&!p.brake
  p.wet=wet;p.s+=p.v*dt
}
// The demo sends steering and pedal inputs through the player's physics.
// Look ahead by speed, leave passing room and coast near the braking point.
function autopilot(p,cars,cornerLimit){
  const k=curvature(p.s+p.v*.38)
  let line=clamp(k*195-curvature(p.s+60)*112,-3,3)
  let limit=cornerLimit*1.16*(1-p.wet*(p.tyre==='Wet'?.11:.21))
  for(const other of cars){
    const gap=other.s-p.s
    if(other===p||other.finished||other.dnf||gap<=-9||gap>=35||Math.abs(other.d-line)>=3.4)continue
    line=clamp(other.d+(p.d>other.d?3.9:-3.9),-6.7,6.7)
    if(gap>0&&gap<14&&Math.abs(other.d-p.d)<2.4)limit=Math.min(limit,other.v-1)
  }
  if(p.s<400)line=5.7
  const steer=clamp(k*p.v*1.22+(line-p.d)*.13-p.yaw*2-p.lateral*.04,-1,1)
  return {gas:p.v<limit,brake:p.v>limit+1,steer,drs:true}
}
export class Race {
  constructor(records,demo=false,options={}){
    const o=this.options=rules(options)
    this.recordKey=recordKey(o)
    this.laps=o.laps;this.finish=length*this.laps
    this.contacts=this.excursions=this.boostSeconds=this.maxSlip=this.passes=0
    this.eliminateAt=35;this.safetyUntil=0;this.history=[]
    this.weather=o.weather
    this.flag='GREEN'
    demo=demo||o.mode==='AI Showcase' 
    this.demo=demo
    this.auto=demo
    this.records=demo?{}:records??load(this.recordKey)
    this.cars=drivers.slice(0,o.alone?1:o.mode==='Team Battle'||o.mode==='Overtake Challenge'?8:5).map((name,id)=>({...car(),name,id,s:-84+(id?5-id:0)*8,
      d:id%2?-2.15:2.15,v:24,target:70,line:0,gear:2,rpm:10200}))
    const grid=this.cars.length-1
    const behind=Math.min(grid,Math.max(0,(o.position??grid+1)-1))
    for(const q of this.cars){
      const offset=q.id?behind-q.id+(q.id<=behind?1:0):0
      q.s=-84+offset*8
      if(o.standing){q.s+=84;q.v=0;q.gear=1;q.rpm=4800}
      if(o.mode==='Team Battle')q.paint=q.id%2?0x32c5ff:0xff5721
    }
    this.p=prep(this.cars[0],o)
    this.p.name=o.name;this.p.number=o.number
    this.p.practice=o.mode==='Practice'
    if(o.paint!=null&&o.mode!=='Team Battle')this.p.paint=o.paint
    if(demo){this.p.manual=false;this.p.sensitivity=1;this.p.tc=this.p.abs=true}
    if(demo)this.p.name='HELIOS AI'
    this.clock=-3.5
    this.tick=0
    this.lap=1
    this.sector=0
    this.lapStart=this.splitStart=0
    this.splits=[]
    this.trace=[[0,this.p.d,0]]
    this.radio=''
    this.until=0
    this.best=Infinity;this.probes=[];this.turns=0
    this.events=[]
    this.next=corner(0)
    this.phase='lights'
    this.sessionBest=[Infinity,Infinity,Infinity]
    this.positions()
  }
  say(message,duration=2.8){
    this.radio=message; this.until=this.clock+duration
    this.events.push('radio')
  }
  positions(){
    this.order=[...this.cars].sort((a,b)=>(a.finished??Infinity)-(b.finished??Infinity)||Number(!!a.dnf)-Number(!!b.dnf)||b.s-a.s)
    this.place=this.order.indexOf(this.p)+1
    const ref=this.order[this.place===1?1:this.place-2]
    if(!ref){this.gap=0;return}
    this.gap=ref.finished?this.clock-ref.finished+(this.finish-this.p.s)/Math.max(20,this.p.v):
      (ref.s-this.p.s)/Math.max(20,(ref.v+this.p.v)*.5)
  }
  get current(){return Math.max(0,this.clock-this.lapStart)}
  get lights(){return this.clock>=0?0:Math.min(5,1+Math.floor((this.clock+3.5)/.65))}
  get ghost(){
    if(this.demo)return null
    const trace=this.records.trace
    const t=this.current/interval,i=Math.floor(t)
    if(!trace||this.phase!=='race'||!trace[i+1])return null
    const [s,d,yaw]=trace[i].map((x,j)=>x+(trace[i+1][j]-x)*(t-i))
    return {s,d,yaw}
  }
  split(t){
    const i=this.sector%3
    const {records:r}=this
    const value=t-this.splitStart
    const color=value<(r.sectors?.[i]??Infinity)?'purple':value<this.sessionBest[i]?'green':'yellow'
    this.sessionBest[i]=Math.min(value,this.sessionBest[i])
    r.sectors??=[]
    r.sectors[i]=Math.min(value,r.sectors[i]??Infinity)
    this.splits[i]={value,color}
    this.splitStart=t
    this.sector++
    if(i!==2)return
    const lap=t-this.lapStart
    this.history.push(lap)
    this.best=Math.min(this.best,lap)
    if(lap<(r.best??Infinity)){
      r.best=lap;r.trace=this.trace
      this.fastestUntil=this.clock+4
      this.say('Purple lap. That’s a new best!')
    }else this.say('Lap complete. Keep pushing.')
    this.trace=[[0,this.p.d,this.p.yaw]]
    this.lapStart=t
    if(this.lap===this.laps)this.end(t)
    else{
      this.lap++
      if(this.lap===this.laps)this.say('Final lap. Bring it home.')
    }
    if(!this.demo&&this.phase!=='results')save(r,this.recordKey)
  }
  end(t,dnf=false){
    this.phase='results'
    const p=this.p,r=this.records,mode=this.options.mode
    if(dnf)p.dnf=true
    else p.finished=t+p.penalty
    this.positions()
    if(mode==='Qualifying'||this.options.stage==='Qualifying'){
      this.place=1+[.054,.058,.062,.069].filter(rate=>this.best>rate*length).length
    }
    if(mode==='Team Battle'){
      this.teams=[0,0]
      this.order.forEach((q,i)=>{if(!q.dnf)this.teams[q.id%2]+=points[i]})
    }
    if(!this.demo&&!dnf){
      this.entry={time:p.finished,best:this.best,pos:this.place,top:p.top,passes:this.passes,code:p.name.slice(0,3)}
      const by=mode==='Speed Challenge'?(a,b)=>b.top-a.top:mode==='Overtake Challenge'?(a,b)=>b.passes-a.passes:(a,b)=>a.time-b.time
      r.board=[...(r.board||[]),this.entry].sort(by).slice(0,5)
      save(r,this.recordKey)
    }
    this.events.push('finish')
  }
  setInitials(name){
    this.entry.code=name.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)
    save(this.records,this.recordKey)
    return this.entry.code
  }
  step(input,dt){
    if(this.phase==='results')return
    const lights=this.lights
    this.clock+=dt
    this.tick++
    const p=this.p
    if(this.phase==='lights'){
      for(const c of this.cars)c.s+=c.v*dt
      if(this.clock>=-1e-7){
        this.clock=0;this.phase='race'
        this.events.push('go');this.say('Green flag. Go, go, go!')
        p.s=0
      }else if(this.lights!==lights)this.events.push('beep')
      return
    }
    const prev=p.s,lastGear=p.gear,hit=p.hit
    if(this.auto){
      if(!this.pilotInput||(this.tick-1)%8===0)this.pilotInput=autopilot(p,this.cars,this.next.limit)
      input=this.pilotInput
    }
    const beforeOff=p.off,prevStops=p.stops,prevLimits=p.limits
    const mode=this.options.mode
    const safety=this.clock<this.safetyUntil
    if(safety&&p.v>32)input={...input,gas:false,brake:p.v>34,ers:false}
    strategy(p,input,dt,this.cars,this.clock,this.weather)
    if(!beforeOff&&p.off)this.excursions++
    if(p.boost)this.boostSeconds+=dt
    this.maxSlip=Math.max(p.slip,this.maxSlip)
    if(p.stops>prevStops)this.say('Tyres fitted. Watch the pit exit.')
    if(p.limits>prevLimits)this.say(p.limits%3?'Track limits warning.':'Track limits. Three second penalty.')
    if(p.hit>hit&&p.racing)this.safetyUntil=this.clock+5
    if(this.auto&&p.manual)p.manual=false
    if(!this.auto&&p.racing&&p.damage>=1){
      this.flag='RED'
      return this.end(this.clock,true)
    }
    const wet=rain(this.weather,this.clock)
    if(lastGear!==p.gear)this.events.push('shift')
    for(let i=1;i<this.cars.length;i++){
      const bot=this.cars[i],before=bot.s
      if(bot.dnf)continue
      ai(bot,dt,this.cars,this.tick,track,wet,safety)
      if(bot.finished)continue
      if(bot.s>=this.finish){bot.finished=this.clock-(bot.s-this.finish)/(bot.s-before)*dt;continue}
      if(prev<=before&&p.s>bot.s)this.passes++
      if(p.boxing)continue
      const dx=p.d-bot.d,ds=wrap(p.s-bot.s+length/2)-length/2
      if(Math.abs(dx)<2.04&&Math.abs(ds)<4.75&&p.hit<=0){
        const side=dx>0?1:-1
        impact(p,side)
        if(p.racing)p.damage=Math.min(1,p.damage+.1)
        p.d=clamp(p.d+side*.54,-13,13)
        bot.d=clamp(p.d-side*2.18,-7,7)
        bot.v*=.9
      }
    }
    if(hit<=0&&p.hit>0){
      this.contacts++;this.events.push('hit')
      if(p.racing&&this.contacts%3===0)this.safetyUntil=this.clock+8
    }
    if(mode==='Survival'&&(p.hit||p.off)){this.flag='RED';return this.end(this.clock,true)}
    if(mode==='Overtake Challenge'&&this.clock>=90)return this.end(90)
    if(mode==='Elimination'&&this.clock>=this.eliminateAt){
      this.positions()
      const active=this.order.filter(q=>!q.dnf)
      const out=active.at(-1);out.dnf=true
      this.eliminateAt+=35
      if(out===p||active.length===2)return this.end(this.clock,out===p)
      this.say(out.name+' eliminated.')
    }
    if(this.tick%8===0){
      const previous=this.place
      this.positions()
      if(this.place<previous&&this.clock>2)this.say('Up to P'+this.place+'. Keep pushing.')
      this.flag=safety?'SAFETY CAR':p.hit||p.off?'YELLOW':this.cars.some(q=>q.s>p.s+length-18&&q.s<p.s+length)?'BLUE':'GREEN'
      this.next=corner(p.s)
      if(this.next.dist>22&&this.next.limit<72&&p.brake>.55&&this.next.limit-p.v>9&&p.s>(this.lastBrake??-200)+90){
        this.probes.push({s:Math.round(wrap(p.s)),margin:Math.round((this.next.limit-p.v)*3.6)})
        this.lastBrake=p.s
      }
    }
    if(wet<.48&&zone(p.s)&&!zone(prev))this.say('DRS available. Hold to deploy.')
    if(p.off&&this.clock>this.until)this.say('Off track. Ease back onto the asphalt.',2)
    if(this.current>=this.trace.length*interval&&this.trace.length<5000){
      this.trace.push([Math.min(length,p.s-(this.lap-1)*length),p.d,p.yaw].map(x=>Math.round(x*1000)/1000))
    }
    const line=length*(this.sector+1)/3
    if(p.s>=line)this.split(this.clock-dt*(p.s-line)/(p.s-prev))
  }
}
