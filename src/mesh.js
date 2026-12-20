import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function texture(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function batch(simple=false){
  const pieces=[]
  function add(g,color,x=0,y=0,z=0,rot){
    // All primitives are indexed. Preserve shared vertices when merging.
    g.deleteAttribute('uv')
    if(rot)g.applyQuaternion(rot)
    g.translate(x,y,z)
    const values=new Float32Array(g.attributes.position.count*3),c=new T.Color(color)
    for(let i=0;i<values.length;i+=3)c.toArray(values,i)
    g.setAttribute('color',new T.BufferAttribute(values,3))
    pieces.push(g)
  }
  function box(x,y,z,w,h,l,color,rx=0,ry=0,rz=0){
    add(new T.BoxGeometry(w,h,l),color,x,y,z,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)))
  }
  function rod(a,b,r,color,r2=r,n=simple?5:8){
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const center=start.clone().lerp(end,.5)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
    add(new T.CylinderGeometry(r2,r,2*center.distanceTo(start),n),color,...center.toArray(),q)
  }
  function ball(x,y,z,w,h,l,color){
    add(new T.SphereGeometry(1,simple?9:18,simple?6:12).scale(w,h,l),color,x,y,z)
  }
  function finish(material=new T.MeshPhongMaterial({vertexColors:true,shininess:55,specular:0x454054})){
    const geo=mergeGeometries(pieces)
    pieces.length=0
    return new T.Mesh(geo,material)
  }
  return {add,box,rod,ball,finish}
}
export function plane(parent,map,w,h,x,y,z,rx=0,ry=0,rz=0,settings={}){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,...settings}))
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);parent.add(m)
  return m
}

// Keep a single draw per material. Repack only when a cell enters or
// leaves the camera frustum. All transforms in these batches are static.
export function clusteredInstances(scene){
  const batches=[],frustum=new T.Frustum(),projection=new T.Matrix4()
  const box=new T.Box3(),matrix=new T.Matrix4()
  function add(mesh,ranges){
    scene.add(mesh)
    if(!ranges&&mesh.count<96)return
    const cells=new Map(),geometry=mesh.geometry
    const size=ranges?52:110
    geometry.computeBoundingBox()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      const x=Math.floor(matrix.elements[12]/size),z=Math.floor(matrix.elements[14]/size)
      const key=x+','+z
      if(!cells.has(key))cells.set(key,{bounds:new T.Box3(),data:[],visible:null})
      const cell=cells.get(key)
      cell.bounds.union(box.copy(geometry.boundingBox).applyMatrix4(matrix))
      matrix.toArray(cell.data,cell.data.length)
    }
    for(const cell of cells.values())cell.data=new Float32Array(cell.data)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batches.push({mesh,ranges,cells:[...cells.values()]})
  }
  function update(cam,level=2){
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(const {mesh,cells,ranges} of batches){
      const range=ranges?.[level-1]??445
      let changed=false
      for(const cell of cells){
        const visible=range>0&&cell.bounds.distanceToPoint(cam.position)<range&&frustum.intersectsBox(cell.bounds)
        if(visible!==cell.visible){cell.visible=visible;changed=true}
      }
      if(!changed)continue
      let offset=0
      for(const cell of cells)if(cell.visible){
        mesh.instanceMatrix.array.set(cell.data,offset)
        offset+=cell.data.length
      }
      mesh.count=offset/16
      mesh.visible=offset>0
      if(offset){
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0,offset)
        mesh.instanceMatrix.needsUpdate=true
      }
    }
  }
  return {add,update}
}
