import * as T from 'three'
import {at} from './track.js'
import {batch,texture} from './mesh.js'

// Reuse a single facade for every garage bay along the pit straight.
export function pits(scene){
  const blocks=batch()
  const paint=texture(768,512,c=>{
    c.fillStyle='#15162b';c.fillRect(0,0,768,512)
    c.fillStyle='#37314c';c.fillRect(0,24,768,172)
    for(let i=0;i<12;i++){
      c.fillStyle=i%3===0?'#ffc7a0':'#84a9c8'
      c.fillRect(64*i+2,35,60,120)
      c.fillStyle='#57455f';c.fillRect(64*i+2,105,60,50)
    }
    c.fillStyle='#f74929';c.fillRect(0,195,768,62)
    c.fillStyle='#fff5e1';c.font='italic 1000 50px Arial'
    c.fillText('HELIOS    ///    RACING',36,245,690)
    c.fillStyle='#ffefd9';c.fillRect(0,8,768,9)
    for(let i=0;i<3;i++){
      c.fillStyle='#282639';c.fillRect(i*256+6,270,242,230)
      c.fillStyle='#111327';c.fillRect(i*256+21,303,214,205)
      c.fillStyle='#ffedbb';c.fillRect(i*256+35,317,186,6)
      c.fillStyle='#705467';c.fillRect(i*256+22,378,212,39)
    }
  })
  const bays=new T.InstancedMesh(new T.PlaneGeometry(16.1,10),new T.MeshBasicMaterial({map:paint}),11)
  const matrix=new T.Matrix4()
  for(let i=0;i<11;i++){
    const s=21+i*16
    const a=at(s,24),b=at(s,18.92)
    blocks.box(a.x,5,a.z,10,10,16.2,0x1b1d35,0,-a.angle)
    blocks.box(a.x,10.15,a.z,13,.35,16.2,0x2a2943,0,-a.angle)
    bays.setMatrixAt(i,matrix.makeRotationY(-a.angle-Math.PI/2).setPosition(b.x,5,b.z))
  }
  scene.add(blocks.finish(),bays)
}
