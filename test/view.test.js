import {test} from 'node:test'
import assert from 'node:assert/strict'
import {view} from '../src/view.js'
import {Race} from '../src/race.js'

// Run the actual geometry, camera and effects code with a recording renderer.
// Shader compilation, fill rate and Safari permissions need physical hardware.
test('menu, chase, cockpit and quality changes produce valid scenes',()=>{
  const ctx=new Proxy({},{get(o,k){return o[k]||(()=>ctx)}})
  ctx.createImageData=(w,h)=>({data:new Uint8Array(w*h*4)})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.window={addEventListener(){}}
  Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:2})
  const canvas={}
  const calls=[]
  const renderer={
    setDrawingBufferSize(w,h,ratio){canvas.width=Math.floor(w*ratio);canvas.height=Math.floor(h*ratio)},
    setRenderTarget(){},
    render(scene,cam){
      cam.updateMatrixWorld()
      assert.ok(cam.projectionMatrix.elements.every(Number.isFinite))
      scene.updateMatrixWorld()
      scene.traverseVisible(o=>{
        if(!o.geometry)return
        if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
        assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      })
      calls.push(cam.position.y)
    }
  }
  const display=view(canvas,renderer)
  const r=new Race({})
  display.draw(r,true,false,.016,0,true)
  assert.equal(calls.length,1)
  display.quality(3)
  display.draw(r,false,false,.016,.2,true)
  assert.equal(calls.length,5)
  assert.ok(calls[1]>2)
  display.quality(1)
  assert.ok(canvas.width*canvas.height<650000)
  r.p.hit=.5
  display.draw(r,false,true,.016,.4,false)
  assert.equal(calls.length,6)
  assert.ok(calls[5]<1.2)
})

test('scenery culling restores objects when the camera turns and avoids redundant uploads',async()=>{
  const T=await import('three')
  const {clusteredInstances}=await import('../src/mesh.js')
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,400)
  const clusters=clusteredInstances(scene)
  const trees=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),100)
  for(let i=0;i<100;i++)trees.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,i<60?-140:140))
  clusters.add(trees)
  clusters.update(cam)
  assert.equal(trees.count,60)
  const version=trees.instanceMatrix.version
  clusters.update(cam)
  assert.equal(trees.instanceMatrix.version,version)
  cam.rotation.y=Math.PI
  clusters.update(cam)
  assert.equal(trees.count,40)
  assert.equal(trees.instanceMatrix.array[14],140)
  cam.rotation.y=Math.PI/2
  clusters.update(cam)
  assert.equal(trees.visible,false)
  cam.rotation.y=0
  clusters.update(cam)
  assert.equal(trees.visible,true)
  assert.equal(trees.count,60)
})

test('Mumbai scenery, animated local line and a visible, updating cockpit display',async()=>{
  const T=await import('three')
  const labels=[]
  const ctx=new Proxy({fillText(value){labels.push(String(value))}},{get(o,k){return o[k]||(()=>ctx)}})
  ctx.createImageData=(w,h)=>({data:new Uint8Array(w*h*4)})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.window={addEventListener(){},removeEventListener(){}}
  Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:2})
  let scene,cam
  const display=view({},{setDrawingBufferSize(){},render(world,camera){
    scene=world;cam=camera;cam.updateMatrixWorld();scene.updateMatrixWorld()
  }})
  const r=new Race({}),p=r.p
  function frame(){
    labels.length=0
    display.draw(r,false,1,.016,r.clock,false)
  }
  frame()
  for(const label of ['Helios Chai Point','Pit Stop Vada Pav','Sharma Tyre Works','Gully Motors',
    'Turbo Panipuri','Full Speed Garage','Auto-rickshaws','Patang','Festival lights','Housing 0']){
    assert.ok(scene.getObjectByName(label),label)
  }
  const train=scene.getObjectByName('Mumbai Local'),z=train.position.z
  const screen=scene.getObjectByName('Wheel display'),face=screen.material.map
  const version=face.version
  frame()
  assert.equal(face.version,version)
  r.clock+=1;p.rpm=10201
  frame()
  assert.ok(labels.includes('10201'))
  assert.equal(face.version,version+1)
  assert.notEqual(train.position.z,z)
  p.gear=5;p.v=51
  frame()
  assert.ok(labels.includes('5')&&labels.includes('184'))
  // The gear, speed and tachometer must stay inside the driver's view,
  // clear of both the halo and the driver's hands at full steering lock.
  const ray=new T.Raycaster()
  ray.near=cam.near
  for(const steer of [-1,0,1]){
    p.steer=steer;frame()
    for(const x of [-.1,0,.1])for(const y of [-.04,0,.04]){
      const ndc=screen.localToWorld(new T.Vector3(x,y,0)).project(cam)
      assert.ok(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1)
      ray.setFromCamera(ndc,cam)
      assert.ok(ray.intersectObject(screen.parent.parent)[0]?.object===screen)
    }
  }
  display.dispose()
})

test('rival wing numbers, visible hubs, tyre tread and hot brakes update independently',()=>{
  const ctx=new Proxy({},{get(o,k){return o[k]||(()=>ctx)}})
  ctx.createImageData=(w,h)=>({data:new Uint8Array(w*h*4)})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.window={addEventListener(){},removeEventListener(){}}
  Object.assign(globalThis,{innerWidth:1440,innerHeight:900,devicePixelRatio:1})
  let player,rivals
  const display=view({},{setDrawingBufferSize(){},render(scene){
    player=scene.children.find(m=>m.userData.compound&&m.userData.number).userData
    rivals=scene.children.filter(m=>m.userData.badge).map(m=>m.userData)
  }})
  const r=new Race({})
  r.p.tyre='Medium'
  display.draw(r,false,0,.016,0,false)
  const badge=m=>m.flap.children[0].material.map
  const [first,second]=rivals.map(badge)
  assert.notEqual(first,second)
  const a=first.version,b=second.version,cold=player.discs.color.r
  const tread=player.wheels[0].children[0].material.map
  assert.equal(tread.offset.y,0)
  assert.ok(player.wheels.every(w=>!w.userData.face.visible))
  r.cars[1].number=96
  r.p.tyre='Wet';r.p.brakeTemp=900;r.p.brake=0
  r.orbit=[Math.PI/2,.15,6]
  display.draw(r,false,8,.016,1,false)
  assert.equal(first.version,a+1)
  assert.equal(second.version,b)
  assert.equal(tread.offset.y,.5)
  assert.ok(player.discs.color.r>cold)
  assert.equal(player.wheels.filter(w=>w.userData.face.visible).length,2)
  display.dispose()
})
