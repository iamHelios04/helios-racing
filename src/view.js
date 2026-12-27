import * as T from 'three'
import {at} from './track.js'
import {clusteredInstances} from './mesh.js'
import {road} from './road.js'
import {colors} from './race.js'
import {mumbai} from './mumbai.js'
import {pits} from './landmarks.js'
import {world,randomizer} from './world.js'
import {formula,copyRival,distantCar} from './model.js'
import {particles,bloom} from './effects.js'
import {drivingLine} from './line.js'
import {finishBody,circuitDetails} from './finish.js'
import {carShadow,dash,sunlight} from './lighting.js'
import {ease} from './car.js'
import {aim,shot} from './director.js'
import {atmosphere} from './conditions.js'

export function menuCamera(cam,a,now){
  // Off-axis framing keeps the nose clear of the title on the left.
  const width=cam.aspect
  const t=a.angle+.94+.042*Math.sin(now*.24)
  const distance=Math.max(7.75,14.18/width)
  cam.position.set(a.x-Math.sin(t)*distance,1.43+.084*Math.sin(now*.39),a.z-Math.cos(t)*distance)
  cam.lookAt(a.x,.48,a.z)
  cam.fov=34
  cam.setViewOffset(width,1,-width*.184,-.071,width,1)
  cam.updateProjectionMatrix()
}
export function buildScene(){
  const scene=new T.Scene()
  scene.fog=new T.Fog(0xb9a2a0,82,440)
  const lighting={weather:{value:new T.Vector3()},detail:{value:2},time:{value:0}}
  scene.add(new T.HemisphereLight(0xe4edff,0x766660,1.34))
  for(const [color,power,pos] of [[0xffd3a3,2.34,[.734,.16,.672]],[0xcadcff,.83,[-4,6,-3]]]){
    const lamp=new T.DirectionalLight(color,power)
    lamp.position.set(...pos);scene.add(lamp)
  }
  const pavement=road(scene,lighting)
  const clusters=clusteredInstances(scene)
  const sky=world(scene,clusters)
  const city=mumbai(scene,clusters,randomizer(),lighting)
  pits(scene)
  const rival=formula(colors[1])
  const models=[formula(colors[0],true),rival,...colors.slice(2).map(()=>copyRival(rival))]
  models.forEach((m,i)=>finishBody(m,colors[i?1:0],lighting))
  const detail=circuitDetails(scene,clusters)
  const ghost=new T.Mesh(models[0].userData.body.geometry,new T.MeshBasicMaterial({
    color:0x75fff9,transparent:true,opacity:.26,depthWrite:false
  }))
  for(const wheel of models[0].userData.wheels){
    const m=new T.Mesh(wheel.children[0].geometry,ghost.material)
    m.position.copy(wheel.position)
    ghost.add(m)
  }
  scene.add(...models,ghost)
  const fx=particles(scene),conditions=atmosphere(scene,sky,lighting,models[0])
  return {scene,sky,models,ghost,fx,city,detail,clusters,conditions,lighting}
}
export function view(canvas,renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})){
  const cam=new T.PerspectiveCamera(62,1,.055,680)
  const {scene,sky,models,ghost,fx,city,detail,clusters,conditions,lighting}=buildScene()
  const wheelDisplay=dash(models[0]),sun=sunlight(scene)
  const shadowCar=carShadow(scene,models[0],lighting,renderer)
  const far=distantCar()
  const distant=new T.InstancedMesh(far.geometry,far.material,colors.length-1)
  distant.frustumCulled=false
  distant.instanceMatrix.setUsage(T.DynamicDrawUsage)
  distant.instanceColor=new T.InstancedBufferAttribute(new Float32Array((colors.length-1)*3),3).setUsage(T.DynamicDrawUsage)
  const shade=new T.Color()
  const farPaint=[]
  scene.add(distant)
  const post=bloom(renderer)
  const line=drivingLine(scene)
  let lastShot=-1
  let headroom=0
  let level=2,wasMenu=true,lastDraw=-1,scale=1
  function resize(){
    const ratio=Math.min(devicePixelRatio,[0,.72,1,1.42][level],Math.sqrt([0,640000,1120000,2100000][level]/(innerWidth*innerHeight)))*scale
    renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
    cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
    post.size(canvas.width,canvas.height,level)
    lastDraw=-1
  }
  resize();window.addEventListener('resize',resize)
  const target=new T.Vector3(),localEye=new T.Vector3()
  function put(m,s,d,yaw){
    const a=at(s,d)
    m.position.set(a.x,0,a.z);m.rotation.y=-a.angle-yaw
    return a
  }
  return {renderer,dispose(){
    window.removeEventListener?.('resize',resize)
    const assets=new Set()
    scene.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.isLight)o.shadow?.dispose()
      if(o.geometry)assets.add(o.geometry)
      if(o.material)for(const m of [o.material].flat()){
        assets.add(m);if(m.map)assets.add(m.map)
      }
    })
    lighting.skyline.dispose()
    assets.forEach(a=>a.dispose())
    post.dispose()
    renderer.renderLists?.dispose()
  },quality(n){level=n;scale=1;headroom=0;resize()},
    adapt(fps){
      // Recover gradually only after six stable seconds. This also gives
      // Low a little room to adapt on a hot integrated GPU.
      headroom=fps>=59?headroom+1:0
      const floor=level===1?.78:.82
      const next=fps<53?Math.max(floor,scale-(fps<45?.1:.06)):
        headroom>=3?Math.min(1,scale+.04):scale
      if(next===scale)return false
      headroom=0;scale=next;resize()
      return true
    },
    draw(r,menu,cockpit,dt,now,guide,obscured=false){
    if(menu&&wasMenu&&now-lastDraw<(obscured?.25:1/31))return
    lastDraw=now
    const p=r.p,model=models[0]
    const mode=shot(Number(cockpit),r.clock,p)
    const dress=r.dress||p
    detail(level)
    model.userData.repaint(dress.paint??colors[p.id])
    model.userData.helmet(dress.helmet??r.options?.helmet??0xffce31)
    model.userData.number(dress.number??7)
    let slot=0,farCount=0,paintChanged=false
    city(menu?now:r.clock)
    const a=put(model,menu?-39:p.s,menu?0:p.d,menu?0:p.yaw)
    for(let i=1;i<models.length;i++){
      if(r.cars[slot]===p)slot++
      const c=r.cars[slot++],m=models[i]
      m.visible=!!c&&!menu&&!c.finished&&!c.dnf
      if(m.visible){
        put(m,c.s,c.d,c.yaw)
        const distance2=m.position.distanceToSquared(model.position)
        if(distance2>(level===1?36:level===2?46:78)**2){
          m.visible=false
          if(distance2<260**2){
            m.updateMatrix()
            distant.setMatrixAt(farCount,m.matrix)
            const paint=c.paint??colors[c.id]
            if(paint!==farPaint[farCount]){
              farPaint[farCount]=paint
              distant.setColorAt(farCount,shade.set(paint))
              paintChanged=true
            }
            farCount++
          }
          continue
        }
        const paint=c.paint??colors[c.id]
        m.userData.repaint(paint)
        const aiNumber=c.id*13+5
        m.userData.badge(c.number??(aiNumber===p.number?aiNumber+1:aiNumber),paint)
        m.userData.flap.rotation.x=c.drs?-1.39:-.235
        const braking=c.brake>.15
        m.userData.glow.material.opacity=braking?.65:.074
        m.userData.light.material.color.setRGB(braking?2.4:.62,.014,.004)
      }
    }
    distant.visible=farCount>0
    distant.count=farCount
    if(farCount){
      distant.instanceMatrix.clearUpdateRanges()
      distant.instanceMatrix.addUpdateRange(0,farCount*16)
      distant.instanceMatrix.needsUpdate=true
      if(paintChanged)distant.instanceColor.needsUpdate=true
    }
    const g=r.ghost
    ghost.visible=!menu&&!!g
    if(ghost.visible){
      put(ghost,g.s,g.d,g.yaw)
      ghost.visible=ghost.position.distanceToSquared(model.position)>8
    }
    const {wheels,discs,light,glow,flap}=model.userData
    model.userData.compound(p.tyre)
    glow.material.opacity=menu?.09:.17+p.brake*.63
    flap.rotation.x=ease(flap.rotation.x,!menu&&p.drs?-1.39:-.235,17,dt)
    for(let i=0;i<4;i++){
      wheels[i].scale.set(1,1-.012*p.brake,1-.012*p.brake)
      if(!menu)wheels[i].rotation.x-=(p.v+(p.spin||0)*11)*dt/.366
      wheels[i].rotation.order='YXZ'
      if(i<2)wheels[i].rotation.y=menu?.09:-p.steer*.23
    }
    light.material.color.setRGB(!menu&&p.brake>.15?3:.8,.009,.004)
    // Incandescence tracks accumulated heat, including the cool-down on straights.
    const heat=menu?0:T.MathUtils.smoothstep(p.brakeTemp??240,430,1010)
    discs.color.setRGB(.025+1.8*heat,.022+.33*heat*heat,.023+.018*heat)
    model.userData.body.position.y=menu?0:.004*Math.sin(now*33)*p.v/90+(p.kerb?.018:0)
    model.userData.body.rotation.x=menu?0:-.004*(p.accG||0)
    model.userData.body.rotation.z=menu?0:-.004*(p.latG||0)
    if(menu){
      menuCamera(cam,a,now)
      if(r.dress){
        const t=now*.28
        cam.position.set(a.x+Math.sin(t)*8.2,1.64,a.z+Math.cos(t)*8.2)
        cam.lookAt(a.x,.55,a.z)
      }
    }else{
      if(wasMenu)cam.clearViewOffset()
      const v=p.v/92
      const shake=(Math.max(0,v-.62)*.055+(p.kerb?.056:p.off?.078:0)*v+p.hit*.27)
      const fov=aim(cam,target,p,a,mode,r.orbit||[0,.38,12],now)
      if(mode<5&&r.options?.motion!==false){
        cam.position.y+=(Math.random()-.5)*shake
        cam.position.x+=(Math.random()-.5)*shake
      }
      cam.fov=wasMenu||lastShot!==mode||mode===5?fov:ease(cam.fov,fov,6,dt)
      lastShot=mode
      cam.updateProjectionMatrix();cam.lookAt(target)
      if(mode<5)cam.rotateZ(p.steer*v*(mode===4?.057:.022))
    }
    // A solid tyre hides its outer hub, brake and lettering from the
    // opposite side. Allow for the front steering angle and protruding nut.
    model.worldToLocal(localEye.copy(cam.position))
    for(const wheel of wheels){
      const {x,z}=wheel.position,angle=wheel.rotation.y
      const across=(localEye.x-x)*Math.cos(angle)-(localEye.z-z)*Math.sin(angle)
      const face=wheel.userData.face
      face.visible=across*Math.sign(x)>Math.abs(face.position.x)-.06
    }
    wheelDisplay(p,(mode===1||mode===4)&&!menu)
    const bright=conditions(r,cam,level,now,menu)
    shadowCar(level,bright)
    clusters.update(cam,level)
    sun(cam,bright?level:1)
    line(p,guide&&!menu&&mode<5&&!p.boxing)
    fx(p,model,menu?1:dt)
    sky.position.set(cam.position.x,0,cam.position.z)
    if(level===3)post.draw(scene,cam,menu||r.options?.motion===false?0:p.v)
    else renderer.render(scene,cam)
    wasMenu=menu
  }}
}
