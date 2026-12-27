import * as T from 'three'
import {batch,plane,texture} from './mesh.js'

const compounds={Soft:0xff3947,Medium:0xffce37,Hard:0xe8edf3,Intermediate:0x53ce72,Wet:0x439aff}

// One atlas holds a scuffed slick and a grooved rain tyre. A pit stop
// changes the sampled half of the texture without rebuilding any wheels.
function tread(){
  const map=texture(1024,384,c=>{
    let seed=127
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(const y of [0,192]){
      c.save();c.translate(0,y)
      const g=c.createLinearGradient(0,0,0,192)
      for(const [t,color] of [[0,'#101117'],[.22,'#1b1b20'],[.33,'#39383c'],[.48,'#2c2c31'],[.68,'#363537'],[.78,'#191a1e'],[1,'#101117']])g.addColorStop(t,color)
      c.fillStyle=g;c.fillRect(0,0,1024,192)
      for(let i=0;i<4200;i++){
        c.fillStyle=noise()>.5?'#ffe9ce0e':'#00000026'
        c.fillRect(noise()*1024,noise()*120+36,1+noise()*27,.4+noise())
      }
      if(!y){
        for(const [offset,color,width] of [[1.4,'#54545a',4],[0,'#07080a',3.6]]){
          c.strokeStyle=color;c.lineWidth=width;c.beginPath()
          for(const sign of [-1,1]){
            for(const h of [12,37]){
              c.moveTo(0,96+sign*h+offset);c.lineTo(1024,96+sign*h+offset)
            }
            for(let x=-32;x<1056;x+=32){
              c.moveTo(x+offset,96+sign*2)
              c.quadraticCurveTo(x+7+offset,96+sign*34,x+27+offset,96+sign*60)
            }
          }
          c.stroke()
        }
      }
      c.restore()
    }
  })
  map.repeat.y=.5;map.wrapS=T.RepeatWrapping
  return map
}

function lettering(){
  return texture(256,256,c=>{
    c.translate(128,128)
    c.fillStyle=c.strokeStyle='#fff';c.textAlign='center'
    for(const r of [88,121]){
      c.lineWidth=r===121?2.5:1
      c.beginPath();c.arc(0,0,r,0,7);c.stroke()
    }
    for(const word of ['VELOCITY','RACING']){
      c.font='italic 1000 19px Arial'
      for(const [j,l] of [...word].entries()){
        c.save();c.rotate((j-(word.length-1)/2)*.146);c.fillText(l,0,-97);c.restore()
      }
      c.rotate(Math.PI)
      for(let i=0;i<3;i++){
        c.fillRect(96,-9,14,3);c.rotate(.063)
      }
      c.rotate(-.189)
    }
  })
}

function hub(){
  const b=batch(true)
  const ring=(radius,width,x,color)=>b.add(new T.TorusGeometry(radius,width,4,24).rotateY(Math.PI/2),color,x)
  ring(.214,.009,.006,0x737782)
  ring(.201,.008,.004,0x262936)
  b.rod([0,0,0],[.038,0,0],.064,0x333744,.047,20)
  b.rod([.038,0,0],[.052,0,0],.034,0xd4a556,.031,6)
  b.rod([.052,0,0],[.053,0,0],.017,0x12131c)
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    const point=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)]
    const elbow=point(.026,.113,a)
    b.rod(point(.028,.046,a-.09),elbow,.014,0x555764,.01,5)
    for(const side of [-1,1])b.rod(elbow,point(.01,.205,a+side*.132),.009,0x393e49,.006,5)
  }
  return b.finish()
}

export function runningGear(group,b,detail,contact){
  const wheels=[]
  const rubber=detail&&new T.MeshPhongMaterial({map:tread(),specular:0x27272b,shininess:18})
  const label=detail&&lettering(),rim=detail&&hub()
  const discs=detail&&new T.MeshBasicMaterial({color:0x332b2a})
  const disc=detail&&new T.Mesh(new T.RingGeometry(.071,.179,32).rotateY(Math.PI/2),discs)
  for(const z of [-1.64,1.56]){
    const w=z<0?.33:.43,r=.366
    const profile=detail?[[0,-.5],[.25,-.5],[.329,-.5],[.352,-.46],[.364,-.38],[r,0],
      [.364,.38],[.352,.46],[.329,.5],[.25,.5],[0,.5]]:
      [[0,-.5],[.318,-.5],[r,-.37],[r,.37],[.318,.5],[0,.5]]
    const shape=new T.LatheGeometry(profile.map(([a,y])=>new T.Vector2(a,y*w)),detail?36:16).rotateZ(Math.PI/2)
    if(detail){
      const uv=shape.attributes.uv
      const bands=[.01,.04,.082,.16,.242,.5,.758,.84,.918,.96,.99]
      for(let i=0;i<uv.count;i++)uv.setY(i,bands[i%bands.length])
    }
    for(const s of [-1,1]){
      const x=s*(1.052-w/2)
      if(!detail){
        b.add(shape.clone(),0x202126,x,r,z)
        // Concentric, rotationally symmetric wheel covers stay in the
        // single chassis batch, including the tyre stripe and lock nut.
        for(const [inner,outer,color] of [[.291,.306,0xd5b04c],[.176,.216,0x676c75],[.055,.162,0x30333e],[0,.043,0xcda260]]){
          const face=new T.RingGeometry(inner,outer,16).rotateY(s*Math.PI/2)
          b.add(face,color,s*1.055,r,z)
        }
        continue
      }
      const wheel=new T.Group()
      wheel.position.set(x,r,z)
      wheel.add(new T.Mesh(shape,rubber))
      const outside=new T.Group()
      outside.position.x=s*(w*.5+.001)
      outside.rotation.y=s<0?Math.PI:0
      const letters=plane(outside,label,.69,.69,.001,0,0,0,Math.PI/2,0,
        {alphaTest:.32,transparent:false,depthWrite:true})
      outside.add(rim.clone(),disc.clone())
      wheel.add(outside);group.add(wheel)
      contact(.87,.95,x,.04,z)
      wheels.push(wheel)
      wheel.userData={lettering:letters.material,face:outside}
    }
  }
  let previous
  function compound(name='Medium'){
    if(name===previous)return
    previous=name
    rubber.map.offset.y=(name==='Wet'||name==='Intermediate') ? .5 : 0
    for(const wheel of wheels)wheel.userData.lettering.color.set(compounds[name]??compounds.Medium)
  }
  if(detail)compound()
  return {wheels,discs,compound}
}
