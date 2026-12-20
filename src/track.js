import {Vector3,CatmullRomCurve3} from 'three'
import {circuits,circuitId} from './circuits.js'

export const half=8.5,wall=14.5
export const deltaAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const cache=new Map()
export function circuit(id=0){
  id=circuitId(id)
  if(cache.has(id))return cache.get(id)
  const route=circuits[id]
  const curve=new CatmullRomCurve3(route.points.map(([x,z])=>new Vector3(x,0,z)),true)
  curve.arcLengthDivisions=4096
  const length=curve.getLength(),N=Math.ceil(length/2),step=length/N
  const wrap=s=>(s%length+length)%length
  const zone=s=>wrap(s)>length-135||wrap(s)<226
  const path=curve.getSpacedPoints(N)
  const samples=path.slice(0,-1).map(({x,z},i)=>{
    const a=path[(i+N-1)%N],b=path[i+1]
    const angle=Math.atan2(b.x-a.x,a.z-b.z)
    return {x,z,angle,rx:Math.cos(angle),rz:Math.sin(angle)}
  })
  samples.forEach((p,i)=>{
    p.k=deltaAngle(samples[(i+3)%N].angle-samples[(i+N-3)%N].angle)/(6*step)
  })
  function at(s,d=0){
    const i=wrap(s)/step,j=Math.floor(i)%N,a=samples[j],b=samples[(j+1)%N],t=i-Math.floor(i)
    const angle=a.angle+deltaAngle(b.angle-a.angle)*t
    return {x:a.x+(b.x-a.x)*t+d*Math.cos(angle),z:a.z+(b.z-a.z)*t+d*Math.sin(angle),angle,k:a.k+(b.k-a.k)*t}
  }
  const curvature=s=>samples[Math.round(wrap(s)/step)%N].k
  function corner(s){
    let limit=95,bend=0,dist=0
    for(let ahead=0;ahead<=200;ahead+=8){
      const k=curvature(s+ahead)
      const v=Math.sqrt(16/Math.max(.001,Math.abs(k)-.0038)+48*Math.max(0,ahead-14))
      if(v<limit){limit=v;bend=k;dist=ahead}
    }
    return {limit,bend,dist}
  }
  const data={...route,length,N,step,wrap,zone,at,curvature,corner,samples}
  cache.set(id,data)
  return data
}
// Solo and LAN share the same immutable path samples.
export let track,length,N,step,wrap,zone,at,curvature,corner,samples
export function selectTrack(id){
  track=circuit(id)
  ;({length,N,step,wrap,zone,at,curvature,corner,samples}=track)
}
selectTrack(0)
