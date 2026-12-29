import assert from 'node:assert/strict'
import {Body} from './Rally/dist/js/body.js'
import {JointFilter} from './Rally/dist/js/filter.js'
const b=new Body(),p=[]
for(let i of [11,12,23,24,15])p[i]={x:.5,y:i<13?.3:.6}
for(let i=0;i<15;i++)b.sample(p)
for(let i of [23,24])p[i]={x:.61,y:.68}
p[15].y=.1
assert.deepEqual(b.sample(p).events.map(e=>e.type),['lane','duck','reach'])
assert.equal(b.sample(p).events.length,0)
assert(!b.sample([]).valid)
const f=new JointFilter()
let start=performance.now(),raw=0,out=0
for(let i=0;i<10000;i++){
 let x=.5+(i%2?.002:-.002)
 f.add({x,y:.6},i/60,1)
 raw+=Math.abs(x-.5);out+=Math.abs(f.at(i/60,1/60).x-.5);b.sample(p)
}
assert(out<raw*.25)
assert.equal(f.at(168,.02),null)
console.log('10k joint + gesture updates ms',Math.round(performance.now()-start),'jitter ratio',out/raw)
