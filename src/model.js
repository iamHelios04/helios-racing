import * as T from 'three'
import {batch,texture,plane} from './mesh.js'
import {runningGear} from './wheels.js'
const carbon=0x11121c,dark=0x05060b,alloy=0x798398,white=0xfff5e9
let mark,number,shadow,glare,leds
function maps(){
  if(mark)return
  leds=texture(80,112,c=>{
    c.fillStyle='#180905';c.fillRect(0,0,80,112)
    for(let y=8;y<112;y+=16)for(let x=8;x<80;x+=16){
      c.fillStyle='#fff';c.beginPath();c.arc(x,y,6.7,0,7);c.fill()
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
// Spanwise stations describe the sweep, rise and chord of a curved wing.
function blade(b,stations,color){
  const points=[],indices=[]
  const section=[[0,0],[.09,.013],[.38,.013],[.81,.007],[1,0],[.72,-.008],[.29,-.015],[.06,-.012]]
  for(const [x,y,z,chord,rise] of stations){
    const start=points.length/3
    for(const [u,v] of section)points.push(x,y+u*u*rise+v,z+chord*u)
    if(!start)continue
    for(let i=0;i<8;i++){
      const a=start+i,d=start+(i+1)%8
      indices.push(a-8,d-8,a,a,d-8,d)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals()
  b.add(g,color)
}

// Body-coloured end plates, cut to follow the wing tips.
function plate(b,x,outline,width,color){
  const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(-z,y)))
  const g=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false}).rotateY(Math.PI/2)
  g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  b.add(g,color,x-width/2)
}
// The number is painted onto the moving flap itself. Each rival keeps one
// small decal, refreshed only when its number or livery changes.
function rivalWing(flap){
  const wing=flap.children[0]
  const map=texture(384,96,()=>{})
  wing.material=new T.MeshBasicMaterial({map})
  let lastNumber,lastPaint
  return (n,paint)=>{
    if(lastNumber===n&&lastPaint===paint)return
    lastNumber=n;lastPaint=paint
    const c=map.image.getContext('2d')
    const color=new T.Color(paint)
    c.fillStyle='#10111b';c.fillRect(0,0,384,96)
    c.fillStyle='#'+color.getHexString()
    c.fillRect(0,0,384,7)
    c.beginPath();c.moveTo(276,0);c.lineTo(384,0);c.lineTo(384,96);c.lineTo(244,96);c.fill()
    c.font='italic 1000 64px Arial';c.textAlign='center'
    c.fillStyle='#f9faff';c.fillText('HELIOS',133,72,222)
    c.fillStyle=color.r*.213+color.g*.715+color.b*.072>.27?'#10111b':'#fff'
    c.font='italic 1000 82px Arial';c.fillText(String(n).padStart(2,'0'),320,79,105)
    map.needsUpdate=true
  }
}
export function formula(paint,detail=false){
  maps()
  const group=new T.Group(),b=batch(!detail),{box,ball,rod}=b
  const accent=detail?0xffaf31:white
  // Floor, diffuser, survival cell and tapered nose.
  box(0,.118,.24,1.81,.085,2.9,carbon)
  if(detail){
    box(0,.264,2.343,.19,.238,.104,dark)
    box(0,.373,2.375,.184,.014,.067,alloy)
    for(const s of [-1,1]){
      rod([s*.22,.28,1.66],[s*.268,.47,2.103],.021,alloy)
      box(s*.392,.303,2.13,.53,.028,.55,carbon,-.27)
      box(s*.521,.201,2.35,.27,.018,.115,alloy,-.21)
    }
  }
  box(0,.176,1.83,1.44,.07,1.05,dark,-.14)
  for(let i=-4;i<=4;i++)box(i*.16,.174,2.046,.019,.183,.514,carbon,-.116)
  loft(b,[[-2.66,.09,.185,.245],[-2.51,.128,.195,.303],[-1.73,.176,.34,.495],[-1.02,.302,.28,.63],[-.65,.365,.13,.67],[.39,.39,.13,.73],[1.37,.27,.14,.56],[2.03,.16,.2,.46]],paint)
  loft(b,[[.14,.365,.46,.68],[.31,.324,.48,.925],[.48,.298,.46,1.011],[.73,.266,.42,.979],
    [1.04,.204,.36,.859],[1.32,.152,.34,.728],[1.7,.114,.31,.573],[1.93,.09,.33,.508]],paint)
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
  ball(0,.874,-.116,.183,.016,.156,0x48889d)
  if(detail){
    ball(0,.793,-.066,.181,.025,.184,carbon)
    for(const side of [-1,1]){
      rod([.179*side,.85,-.087],[.192*side,.85,-.087],.022,alloy)
      rod([.192*side,.85,-.087],[.195*side,.85,-.087],.011,carbon)
    }
  }
  if(!detail)box(0,.72,-.49,.42,.19,.08,carbon,.26)
  rod([0,.636,-.77],[0,.894,-.62],.029,carbon,.022)
  const halo=new T.CatmullRomCurve3([[-.35,.64,.19],[-.342,.865,-.31],[0,.904,-.628],[.342,.865,-.31],[.35,.64,.19]].map(p=>new T.Vector3(...p)))
  b.add(new T.TubeGeometry(halo,24,.031,7,false),carbon)
  for(const s of [-1,1]){
    const side=(z,w,l,h,x)=>[z,w,l,h,x*s]
    loft(b,[side(-.628,.208,.393,.537,.577),side(-.543,.288,.326,.597,.579),
      side(-.402,.314,.236,.635,.564),side(-.17,.316,.185,.646,.563),
      side(.17,.301,.167,.609,.559),side(.52,.271,.17,.544,.536),
      side(.85,.242,.177,.437,.463),side(1.19,.181,.168,.366,.374),side(1.54,.129,.16,.298,.29)],paint)
    loft(b,[side(-.648,.194,.406,.529,.59),side(-.616,.219,.378,.541,.581),side(-.564,.213,.361,.548,.571)],dark)
    box(s*.576,.56,-.602,.438,.025,.132,carbon,-.15)
    box(s*.882,.161,.208,.031,.071,2.45,paint)
    box(s*.887,.194,.064,.018,.022,1.92,accent)
    rod([s*.3,.616,-.52],[s*.646,.733,-.503],.017,carbon)
    box(s*.65,.748,-.51,.254,.088,.102,paint,0,s*-.12)
    box(s*.65,.748,-.457,.204,.052,.014,alloy)
    // Multi-element wings and vertical end plates.
    if(detail){
      plate(b,s*1.001,[[-2.697,.078],[-2.674,.142],[-2.53,.192],[-2.29,.302],
        [-2.18,.293],[-2.14,.168],[-2.21,.074]],.03,carbon)
      plate(b,s*1.019,[[-2.631,.143],[-2.33,.242],[-2.184,.265],[-2.175,.23],[-2.39,.184]],.008,paint)
      plate(b,s*.526,[[1.862,.779],[1.908,.867],[2.04,1.032],[2.17,1.097],
        [2.395,1.094],[2.375,.828],[2.24,.713],[2.025,.703]],.034,paint)
      plate(b,s*.545,[[1.909,.812],[2.092,.977],[2.226,1.059],[2.39,1.065],
        [2.365,.833],[2.243,.753],[2.01,.755]],.007,carbon)
      rod([s*.55,.79,2.024],[s*.55,.764,2.234],.008,accent)
      rod([s*.55,.764,2.234],[s*.55,.843,2.366],.008,accent)
    }else{
      box(s*1.003,.175,-2.412,.049,.223,.57,paint,-.095)
      plate(b,s*.527,[[1.875,.796],[2.12,1.082],[2.389,1.082],[2.365,.804],[2.196,.717],[2,.717]],.039,paint)
      box(s*.55,.88,2.195,.011,.096,.28,carbon,-.12)
      rod([s*.116,.403,1.846],[s*.116,.445,2.237],.031,alloy)
    }
    box(s*.969,.085,-2.403,.106,.021,.595,carbon)
    rod([s*.11,.349,1.915],[s*.142,.882,2.114],.035,carbon)
    for(const z of [-1.64,1.56]){
      for(const dy of [.22,.45]){
        for(const dz of [-.418,.396]){
          // Tuck the wishbones into the taper of the nose and rear cell.
          const front=z<0,tip=front&&dz<0
          const y=tip?(dy<.4?.316:.393):dy+(front?.092:.026)
          rod([s*(tip?.092:front?.15:.081),y,z+dz],[s*.858,dy,z],.022,carbon)
        }
      }
      rod([s*.113,z<0?.5:.439,z+.175],[s*.812,.233,z],.021,alloy)
    }
    // Raised aerodynamic strakes, narrow livery stripes and end-plate vanes.
    for(const z of [-2.57,-2.435,-2.30])box(s*.828,.181+(z+2.57)*.29,z,.013,.085,.138,carbon,-.35)
    box(s*.776,.106,-2.655,.41,.012,.024,accent)
    box(s*1.023,.127,-2.446,.012,.012,.428,accent,-.078)
    box(s*.524,.73,2.122,.06,.08,.59,carbon,-.145)
    rod([s*.174,.529,2.014],[s*.481,.701,2.158],.013,alloy)
    loft(b,[side(-.52,.028,.176,.231,.823),side(.05,.025,.174,.214,.864),side(.58,.023,.222,.28,.824),side(1.14,.017,.26,.3,.563)],carbon)
    rod([s*.821,.227,-.496],[s*.884,.212,.035],.007,accent)
    rod([s*.884,.212,.035],[s*.832,.282,.596],.007,accent)
    rod([s*.832,.282,.596],[s*.527,.312,1.175],.007,accent)
    if(detail){
      for(let j=0;j<6;j++){
        const z=.262+j*.067
        box(s*(.647-j*.009),.59-j*.014,z,.166,.014,.028,carbon,.196,-s*.165,-s*.094)
      }
      for(let j=0;j<4;j++)box(s*.9,.17,1.16+j*.053,.07,.06,.021,carbon,-.33)
      plane(group,number,.241,.142,s*.551,.91,2.212,0,s*Math.PI/2)
    }
  }
  if(detail){
    const span=[-1,-.9,-.74,-.56,-.34,-.16,0,.16,.34,.56,.74,.9,1]
    for(let k=0;k<4;k++){
      blade(b,span.map(x=>{
        const u=Math.abs(x),arch=Math.sin(Math.PI*u)
        return [x,.089+.018*u+.009*arch+k*(.048+.017*arch-.006*u),-2.711+.056*u+k*.122,
          k?.155:.206,.029+arch*.019]
      }),[carbon,paint,carbon,paint][k])
    }
    blade(b,span.map(x=>[x*.525,.705+.07*x*x,1.858+.054*x*x,.365-.058*x*x,.109]),carbon)
    blade(b,span.map(x=>[x*.507,.50+.039*x*x,2.056,.233,.08]),carbon)
  }else{
    box(0,.094,-2.541,2.024,.068,.351,carbon,-.072)
    for(let k=0;k<3;k++)box(0,.159+k*.064,-2.494+k*.123,1.966,.043,.158,k===1?paint:carbon,-.22)
    box(0,.741,2.028,1.05,.055,.477,carbon,-.21)
    box(0,.532,2.197,1.025,.085,.232,carbon,-.12)
  }
  box(0,.263,-2.612,.162,.019,.106,accent,-.31)
  const flap=new T.Group()
  flap.position.set(0,.957,2.249)
  flap.rotation.x=-.235
  const wing=new T.Mesh(new T.BoxGeometry(1.024,.248,.096),new T.MeshPhongMaterial({color:carbon}))
  if(!detail){
    // Print only on the rear face of the flap, leaving its edges carbon.
    const {normal,uv}=wing.geometry.attributes
    for(let i=0;i<uv.count;i++)if(normal.getZ(i)<.9)uv.setXY(i,.03,.15)
  }
  flap.add(wing);group.add(flap)
  box(0,1.086,2.28,1.091,.033,.112,paint)
  box(0,1.102,2.32,1.02,.012,.036,accent)
  for(const s of [-1,1]){
    if(!detail)box(.524*s,.93,2.407,.019,.242,.015,0xff3519,-.119)
    box(.453*s,.454,2.19,.033,.122,.169,carbon)
  }
  rod([0,.404,1.823],[0,.446,2.291],.084,alloy)
  rod([0,.446,2.289],[0,.446,2.301],.069,dark)
  if(detail){
    plane(flap,mark,.76,.138,0,0,.05)
    for(const s of [-1,1]){
      box(.524*s,.93,2.406,.033,.291,.014,dark,-.119)
      for(let i=0;i<7;i++)box(.524*s,.823+i*.034,2.427-i*.004,.019,.021,.008,0xff4924)
      rod([s*.115,.431,1.97],[s*.115,.431,2.219],.029,alloy)
      rod([s*.115,.431,2.219],[s*.115,.431,2.223],.021,dark)
    }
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
  const {wheels,discs,compound}=runningGear(group,b,detail,contact)
  const body=b.finish()
  group.add(body)
  const light=new T.Mesh(new T.BoxGeometry(.127,.178,.045),new T.MeshBasicMaterial({color:0xfb2008,map:leds}))
  light.position.set(0,.271,2.42);group.add(light)
  contact(3.26,6.56,0,.032,0)
  if(detail)contact(2.65,1.21,0,.041,-2.378)
  const glow=new T.Sprite(new T.SpriteMaterial({map:glare,blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.set(0,.27,2.46);glow.scale.set(.59,.53,1);group.add(glow)
  group.userData={body,wheels,light,discs,glow,flap,compound,mark}
  if(!detail)group.userData.badge=rivalWing(flap)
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
  model.userData={body,flap,glow,light,mark,badge:rivalWing(flap)}
  return model
}

// Single draw call for the silhouettes down the straight.
export function distantCar(){
  const b=batch(true)
  const paint=0xffffff
  b.box(0,.145,.16,1.77,.128,2.97,carbon)
  loft(b,[[-1.52,.205,.22,.48],[-.51,.825,.17,.614],[.35,.793,.17,.581],[1.63,.21,.175,.381]],paint)
  loft(b,[[-.56,.21,.41,.672],[.394,.325,.413,1.069],[1.86,.104,.29,.553]],paint)
  b.box(0,1.146,.37,.26,.055,.087,white)
  b.box(0,.849,-.087,.324,.26,.34,carbon)
  b.box(0,.678,2.114,1.033,.061,.275,carbon)
  b.box(0,.275,2.046,1.295,.152,.586,carbon)
  b.box(0,.438,2.138,.177,.18,.351,alloy)
  for(const s of [-1,1]){
    b.box(s*.529,.907,2.146,.066,.412,.475,paint)
    b.box(s*.172,.622,2.094,.046,.434,.1,carbon)
    b.box(s*.638,.738,-.51,.248,.108,.112,paint)
  }
  b.box(0,.958,2.13,1.01,.255,.35,0x171723)
  b.box(0,.95,2.312,.634,.059,.012,white)
  b.box(0,1.09,2.13,1.13,.058,.34,paint)
  b.box(0,.182,-2.29,1.96,.14,.52,0x141421)
  b.box(0,.34,-1.9,.33,.24,1.24,paint)
  b.box(0,.29,2.28,.16,.19,.08,0xff3718)
  for(const sign of [-1,1])for(const z of [-1.64,1.56]){
    b.rod([sign*.642,.362,z],[sign*1.05,.362,z],.366,0x10101b,.366,10)
  }
  return b.finish(new T.MeshLambertMaterial({vertexColors:true}))
}
