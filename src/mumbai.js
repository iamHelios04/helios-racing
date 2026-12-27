import * as T from 'three'
import {batch,texture} from './mesh.js'
import {at,length} from './track.js'
import {clearance} from './festival.js'
import {waterfront,localLine} from './waterfront.js'

const shops=[
  ['Helios Chai Point','कटिंग चहा','#9b2030','#ffdf85'],
  ['Pit Stop Vada Pav','गरम वडा पाव','#ffb126','#741b29'],
  ['Sharma Tyre Works','टायर सर्व्हिस','#284ca3','#fff6bd'],
  ['Gully Motors','गली मोटर्स','#0d634f','#fff5b0'],
  ['Turbo Panipuri','पाणीपुरी','#b02363','#fff0be'],
  ['Full Speed Garage','गॅरेज','#28243e','#ffbf43'],
  ['Dadar Juice Centre','ताजा रस','#11787d','#ffed9c'],
  ['Sixth Gear Kulfi','मलाई कुल्फी','#ffdfae','#941745']
]
const fabric=[0xe03c26,0xffb52e,0x3659ac,0x178e68,0xe75783,0xff6a25,0x26999b,0xd54758]
const charcoal=0x211d30,cream=0xffe2aa

// One atlas for all the shop lettering, with the edges padded for mipmaps.
function boards(placements){
  const map=texture(1024,2048,c=>{
    shops.forEach(([name,local,bg,ink],i)=>{
      c.save();c.translate(0,i*256)
      c.fillStyle=bg;c.fillRect(0,0,1024,256)
      c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(16,16,992,224)
      c.fillStyle=ink;c.textAlign='center';c.font='bold 53px sans-serif'
      c.fillText(local,512,87)
      for(const x of [49,697])c.fillRect(x,63,278,4)
      c.font='italic 1000 105px Arial';c.fillText(name.toUpperCase(),512,203,927)
      c.restore()
    })
  })
  map.anisotropy=4
  const pos=[],uv=[],index=[]
  for(const {x,z,rot,id} of placements){
    const start=pos.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(u-.5)*7.2,dz=1.53
      pos.push(x+dx*Math.cos(rot)+dz*Math.sin(rot),3.45+v*1.8,z-dx*Math.sin(rot)+dz*Math.cos(rot))
      uv.push(u,1-(id+.98-v*.96)/8)
    }
    index.push(start,start+1,start+2,start,start+2,start+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
  return new T.Mesh(g,new T.MeshBasicMaterial({map}))
}

function chawl(which,random){
  const paint=['#dd9671','#78aba5','#dcb578','#b98089'][which]
  const map=texture(512,512,c=>{
    function block(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
    block(0,0,512,512,paint)
    for(let i=0;i<420;i++)block(random()*512,random()*512,1+random()*6,random()*63,'#4420340c')
    for(let row=0;row<5;row++){
      const y=row*102
      const shade=c.createLinearGradient(0,y,0,y+80)
      shade.addColorStop(0,'#21172fbc');shade.addColorStop(1,'#34213617')
      block(0,y,512,94,shade)
      for(let x=12;x<512;x+=84){
        const lit=random()>.46
        block(x+2,y+15,56,68,'#25183066')
        block(x,y+11,52,68,'#48283c')
        block(x+4,y+14,44,60,lit?(random()>.5?'#ffd794':'#ffad63'):'#29324a')
        block(x+24,y+13,4,64,'#523045')
        block(x,y+33,50,3,'#523045')
        if(random()>.68){
          block(x+30,y+44,33,23,'#44224099');block(x+28,y+42,32,20,'#ceb8a3')
          for(let j=0;j<4;j++)block(x+30,y+45+j*4,25,2,'#494356')
        }
        if(random()>.58){
          block(x-5,y+1,4,96,'#764b4d');block(x-4,y,2,92,'#d39472')
        }
      }
      block(0,y+59,512,4,'#352239');block(0,y+83,512,5,'#382b40')
      for(let x=2;x<512;x+=10)block(x,y+62,2,24,'#493341')
      for(let i=0;i<7;i++){
        const x=random()*480,col=fabric[Math.floor(random()*8)]
        block(x,y+60,14+random()*19,17+random()*21,'#'+col.toString(16))
        block(x,y+62,12,2,'#ffead1b0')
      }
      block(0,y+91,512,6,'#ffdfb8');block(0,y+97,512,5,'#533445')
    }
  })
  const geo=new T.BoxGeometry(18,17,12)
  // Keep the window texture off the roof and bake directional shade into the sides.
  const colors=[]
  for(const brightness of [.59,.48,.46,.24,1,.61]){
    for(let i=0;i<4;i++)colors.push(brightness,brightness,brightness)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  // Replace roof UVs with a single dark texel on the facade.
  const uv=geo.attributes.uv
  for(let i=8;i<16;i++)uv.setXY(i,.5,.992)
  return new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true}))
}

function balconies(){
  const b=batch(true)
  for(let i=0;i<5;i++){
    b.box(0,i*3.4+.08,6.48,18.2,.19,1.1,0xb69887)
    b.box(0,i*3.4+1.16,6.93,18,.082,.09,charcoal)
  }
  for(let x=-9;x<=9;x+=4.5)b.box(x,8.5,6.94,.105,17,.11,0x524150)
  b.box(0,17.13,0,18.44,.27,12.48,0x9b746d)
  b.box(-3,18.25,1,4,2.45,4,0xa27b69)
  for(const x of [2,5.4]){
    b.rod([x,17.2,-2],[x,19.7,-2],1.35,charcoal,1.23,10)
    b.rod([x,19.7,-2],[x,19.97,-2],1.28,0x363048,.64,10)
  }
  b.rod([-4,19,1],[-4,22.5,1],.04,charcoal)
  b.box(-4,22,1,2,.07,.09,charcoal)
  return b.finish()
}

function stall(id){
  const b=batch(true),red=fabric[id]
  b.box(0,1.78,-.2,6.94,3.56,2.98,charcoal)
  b.box(0,4.32,1.3,7.29,1.89,.4,red)
  b.box(0,3.32,1.3,7.15,.09,.35,cream)
  for(const side of [-1,1])b.box(3.32*side,1.63,2.28,.11,3.26,.11,red)
  for(let i=0;i<14;i++){
    const color=i%2?cream:red
    b.box((i-6.5)*.52,3.14,1.83,.52,.09,1.53,color,.26)
    b.box((i-6.5)*.52,2.87,2.56,.52,.24,.09,color)
  }
  return b.finish()
}

function counter(food){
  const b=batch(true),red=food?0x048484:0xae3521
  if(food){
    b.box(0,1.02,2,6.55,1.86,.87,red)
    b.box(0,1.94,2,6.68,.11,.99,cream)
    b.box(-.7,2.31,1.55,.59,.58,.26,0xd2d4f1)
    b.ball(-.7,2.73,1.58,.18,.21,.18,0x91492a)
    b.rod([-.7,2.83,1.58],[-.7,2.99,1.58],.23,cream,.17)
    b.box(0,1.55,2.45,6.44,.07,.05,0xffb831)
    // Kettle, lid, spout, glasses and trays of snacks.
    b.rod([-1.8,1.98,2],[-1.8,2.49,2],.35,0xbfc3cb,.26,12)
    b.rod([-1.8,2.49,2],[-1.8,2.63,2],.31,charcoal,.07)
    b.rod([-1.6,2.12,2],[-1.13,2.5,2],.12,0xb4a49b,.07)
    for(let j=0;j<6;j++)b.rod([-.85+j*.23,2,2.28],[-.85+j*.23,2.23,2.28],.074,cream,.098)
    for(let j=0;j<7;j++)b.rod([1+j*.25,2,2],[1+j*.25,2.2,2],.153,0xffa731,.11)
  }else{
    b.box(0,2.19,1.34,5.4,.92,.06,0x556578)
    for(let i=0;i<4;i++)b.rod([-2,.28+i*.55,1.94],[-2,.78+i*.55,1.94],.61,0x161421,.61,12)
    b.box(1,1.05,1.97,2.6,2,.94,red)
    for(let i=0;i<4;i++)b.box(1,1.13+i*.21,2.45,2.2,.06,.03,cream)
  }
  return b.finish()
}

function shadow(){
  const map=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,6,32,32,32)
    g.addColorStop(0,'#110e1cdb');g.addColorStop(1,'#110e1c00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  return new T.Mesh(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
}

function rickshaw(){
  const b=batch(true),gold=0xffb809,black=0x151420
  b.box(0,.86,0,1.64,.73,2.79,black)
  b.box(0,1.28,0,1.68,.22,2.83,gold)
  b.box(0,1.68,-1.37,1.61,.88,.14,black)
  b.box(0,1.83,1.19,1.55,.94,.1,0x28445b,-.34)
  b.box(0,2.28,-.11,1.73,.22,2.68,gold)
  b.box(0,2.41,-.17,1.56,.12,2.37,black)
  b.box(0,1.43,-.76,1.55,.41,.36,0x713c32)
  b.box(0,.93,1.43,.65,.17,.08,gold)
  for(const side of [-1,1]){
    for(const z of [-1.28,.19,1.13])b.box(.794*side,1.78,z,.076,.94,.081,gold,z>1?-.34:0)
    b.ball(side*.51,1.05,1.413,.145,.14,.11,cream)
    b.rod([side*.54,1.82,1.22],[side*.93,1.95,1.24],.032,black)
    b.box(side*.97,1.98,1.24,.16,.22,.081,black)
  }
  for(const [x,z] of [[0,1.32],[-.76,-.92],[.76,-.92]]){
    b.rod([x-.145,.39,z],[x+.145,.39,z],.39,black,.39,12)
    b.rod([x-.15,.39,z],[x+.15,.39,z],.21,0x807786,.21,10)
  }
  return b.finish()
}

function palm(){
  const b=batch(true)
  b.rod([0,0,0],[.42,5,0],.36,0x51333a,.24)
  b.rod([.42,5,0],[1.29,9.1,0],.24,0x674338,.17)
  for(let i=0;i<11;i++){
    const a=i*2.4,h=i%3*.59
    const leaf=(r,y)=>[1.29+r*Math.cos(a),9.1+y,r*Math.sin(a)]
    const col=[0x146655,0x1b463c,0x3a7548][i%3]
    b.rod(leaf(0,0),leaf(2,.53+h),.17,col,.56,4)
    b.rod(leaf(2,.53+h),leaf(4.7-h,h*1.9-1.85),.56,col,.018,4)
  }
  return b.finish()
}

// Alpha-tested pennants, festoons and bulbs share a single draw call.
function bunting(){
  const map=texture(2048,256,c=>{
    const y=x=>35+111*(1-((x-1024)/1024)**2)
    const colors=['#ff7932','#ffd442','#fff5cc','#4bffde','#fa527c']
    c.strokeStyle='#342038';c.lineWidth=5;c.beginPath()
    for(let x=0;x<=2048;x+=16)c.lineTo(x,y(x))
    c.stroke()
    for(let i=0;i<64;i++){
      const x=i*32+16
      if(i%2){
        c.fillStyle=colors[(i+1)%5]
        c.beginPath();c.moveTo(x-22,y(x-22));c.lineTo(x+22,y(x+22));c.lineTo(x+5,y(x)+67);c.fill()
      }else{
        c.shadowBlur=13;c.shadowColor=c.fillStyle=colors[i%5]
        c.beginPath();c.arc(x,y(x)+9,10,0,7);c.fill()
        c.shadowBlur=0;c.fillStyle='#fffbd3';c.beginPath();c.arc(x,y(x)+9,6,0,7);c.fill()
      }
    }
  })
  return new T.Mesh(new T.PlaneGeometry(31,3.875),new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.16}))
}

function kites(scene){
  const sail=texture(128,256,c=>{
    c.fillStyle='#ff3929'
    c.beginPath();c.moveTo(64,0);c.lineTo(128,64);c.lineTo(64,128);c.lineTo(0,64);c.fill()
    c.fillStyle='#ffbf18'
    c.beginPath();c.moveTo(64,0);c.lineTo(128,64);c.lineTo(64,128);c.fill()
    c.fillStyle='#ffefd9';c.fillRect(62,0,4,128);c.fillRect(0,61,128,4)
    c.strokeStyle='#fff0bf';c.lineWidth=3;c.beginPath();c.moveTo(64,125)
    for(let i=0;i<7;i++){
      const x=64+14*Math.sin(i),y=125+i*20
      c.lineTo(x,y);c.fillStyle=i%2?'#ff4334':'#13e0c7';c.fillRect(x-12,y,24,8)
    }
    c.stroke()
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(3.3,6.6),new T.MeshBasicMaterial({map:sail,side:T.DoubleSide,alphaTest:.3}),36)
  mesh.name='Patang';mesh.frustumCulled=false;scene.add(mesh)
  const spots=Array.from({length:mesh.count},(_,i)=>at(93+Math.floor(i/3)*length/12+(i%3)*17,Math.sin(i*17)*32))
  const dummy=new T.Object3D()
  return now=>{
    spots.forEach((p,i)=>{
      const t=now*.65+i*1.7
      dummy.position.set(p.x+Math.sin(t)*4,18+i%3*4+Math.cos(t)*2,p.z+Math.sin(t*.53)*3)
      dummy.rotation.set(.21*Math.cos(t),-p.angle+.38*Math.sin(t),.4*Math.cos(t))
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function mumbai(scene,clusters,random,lighting){
  // Each prefab shares geometry across the lap. The culler packs only nearby cells.
  const prototypes=new Map(),signs=[]
  function put(name,create,p,y,rot,range,sx=1,sy=sx,sz=sx){
    if(!prototypes.has(name))prototypes.set(name,{model:create(),range,poses:[]})
    prototypes.get(name).poses.push(new T.Matrix4().makeRotationY(rot).scale(new T.Vector3(sx,sy,sz)).setPosition(p.x,y,p.z))
  }
  const near=[75,110,155],mid=[145,185,255],far=[275,380,445]
  const coast=(s,side)=>side<0&&s>38&&s<470
  const pits=(s,side)=>side>0&&s>0&&s<211
  const stands=(s,side)=>side<0&&s>2430&&s<2590
  for(let i=0;i<length/22-1;i++){
    const s=i*22
    for(const side of [-1,1]){
      if(coast(s,side))continue
      const d=pits(s,side)||stands(s,side)?48:33+random()*6
      const p=at(s,d*side),rot=-p.angle-side*Math.PI/2
      if(Math.abs(p.x-292)<18||!clearance(p.x,p.z,27)||p.x< -45)continue
      const which=Math.floor(random()*4),height=.75+random()*.9
      // Keep the western market on a paved quay above the water plane.
      if(p.x< -17)put('Quay',()=>new T.Mesh(new T.BoxGeometry(23,.38,17),new T.MeshBasicMaterial({color:0x675259})),p,-.19,rot,far)
      put('Housing '+which,()=>chawl(which,random),p,8.5*height,rot,far,1,height,1)
      put('Balconies',balconies,p,0,rot,[0,105,175],1,height,1)
    }
  }
  let nextShop=1
  for(let s=-147;s<length-170;s+=32){
    for(const side of [-1,1]){
      if(pits(s,side)||stands(s,side)||Math.abs(s-300)<28)continue
      const p=at(s,side*20.9)
      if(!clearance(p.x,p.z,18)||Math.abs(p.x-292)<9)continue
      if(coast(s,side)||s>770&&s<1050||s>1550&&s<1810||s>2510&&s<2890||(s!==-51&&random()<.19)){
        put('Coconut palms',palm,p,0,random()*6,mid,.85+random()*.58)
        continue
      }
      // Frame the grid and the garage camera with the two signature stalls.
      const grid=s===-51
      const id=grid?(side===1?0:1):nextShop++%shops.length
      const rot=-p.angle-side*(grid&&side===1?1.55:.94)
      put(shops[id][0],()=>stall(id),p,0,rot,far)
      const food=![2,3,5].includes(id)
      put(food?'Tapri counters':'Workshop tools',()=>counter(food),p,0,rot,near)
      put('Street shadows',shadow,p,-.01,rot,mid,10,1,8)
      signs.push({...p,rot,id})
      const a=at(s+10,side*17.8)
      if(clearance(a.x,a.z,16)&&Math.abs(a.x-292)>8){
        put('Auto-rickshaws',rickshaw,a,-.035,-a.angle-side*.48,near,1.12)
        put('Street shadows',shadow,a,-.02,-a.angle-side*.48,near,3.8,1,5.2)
      }
    }
  }
  for(const start of [-112,476,1080,1350,1840,2180,2720,2990,3280]){
    for(let j=0;j<5;j++){
      const s=start+j*21,p=at(s)
      if(Math.abs(p.x-292)<22||Math.abs(s-length/3)<12||Math.abs(s-length*2/3)<12)continue
      put('Festival lights',bunting,p,7.67+j%2*.55,-p.angle,mid)
      for(const side of [-1,1])put('Festoon poles',()=>new T.Mesh(new T.BoxGeometry(.11,10.5,.11),new T.MeshBasicMaterial({color:charcoal})),at(s,side*15.5),4.9,0,mid)
    }
  }
  scene.add(boards(signs))
  for(const [name,{model,range,poses}] of prototypes){
    const mesh=new T.InstancedMesh(model.geometry,model.material,poses.length)
    mesh.name=name
    poses.forEach((pose,i)=>mesh.setMatrixAt(i,pose))
    clusters.add(mesh,range)
  }
  waterfront(scene,lighting)
  const train=localLine(scene),fly=kites(scene)
  return now=>{train(now);fly(now)}
}
