// The iOS native stream can arrive in bursts even while the WebView stays open.
export const controlTimeout=source=>source==='comote'?650:350

// Fold the ±180° Euler wrap when holding the screen close to vertical.
export function wheelAngle(beta,gamma,rotation=0){
  const orientation=(rotation+360)%360
  if(orientation===90||orientation===270){
    if(!Number.isFinite(beta))return null
    const folded=Math.asin(Math.sin(beta*Math.PI/180))*180/Math.PI
    return orientation===90?folded:-folded
  }
  if(!Number.isFinite(gamma))return null
  return orientation===180?-gamma:gamma
}
export function axis(angle,zero){
  const delta=angle-zero
  return Math.sign(delta)*Math.min(1,Math.max(0,Math.abs(delta)-2)/32)
}
