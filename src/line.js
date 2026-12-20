import * as T from 'three'
import {at,curvature,corner} from './track.js'
import {clamp} from './car.js'

// World-space markers, shared by one draw call. The same preview feeds the HUD.
export function drivingLine(scene){
  const count=19
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([
    -.73,0,.74, 0,0,-.76, 0,0,.01,
    -.73,0,.74, 0,0,.01, -.73,0,1.5,
    .73,0,.74, 0,0,-.76, 0,0,.01,
    .73,0,.74, 0,0,.01, .73,0,1.5
  ],3))
  const line=new T.InstancedMesh(shape,new T.MeshBasicMaterial({
    transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }),count)
  line.frustumCulled=false
  scene.add(line)
  const dummy=new T.Object3D(),paint=new T.Color()
  // Each marker stays on the same piece of tarmac. Recycle the ring
  // of transforms and only update colours when a speed threshold changes.
  const indices=new Int32Array(count).fill(-1000)
  const limits=new Float32Array(count),colors=new Uint32Array(count)
  let last=-1,speed=-1
  return (p,enabled)=>{
    line.visible=enabled
    const start=Math.floor(p.s/6)+2
    if(!enabled||(last===start&&Math.abs(speed-p.v)<1))return
    last=start;speed=p.v
    let moved=false,repaint=false
    for(let n=start;n<start+count;n++){
      const i=(n%count+count)%count
      if(indices[i]!==n){
        const s=n*6
        const d=clamp(curvature(s+12)*300-curvature(s+62)*175,-4,4)
        const a=at(s,d)
        limits[i]=corner(s).limit*1.12
        indices[i]=n
        dummy.position.set(a.x,.046,a.z);dummy.rotation.y=-a.angle
        dummy.updateMatrix();line.setMatrixAt(i,dummy.matrix)
        moved=true
      }
      const ratio=p.v/limits[i]
      const color=ratio>1?0xff3720:ratio>.89?0xffc53a:0x4df4c7
      if(colors[i]!==color){
        colors[i]=color
        line.setColorAt(i,paint.set(color))
        repaint=true
      }
    }
    if(moved)line.instanceMatrix.needsUpdate=true
    if(repaint)line.instanceColor.needsUpdate=true
  }
}
