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
import {init,chart,hits,advance} from './Rally/dist/js/arcade.js'
const game=id=>{const g={id,elapsed:0,points:0,hits:0,shots:0};init(g);return g}
let g=game('rush')
advance(g,.1,{mouse:{x:.1,y:.6}},{})
assert(!hits(g.queue[0],1,{mouse:{x:.45,y:.6}},g.paths,{}))
advance(g,1.37,{mouse:{x:.45,y:.6}},{})
assert.equal(g.points,15)
advance(g,.01,{mouse:{x:.1,y:.6}},{})
assert.equal(g.hits,1)
assert(hits({kind:'DUCK',at:2},2,{}, {},{duck:true}))
assert(Math.abs(g.queue[0].at-2.47)<1e-6)
g=game('dash')
const gates=Array.from({length:15},()=>chart(g))
assert(gates[14].at-gates[13].at<gates[1].at-gates[0].at)
for(const o of gates){
 assert(hits(o,o.at,{}, {},{lane:o.lane,duck:true,reach:true}))
 assert(!hits(o,o.at,{}, {},{lane:9,duck:false,reach:false}))
}
import {locate} from './Rally/dist/js/paddle.js'
const pixels=new Uint8Array(100*100*4)
function dot(x,y,i){for(let j=-5;j<=5;j++)for(let k=-5;k<=5;k++)pixels[((y+j)*100+x+k)*4+i]=255}
dot(30,20,0);dot(20,38,1);assert(!locate(pixels,100,100))
dot(40,38,2)
const marker=locate(pixels,100,100)
assert.equal(marker.x,.7);assert.equal(marker.angle,-Math.PI/2)
g=game('tennis')
g.seed=0
advance(g,.1,{mouse:{x:.12,y:.63}},{})
advance(g,1.37,{mouse:{x:.35,y:.63}},{})
assert.equal(g.hits,1);assert.equal(g.aim,.82)
