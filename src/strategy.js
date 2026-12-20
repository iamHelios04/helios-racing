import {drive,clamp,ease} from './car.js'
import {track} from './track.js'
export const tyres={
  Soft:[1.055,1.55,0],Medium:[1,1,0],Hard:[.964,.65,0],
  Intermediate:[.934,1.12,.56],Wet:[.86,1.28,1]
}
export function rain(weather,clock){
  if(weather==='Rain')return .95
  if(weather==='Changing')return clamp((clock-15)/34,0,1)*clamp((148-clock)/39,0,1)
  return 0
}
export function prep(p,settings={}){
  const wet=settings.weather==='Rain'
  const tyre=Object.hasOwn(tyres,settings.tyre)?settings.tyre:wet?'Wet':'Medium'
  Object.assign(p,{tyre,nextTyre:tyre,battery:1,boost:false,tyreTemp:82,brakeTemp:240,engineTemp:86,
    fuel:Number.isFinite(settings.laps)?settings.laps*1.94+1.1:12,damage:0,penalty:0,limits:0,wet:wet?.95:0,
    draft:0,service:0,stops:0,spin:0,latG:0,accG:0,top:0,manual:!!settings.manual,
    tc:settings.tc!==false,abs:settings.abs!==false,sensitivity:settings.sensitivity??1,
    racing:!!settings.damage,gearButton:0,pitButton:false,offTime:0})
  return p
}
export function strategy(p,input,dt,cars,clock,weather,map=track){
  const v=p.v,loc=map.wrap(p.s),oldHit=p.hit
  p.wet=rain(weather,clock)
  if(input.pit&&!p.pitButton&&!p.boxing){
    p.callPit=!p.callPit
    if(p.callPit)p.nextTyre=p.wet>.68?'Wet':p.wet>.22?'Intermediate':p.tyre==='Medium'?'Soft':'Medium'
  }
  p.pitButton=!!input.pit
  if(p.callPit&&loc>=4&&loc<18){p.boxing=true;p.callPit=false}
  if(p.boxing){
    // The service lane is on the right of the pit straight.
    const path=clamp((loc-4)/54,0,1)*clamp((191-loc)/43,0,1)
    p.d=ease(p.d,11.3*path,9,dt)
    p.yaw=p.rate=p.lateral=p.steer=p.spin=p.slip=0
    p.off=p.kerb=p.boost=p.drs=false
    p.hit=Math.max(0,p.hit-dt)
    p.v=loc<103?Math.min(22.2,Math.sqrt((103-loc)*55)):0
    if(loc>=103&&!p.serviced){
      if(!p.service)p.service=2.65+2*p.damage
      p.service=Math.max(0,p.service-dt)
      if(p.service===0){
        p.serviced=true;p.wear=p.damage=0;p.puncture=false;p.tyre=p.nextTyre;p.tyreTemp=78
        p.fuel+=5;p.stops++;p.battery=1;p.engineTemp=82
      }
    }
    if(p.serviced)p.v=Math.min(22.2,v+dt*14)
    p.throttle=p.v>0?.45:0;p.brake=p.v<22&&!p.serviced?1:0;p.gear=1;p.rpm=4400+310*p.v
    p.s+=dt*p.v
    if(loc>=191)p.serviced=p.boxing=false
    return
  }
  let wake=0
  for(const q of cars){
    if(q===p||q.finished||q.dnf||q.boxing)continue
    const gap=map.wrap(q.s-p.s)
    if(gap>2&&gap<55)wake=Math.max(wake,(1-gap/55)*Math.max(0,1-Math.abs(q.d-p.d)/3.2))
  }
  p.draft=ease(p.draft,wake*clamp((v-25)/25,0,1),5,dt)
  p.boost=!!(input.ers&&input.gas&&!input.brake&&p.battery>.005&&p.engineTemp<118&&!p.off)
  p.battery=clamp(p.battery+dt*(p.boost?-.105:p.brake*v*.0011+.003),0,1)
  p.tyreTemp=ease(p.tyreTemp,66+v*.34+55*p.slip+14*Math.abs(p.steer)+17*p.brake-17*p.wet, .12,dt)
  p.brakeTemp=ease(p.brakeTemp,110+v*p.brake*36, .29,dt)
  p.engineTemp=ease(p.engineTemp,72+p.throttle*30+p.damage*22+(p.boost?29:0)-p.wet*8,.14,dt)
  if(!p.practice)p.fuel=Math.max(0,p.fuel-dt*(.004+.033*p.throttle))
  const [grip,wear,rating]=tyres[p.tyre]
  p.grip=grip*(1-.36*Math.max(0,p.wet-rating))*(1-.0018*Math.abs(p.tyreTemp-90))*
    (1-.115*p.draft-.21*p.damage)*(p.puncture?.58:1)
  const shift=Number(!!input.up)-Number(!!input.down)
  if(p.manual&&shift&&p.gearButton!==shift&&p.shift<=0){
    p.gear=clamp(p.gear+shift,1,8);p.shift=.09
  }
  p.gearButton=shift
  const before=p.wear
  drive(p,input,dt,map.curvature(p.s),map)
  p.wear=clamp(before+(p.wear-before)*wear*(1+Math.max(0,rating-p.wet)*1.8),0,1)
  p.top=Math.max(p.top,p.v)
  p.accG=ease(p.accG,(p.v-v)/dt/9.81,9,dt)
  p.latG=ease(p.latG,p.rate*v/9.81,9,dt)
  if(p.racing&&oldHit<=0&&p.hit>0)p.damage=Math.min(1,p.damage+.12)
  p.puncture=p.racing&&p.wear>=1
  if(p.off){
    p.offTime+=dt
    if(p.offTime>=.65&&!p.warned){
      p.warned=true;p.limits++
      if(p.limits%3===0)p.penalty+=3
    }
  }else{p.warned=false;p.offTime=0}
}
