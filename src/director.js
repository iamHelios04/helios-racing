import {at} from './track.js'
import {clamp} from './car.js'
export const cameras=['Chase','Cockpit','Halo','Nose','Helmet','Trackside','Helicopter','Director','Free','Rear']
export function shot(camera,t,p){
  if(camera!==7)return camera
  if(t<0)return 5
  if(p.boxing)return 6
  return [0,2,5,6,1,0,5,3,6,4][Math.floor(t/6)%10]
}
export function aim(cam,target,p,a,mode,orbit,now){
  const s=Math.sin(a.angle+p.yaw),c=Math.cos(a.angle+p.yaw)
  const follow=(back,height,side=0)=>cam.position.set(a.x-s*back+c*side,height,a.z+c*back+s*side)
  const focus=(ahead=0,h=.59)=>target.set(a.x+s*ahead,h,a.z-c*ahead)
  switch(mode){
    case 1:case 4:{
      const head=mode===4?clamp((p.latG||0)*.017,-.07,.07):0
      follow(-.211,1.018+(mode===4?(p.accG||0)*.008:0),-head)
      focus(20,-1.65)
      return 75+p.v*.095
    }
    case 2:follow(.71,1.385,.08);focus(10,.18);return 74
    case 3:follow(-2.71,.345);focus(12,.5);return 83
    case 5:{
      const sector=Math.floor((p.s+30)/165)
      const anchor=at(sector*165+102,sector%2?12:-12)
      cam.position.set(anchor.x,3.7+Math.abs(sector%3)*1.15,anchor.z)
      focus(1)
      return clamp(1550/cam.position.distanceTo(target),14,54)
    }
    case 6:follow(30,35,16*Math.sin(now*.45));focus(14);return 52
    case 8:{
      const [x,y,z]=orbit
      cam.position.set(a.x+Math.sin(x)*z*Math.cos(y),.6+Math.sin(y)*z,a.z+Math.cos(x)*z*Math.cos(y))
      focus();return 53
    }
    case 9:follow(2.49,1.16);focus(-15);return 70
    default:{
      const back=at(p.s-6.58-p.v*.00685,p.d),look=at(p.s+11,p.d)
      cam.position.set(back.x-c*p.yaw*2,2.26+p.v*.0039,back.z-s*p.yaw*2)
      target.set(look.x+c*p.yaw*4,.23,look.z+s*p.yaw*4)
      return 54+p.v*.13+(p.drs?3:0)
    }
  }
}
// 20 seconds at 20 Hz. Store transforms and instrumentation only.
const fields=['s','v','d','yaw','rpm','gear','battery','throttle','brake','steer','drs','boost','hit','off','slip','kerb','wet','latG','accG','service','boxing','brakeTemp','spin','finished','dnf']
export class Replay{
  constructor(){
    this.data=new Float32Array(401*8*fields.length)
    this.times=new Float64Array(401)
    this.clear()
  }
  clear(){this.head=0;this.count=0;this.last=-Infinity}
  capture(r){
    if(r.clock-this.last<.049)return
    this.last=r.clock
    const slot=this.head
    this.times[slot]=r.clock
    let i=slot*8*fields.length
    for(const p of r.cars)for(const key of fields)this.data[i++]=p[key]||0
    this.head=(slot+1)%401
    this.count=Math.min(401,this.count+1)
  }
  begin(r){
    if(this.count<2)return false
    const cars=r.cars.map(q=>({...q}))
    this.frame={cars,p:cars[r.cars.indexOf(r.p)],options:r.options,weather:r.weather,phase:'race',clock:0}
    this.start=(401+this.head-this.count)%401
    this.first=this.times[this.start]
    this.duration=this.last-this.first
    this.cursor=0;this.rate=1;this.paused=false
    return true
  }
  sample(seconds){
    this.cursor=clamp(seconds,0,this.duration)
    const t=this.first+this.cursor
    let a=this.start
    while((a+1)%401!==(this.head+400)%401&&this.times[(a+1)%401]<t)a=(a+1)%401
    const b=(a+1)%401,blend=clamp((t-this.times[a])/(this.times[b]-this.times[a]||1),0,1)
    let j=a*8*fields.length,k=b*8*fields.length
    for(const car of this.frame.cars)for(const key of fields){
      const v=this.data[j++],w=this.data[k++]
      car[key]=key==='gear'?Math.round(v):v+(w-v)*blend
    }
    this.frame.clock=t
    return this.frame
  }
}
