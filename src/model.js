import * as T from 'three'
import {batch,texture,plane} from './mesh.js'
const carbon=0x11121c,dark=0x05060b,alloy=0x798398,white=0xfff5e9
let rubber,tyre,mark,number,shadow,glare
function maps(){
  if(tyre)return
  rubber=new T.MeshPhongMaterial({color:0x191923,specular:0x34313b,shininess:14})
  tyre=texture(256,256,c=>{
    c.translate(128,128)
    c.fillStyle='#13131c'
    c.beginPath();c.arc(0,0,127,0,7);c.fill()
    c.lineWidth=3
    for(const r of [86,121]){
      c.strokeStyle=r===121?'#f9b723':'#373747'
      c.beginPath();c.arc(0,0,r,0,7);c.stroke()
    }
    c.font='italic 1000 21px Arial';c.textAlign='center'
    for(let i=0;i<2;i++){
      for(const [j,l] of [...'VELOCITY'].entries()){
        c.save();c.rotate((j-3.5)*.163);c.fillStyle='#ffcf39';c.fillText(l,0,-94);c.restore()
      }
      c.rotate(Math.PI)
    }
  })
  mark=texture(512,96,c=>{
    c.fillStyle='white';c.font='italic 1000 110px Arial';c.textAlign='center'
    c.fillText('HELIOS',256,87,490)
  })
  number=texture(256,148,c=>{
    c.fillStyle='white';c.font='italic 1000 174px Arial';c.textAlign='center';c.fillText('07',128,136)
  })
  glare=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#ff6544ff');g.addColorStop(.24,'#ff1b04d9');g.addColorStop(1,'#ff040000')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  shadow=texture(256,512,c=>{
    c.scale(1,2)
    const g=c.createRadialGradient(128,128,20,128,128,127)
    g.addColorStop(0,'#00010aff');g.addColorStop(.64,'#050410ee');g.addColorStop(1,'#03041400')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
}
// Cross-sections [z, half-width, base, crown height, lateral centre].
function loft(b,sections,color){
  const points=[]
  for(const [z,w,bottom,top,x=0] of sections){
    const h=top-bottom
    for(const [u,v] of [[-1,.2],[-.98,.63],[-.78,.91],[-.43,1],[.43,1],[.78,.91],[.98,.63],[1,.2],[.72,0],[-.72,0]]){
      points.push(x+w*u,bottom+v*h,z)
    }
  }
  const indices=[],end=points.length/3-10
  for(let j=0;j<end;j+=10)for(let i=0;i<10;i++){
    const a=j+i,d=j+(i+1)%10
    indices.push(a,a+10,d,d,a+10,d+10)
  }
  for(let i=1;i<9;i++)indices.push(0,i,i+1,end,end+i+1,end+i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals()
  b.add(g,color)
}
export function formula(paint,detail=false){
  maps()
  const group=new T.Group(),b=batch(!detail),{box,ball,rod}=b
  const accent=detail?0xffaf31:white
  // Floor, diffuser, survival cell and tapered nose.
  box(0,.118,.24,1.81,.085,2.9,carbon)
  box(0,.176,1.83,1.44,.07,1.05,dark,-.14)
  for(let i=-4;i<=4;i++)box(i*.16,.165,2.12,.023,.2,.57,carbon)
  loft(b,[[-2.66,.09,.185,.245],[-2.51,.128,.195,.303],[-1.73,.176,.34,.495],[-1.02,.302,.28,.63],[-.65,.365,.13,.67],[.39,.39,.13,.73],[1.37,.27,.14,.56],[2.03,.16,.2,.46]],paint)
  loft(b,[[.14,.4,.46,.68],[.31,.35,.48,.98],[.53,.318,.48,1.04],[1.32,.17,.39,.76],[1.93,.09,.33,.55]],paint)
  loft(b,[[.36,.052,.74,1.094],[.76,.041,.77,1.06],[1.66,.025,.55,.74]],carbon)
  ball(0,1.006,.375,.141,.13,.205,paint)
  ball(0,1.004,.259,.104,.092,.122,dark)
  box(0,1.166,.405,.28,.033,.074,accent)
  box(0,1.126,.405,.055,.073,.05,carbon)
  // A fine gold line along the centre spine and the black engine cover.
  loft(b,[[.52,.046,1.01,1.048],[.84,.05,.913,.951],[1.34,.026,.734,.777],[1.78,.01,.59,.62]],accent)
  rod([0,.583,-1.27],[0,.876,-1.305],.007,carbon,.004,6)
  // Cockpit, gold visor, steering wheel, halo and mirrors.
  ball(0,.667,-.159,.3,.095,.518,dark)
  ball(0,.825,-.033,.186,.204,.206,detail?0xffce31:white)
  ball(0,.93,-.042,.166,.079,.179,carbon)
  ball(0,.963,-.042,.132,.057,.145,paint)
  ball(0,.848,-.094,.19,.101,.173,0x101322)
  ball(0,.874,-.116,.183,.022,.156,0x6fd3ff)
  if(!detail)box(0,.72,-.49,.42,.19,.08,carbon,.26)
  rod([0,.636,-.77],[0,.894,-.62],.029,carbon,.022)
  const halo=new T.CatmullRomCurve3([[-.35,.64,.19],[-.342,.865,-.31],[0,.904,-.628],[.342,.865,-.31],[.35,.64,.19]].map(p=>new T.Vector3(...p)))
  b.add(new T.TubeGeometry(halo,24,.031,7,false),carbon)
  for(const s of [-1,1]){
    const side=(z,w,l,h,x)=>[z,w,l,h,x*s]
    loft(b,[side(-.63,.215,.24,.53,.58),side(-.46,.304,.16,.65,.561),side(.125,.31,.14,.622,.561),side(.79,.283,.14,.49,.498),side(1.51,.143,.16,.34,.38)],paint)
    ball(s*.578,.419,-.583,.239,.137,.096,dark)
    box(s*.54,.6,-.573,.52,.035,.168,paint,-.16)
    box(s*.882,.161,.208,.031,.071,2.45,paint)
    box(s*.887,.194,.064,.018,.022,1.92,accent)
    rod([s*.3,.616,-.52],[s*.646,.733,-.503],.017,carbon)
    box(s*.65,.748,-.51,.254,.088,.102,paint,0,s*-.12)
    box(s*.65,.748,-.457,.204,.052,.014,alloy)
    // Multi-element wings and vertical end plates.
    box(s*1.003,.175,-2.412,.049,.253,.63,paint,.065)
    box(s*.969,.127,-2.403,.104,.037,.61,carbon)
    box(s*.527,.898,2.135,.045,.395,.55,paint,-.13)
    rod([s*.11,.349,1.915],[s*.142,.882,2.114],.035,carbon)
    for(const z of [-1.64,1.56]){
      for(const dy of [.22,.45]){
        for(const dz of [-.418,.396])rod([s*.185,dy+.064,z+dz],[s*.858,dy,z],.026,carbon)
      }
      rod([s*.217,.581,z+.175],[s*.812,.233,z],.024,alloy)
    }
    // Raised aerodynamic strakes, narrow livery stripes and end-plate vanes.
    for(const z of [-2.57,-2.435,-2.30])box(s*.828,.232,z,.025,.118,.188,carbon,-.35)
    box(s*.776,.105,-2.696,.41,.016,.034,accent)
    box(s*1.029,.121,-2.42,.014,.064,.571,carbon,.07)
    box(s*1.03,.232,-2.4,.014,.021,.537,accent,.07)
    box(s*.524,.73,2.122,.06,.08,.59,carbon,-.145)
    rod([s*.174,.529,2.014],[s*.481,.701,2.158],.013,alloy)
    loft(b,[side(-.52,.028,.206,.262,.823),side(.05,.025,.197,.251,.864),side(.58,.023,.28,.327,.824),side(1.14,.017,.313,.343,.563)],carbon)
    rod([s*.817,.269,-.496],[s*.871,.249,.035],.011,accent)
    rod([s*.871,.249,.035],[s*.832,.33,.596],.011,accent)
    rod([s*.832,.33,.596],[s*.527,.363,1.175],.012,accent)
    if(detail){
      for(let j=0;j<6;j++){
        const z=.262+j*.067
        box(s*(.664-j*.008),.598-j*.014,z,.188,.014,.029,carbon,.196,-s*.165,.03)
      }
      for(let j=0;j<4;j++)box(s*.9,.17,1.16+j*.053,.07,.06,.021,carbon,-.33)
      plane(group,mark,.84,.16,s*.872,.413,-.011,0,s*Math.PI/2,-.06)
      plane(group,number,.35,.21,s*.553,.92,2.146,0,s*Math.PI/2)
    }
  }
  box(0,.094,-2.541,2.024,.068,.351,carbon,-.072)
  for(let k=0;k<3;k++)box(0,.159+k*.064,-2.494+k*.123,1.966,.043,.158,k===1?paint:carbon,-.22)
  box(0,.263,-2.612,.162,.019,.106,accent,-.31)
  box(0,.741,2.028,1.05,.055,.477,carbon,-.21)
  const flap=new T.Group()
  flap.position.set(0,.957,2.249)
  flap.rotation.x=-.235
  const wing=new T.Mesh(new T.BoxGeometry(1.024,.248,.096),new T.MeshPhongMaterial({color:carbon}))
  flap.add(wing);group.add(flap)
  box(0,1.086,2.28,1.091,.033,.112,paint)
  box(0,1.102,2.32,1.02,.012,.036,accent)
  for(const s of [-1,1]){
    box(.524*s,.93,2.407,.019,.242,.015,0xff3519,-.119)
    box(.453*s,.454,2.19,.033,.122,.169,carbon)
  }
  box(0,.532,2.197,1.025,.085,.232,carbon,-.12)
  rod([0,.404,1.823],[0,.446,2.244],.082,alloy)
  rod([0,.446,2.238],[0,.446,2.253],.066,dark)
  if(detail){
    plane(flap,mark,.85,.156,0,0,.05)
    plane(group,number,.254,.161,0,.451,-2,-Math.PI/2-.21,0,Math.PI)
  }
  // All contact shadows share one texture and render together.
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),detail?6:1)
  const stamp=new T.Object3D()
  stamp.rotation.x=-Math.PI/2
  let shadowCount=0
  function contact(w,l,x,y,z){
    stamp.position.set(x,y,z);stamp.scale.set(w,l,1);stamp.updateMatrix()
    shadows.setMatrixAt(shadowCount++,stamp.matrix)
  }
  group.add(shadows)
  const wheels=[],discs=new T.MeshBasicMaterial({color:0x552b1b})
  for(const z of [-1.64,1.56])for(const s of [-1,1]){
    const wheel=new T.Group(),w=z<0?.33:.43,r=.366
    wheel.position.set(s*(1.052-w/2),r,z)
    const profile=[[0,-.5],[.305,-.5],[.348,-.47],[r,-.36],[r,.36],[.348,.47],[.305,.5],[0,.5]]
    const wheelShape=new T.LatheGeometry(profile.map(([a,y])=>new T.Vector2(a,y*w)),detail?40:16).rotateZ(Math.PI/2)
    if(!detail){
      b.add(wheelShape,0x181920,wheel.position.x,r,z)
      continue
    }
    const tire=new T.Mesh(wheelShape,rubber)
    wheel.add(tire)
    if(detail){
      const rim=batch(),x=s*(w*.5+.006)
      plane(wheel,tyre,.687,.687,x,0,0,0,s*Math.PI/2,0,{alphaTest:.3,transparent:false,depthWrite:true})
      rim.rod([x,0,0],[x+.014*s,0,0],.207,0x12141e,.207,32)
      rim.rod([x+.015*s,0,0],[x+.035*s,0,0],.055,0xbb903d,.045)
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6
        rim.rod([x+.022*s,0,0],[x+.022*s,.193*Math.sin(a),.193*Math.cos(a)],.014,0x3c404c)
      }
      wheel.add(rim.finish())
      const disc=new T.Mesh(new T.TorusGeometry(.174,.018,6,24).rotateY(Math.PI/2),discs)
      disc.position.x=x+.017*s;wheel.add(disc)
      contact(.93,1.02,wheel.position.x,.04,z)
    }
    group.add(wheel);wheels.push(wheel)
  }
  const body=b.finish()
  group.add(body)
  const light=new T.Mesh(new T.BoxGeometry(.127,.178,.045),new T.MeshBasicMaterial({color:0xfb2008}))
  light.position.set(0,.271,2.357);group.add(light)
  contact(3.26,6.56,0,.032,0)
  if(detail)contact(2.65,1.21,0,.041,-2.378)
  const glow=new T.Sprite(new T.SpriteMaterial({map:glare,blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.set(0,.27,2.42);glow.scale.set(.89,.76,1);group.add(glow)
  group.userData={body,wheels,light,discs,glow,flap}
  if(detail){
    let last=-1
    group.userData.number=n=>{
      if(n===last)return
      last=n
      const ctx=number.image.getContext('2d')
      ctx.clearRect(0,0,256,148)
      ctx.fillStyle='white';ctx.font='italic 1000 174px Arial';ctx.textAlign='center'
      ctx.fillText(String(n).padStart(2,'0'),128,136,245)
      number.needsUpdate=true
    }
  }
  return group
}

// Rivals share the chassis, wheels and wing geometry. Only the paint
// attribute and the state of the rear lights need independent storage.
export function copyRival(source){
  const model=new T.Group(),parts=source.userData
  const body=parts.body.clone(),original=body.geometry
  const geometry=body.geometry=new T.BufferGeometry()
  geometry.setIndex(original.index)
  for(const [name,attribute] of Object.entries(original.attributes)){
    geometry.setAttribute(name,name==='color'?attribute.clone():attribute)
  }
  const flap=parts.flap.clone(),glow=parts.glow.clone(),light=parts.light.clone()
  light.material=parts.light.material.clone()
  glow.material=parts.glow.material.clone()
  model.add(body,flap,glow,light)
  for(const child of source.children){
    if(child!==parts.body&&child!==parts.flap&&child!==parts.glow&&child!==parts.light)model.add(child.clone())
  }
  model.userData={body,flap,glow,light}
  return model
}

// Single draw call for the silhouettes down the straight.
export function distantCar(){
  const b=batch(true)
  const paint=0xffffff
  b.box(0,.325,0,1.45,.47,2.8,paint)
  b.box(0,.623,.32,.54,.58,1.62,paint)
  b.box(0,.958,2.13,1.12,.255,.35,0x171723)
  b.box(0,1.09,2.13,1.13,.058,.34,paint)
  b.box(0,.182,-2.29,1.96,.14,.52,0x141421)
  b.box(0,.34,-1.9,.33,.24,1.24,paint)
  b.box(0,.29,2.28,.16,.19,.08,0xff3718)
  for(const sign of [-1,1])for(const z of [-1.64,1.56]){
    b.rod([sign*.642,.362,z],[sign*1.05,.362,z],.366,0x10101b,.366,10)
  }
  return b.finish(new T.MeshBasicMaterial({vertexColors:true}))
}
