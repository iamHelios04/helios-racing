// Keep the simulation and replay on the fixed 120 Hz timeline. Render
// between its last two poses without ever writing into a physics object.
export class Poses{
  save(race){
    if(this.race!==race){
      this.race=race
      this.frame=Object.create(race)
      this.frame.cars=race.cars.map(p=>Object.create(p))
      this.frame.p=this.frame.cars[race.cars.indexOf(race.p)]
    }
    for(let i=0;i<race.cars.length;i++){
      const a=this.frame.cars[i],b=race.cars[i]
      a.fromS=b.s;a.fromD=b.d;a.fromYaw=b.yaw
    }
  }
  sample(race,t){
    if(this.race!==race)return race
    for(let i=0;i<race.cars.length;i++){
      const a=this.frame.cars[i],b=race.cars[i]
      a.s=a.fromS+(b.s-a.fromS)*t
      a.d=a.fromD+(b.d-a.fromD)*t
      a.yaw=a.fromYaw+(b.yaw-a.fromYaw)*t
    }
    return this.frame
  }
}
