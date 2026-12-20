import {half,wall,track,curvature} from './track.js'
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export const ease=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt))
const redlines=[22,31,41,50,59,68,77,94] // m/s
export function car(){
  return {s:0,d:0,v:0,yaw:0,rate:0,lateral:0,steer:0,throttle:0,brake:0,gear:1,rpm:4200,
    wear:0,shift:0,slip:0,hit:0,kerb:false,off:false,drs:false}
}
export function impact(p,direction){
  if(p.hit<=0){p.v*=.77;p.hit=.52}
  p.lateral=direction*1.7
  p.rate=direction*.08
  p.yaw=direction*.11
}
// Bicycle model in track coordinates. Distances in metres, angles in radians.
export function drive(p,input,dt,k=curvature(p.s),map=track){
  const abs=Math.abs, v=p.v
  p.hit=Math.max(0,p.hit-dt)
  p.shift=Math.max(0,p.shift-dt)
  p.off=abs(p.d)>half+1
  p.kerb=!p.off && abs(p.d)>half-.16
  p.steer=ease(p.steer,clamp((input.steer||0)*(p.sensitivity??1),-1,1),input.steer?8:13,dt)
  p.throttle=ease(p.throttle,input.gas&&!input.brake?1:0,8,dt)
  p.brake=ease(p.brake,+!!input.brake,14,dt)
  p.drs=!!(map.zone(p.s)&&!(p.wet>.48)&&input.drs&&!input.brake&&!p.off&&p.throttle>.45)
  if(!p.manual&&p.shift<=0){
    if(p.gear<8&&v>redlines[p.gear-1]*.99){p.gear++;p.shift=.105}
    else if(p.gear>1&&v<redlines[p.gear-2]*.84){p.gear--;p.shift=.075}
  }
  p.rpm=ease(p.rpm,clamp(v/redlines[p.gear-1]*14800,4100+p.throttle*2100,15000),22,dt)
  const ratio=v/redlines[p.gear-1]
  const spin=p.throttle*Math.max(0,1-v/24)*(p.wet||0)+Math.max(0,p.throttle-.82)*Math.max(0,1-v/19)
  p.spin=spin*(p.tc?.25:1)
  const lockup=p.abs===false&&p.brake>.87&&v>9
  const load=p.throttle**1.45,braking=p.brake**1.22*(lockup?.78:1)
  const torque=p.manual?(ratio>1.02?0:clamp(.3+ratio*1.2,.3,1)):1
  const drag=(p.drs?.00098:.00132)*v*v*(1-.32*(p.draft||0))
  const power=Math.min(15.8,1060/Math.max(1,v))*(.92+.08*Math.sin(p.rpm/4500))
  const condition=p.fuel===0?.14:p.engineTemp>=118?.7:p.puncture?.37:1
  const mass=1/(1+(p.fuel||0)*.001)
  const accel=(power*load*torque+(p.boost?4.2:0))*condition*mass*(1-p.spin*.45)*(p.shift>0?.16:1)-braking*(25+.0024*v*v)-drag-.6-(1-load)*1.3
  p.v=clamp(v+(accel-p.slip*v*.22-(p.off?6+v*.64:0))*dt,0,97)

  // Axle loads shift forward under braking. Saturating lateral force allows
  // the front to push wide and the driven rear to step out under power.
  const grip=(17.8+.0043*v*v)*(p.grip??1)*(lockup?.62:1)*(1-.24*p.wear)*(p.off?.49:p.kerb?.9:1)
  const transfer=.13*braking-.035*load
  const lock=.041+.51/(1+.00165*v*v)
  const angle=p.steer*lock
  const speed=Math.max(v,8)
  const frontSlip=angle-Math.atan2(p.lateral+1.65*p.rate,speed)
  const rearSlip=-Math.atan2(p.lateral-1.65*p.rate,speed)
  const front=grip*(.5+transfer)*Math.tanh(12*frontSlip)*(1-.27*braking)
  const rear=grip*(.52-transfer)*Math.tanh(13*rearSlip)*(1-.14*load*abs(p.steer))
  const moment=(front-rear)*.9
  const yawLimit=grip/speed*1.18
  p.rate=clamp((p.rate+moment*dt)*Math.exp(-.95*dt),-yawLimit,yawLimit)
  p.lateral=clamp((p.lateral+(front+rear-v*p.rate)*dt)*Math.exp(-3.6*dt),-7,7)
  if(v<8){
    p.rate=ease(p.rate,v*angle/3.3,16,dt)
    p.lateral*=Math.exp(-12*dt)
  }
  p.slip=clamp((Math.max(abs(frontSlip)*.65,abs(rearSlip))-.055)*8,0,1)*Math.min(1,v/20)
  const forward=Math.max(0,v*Math.cos(p.yaw)-p.lateral*Math.sin(p.yaw))
  const ds=forward*dt/(1-k*p.d)
  // Mild heading assist keeps brief keyboard taps controllable.
  p.yaw=clamp(p.yaw+p.rate*dt-ds*k*.96,-.85,.85)*Math.exp(-dt*(1.85+2.3*(1-abs(p.steer))))
  const recovery=clamp((abs(p.d)-6)/6,0,1)
  const assist=recovery*Math.sign(p.d)*Math.min(3,v*.09)
  p.d+=(v*Math.sin(p.yaw)+p.lateral*Math.cos(p.yaw)-assist)*dt
  p.s+=ds
  p.wear=clamp(p.wear+ds*(.000041+.000098*p.slip+.000028*braking),0,1)
  if(abs(p.d)>wall-1.12){
    const side=Math.sign(p.d)
    p.d=side*(wall-1.13)
    impact(p,-side)
  }
}
