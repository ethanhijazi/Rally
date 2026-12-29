const $=id=>document.getElementById(id)
const [arena,lobby,hud,home,cam,feed,mini,info,guide,end,result]=
 'arena lobby hud home cam feed mini info guide end result'.split(' ').map($)
const ctx=arena.getContext('2d'), ink='#11112a',lime='#dcff54'
function size(el){
 const d=Math.min(devicePixelRatio,2),w=el.clientWidth,h=el.clientHeight
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
 el.width=w*d;el.height=h*d;el.getContext('2d').setTransform(d,0,0,d,0,0)}
 return [w,h]
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function line(c,a,b,color,width){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()}
function icon(c,x,y,r,ball,angle=0,color='#ff405a'){
 c.save();c.translate(x,y);c.scale(r,r);c.rotate(angle)
 dot(c,0,.09,1.03,ink);dot(c,0,0,1.03,ink);dot(c,0,0,.97,ball?'#fffefa':color)
 if(ball){
 c.save();c.clip()
 function pent(x,y){c.beginPath();for(let i=0;i<5;i++)c.lineTo(x+.37*Math.sin(i*1.257),y-.37*Math.cos(i*1.257));c.closePath();c.fillStyle=ink;c.fill()}
 for(let i=0;i<5;i++){line(c,[0,0],[0,-1],ink,.04);pent(0,-1);c.rotate(1.257)}pent(0,0);c.restore()
 }else{
 line(c,[0,-.83],[.18,-1.24],ink,.09);c.fillStyle='#0c9569';c.beginPath();c.ellipse(-.22,-1.09,.37,.17,.5,0,7);c.fill()
 dot(c,-.46,-.42,.15,'#ffffffa0');dot(c,-.21,.03,.085,ink);dot(c,.28,.03,.085,ink)
 line(c,[-.04,.27],[.11,.27],ink,.06)
 }c.restore()
}
function covers(){
 document.querySelectorAll('.pick canvas').forEach((el,i)=>{
 const [w,h]=size(el),c=el.getContext('2d'),small=innerWidth<=650
 if(!w)return
 c.clearRect(0,0,w,h)
 const x=w*(small?.8:.53),y=h*(small?.48:.35),r=Math.min(w*(small?.116:.19),h*(small?.29:.16))
 for(let j=0;j<20;j++){let a=j*Math.PI/10;line(c,[x,y],[x+Math.cos(a)*r*3,y+Math.sin(a)*r*3],'#ffffff39',r*.12)}
 dot(c,x,y,r*1.52,'#ffffff42')
 if(!i)icon(c,x-r*.87,y+r*.45,r*.67,false,-.45,'#ffd934')
 icon(c,x+(i?0:r*.29),y,r,!!i,.36)
 line(c,[x-r*1.55,y+r*.85],[x+r*1.5,y-r*.68],'white',r*.08)
 })
}
covers();onresize=covers
let mode=null,elapsed=0,points=0,targets=[],sparks=[],next=0,prev={},cursor={x:.5,y:.5},keys=new Set()
let active=false,stream,model,pose=[],serial=0,lastFrame=-1,lastRead=0,lastSeen=0
function normalize(raw){return raw.map(p=>p.visibility>=.55?{x:1-p.x,y:p.y}:null)}
const links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]]
function controls(){
 if(!active)return {pointer:cursor}
 const p=pose,out={}
 for(let i of [15,16])if(p[i])out[i]=p[i]
 if(mode===1&&[11,12,23,24].every(i=>p[i]))out.chest={x:(p[11].x+p[12].x)/2,y:(p[11].y+p[12].y+p[23].y+p[24].y)/4}
 return out
}
function reset(which){
 mode=which;elapsed=points=next=0;targets=[];sparks=[];prev={};cursor={x:.5,y:.5}
 lobby.hidden=mode!==null;home.hidden=!lobby.hidden;end.hidden=true
 hud.textContent=mode===null?'Motion arcade':'0 pts · 30s'
 if(mode===null)covers()
 tips()
}
function tips(){
 guide.textContent=(mode===null?'Step back until your whole body fits. Video stays on this device.':
 (mode?'Cover the ball when the ring closes. ':'Swipe across fruit to slice. ')+(active?'Use '+(mode?'either wrist or your chest.':'either wrist.')+' Stop Camera for manual play.':'Move with mouse, drag or arrows.'))
}
$('orchard').onclick=()=>reset(0);$('pitch').onclick=()=>reset(1)
home.onclick=()=>reset(null);$('again').onclick=()=>reset(mode)
function stop(message='Camera off · Play with mouse, touch or arrow keys.'){
 serial++;active=false;stream?.getTracks().forEach(t=>t.stop());stream=null;feed.srcObject=null;pose=[];prev={};mini.hidden=true;cam.textContent='Start Camera';info.textContent=message;tips()
}
cam.onclick=async()=>{
 if(active)return stop()
 if(!navigator.mediaDevices?.getUserMedia)return stop('Camera unavailable. Use HTTPS or localhost, or play manually.')
 const id=++serial;active=true;prev={};cam.textContent='Stop Camera';info.textContent='Waiting for camera permission…';tips()
 try{
 const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false})
 if(id!==serial)return s.getTracks().forEach(t=>t.stop())
 stream=s;feed.srcObject=s;s.getVideoTracks()[0].onended=()=>{if(id===serial)stop('Camera disconnected · Manual play on')}
 await feed.play();if(id!==serial)return
 info.textContent='Starting local pose tracker…'
 if(!model){
 const {FilesetResolver,PoseLandmarker}=await import('./vision_bundle.mjs')
 const m=await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('./wasm'),{baseOptions:{modelAssetPath:'./pose.task'},runningMode:'VIDEO'})
 if(id!==serial)return m.close()
 model=m
 }
 mini.hidden=false;lastFrame=-1
 }catch(e){if(id===serial)stop((e.name==='NotAllowedError'?'Camera blocked. Allow camera in browser settings to retry.':'Camera or pose tracker unavailable.')+' Manual play on.')}
}
onpagehide=()=>stop()
function track(t){
 if(!active||mini.hidden)return
 if(t-lastRead>60&&feed.readyState>=2&&feed.currentTime!==lastFrame){
 lastFrame=feed.currentTime;lastRead=t
 try{pose=normalize(model.detectForVideo(feed,t).landmarks[0]||[]);lastSeen=t}
 catch{return stop('Tracking unavailable · Manual play on')}
 }
 if(t-lastSeen>500)pose=[]
 let [w,h]=size(mini),c=mini.getContext('2d')
 c.clearRect(0,0,w,h);skeleton(c,w,h)
 const status=Object.keys(controls()).length?'Tracking · '+[15,16].filter(i=>pose[i]).length+'/2 wrists visible':'Tracking lost · Step back and show both wrists'
 if(info.textContent!==status)info.textContent=status
}
function skeleton(c,w,h){
 for(let [i,j] of links){let a=pose[i],b=pose[j];if(a&&b)line(c,[a.x*w,a.y*h],[b.x*w,b.y*h],'#9e98ff',3)}
 pose.forEach((p,i)=>{if(p)dot(c,p.x*w,p.y*h,i===15||i===16?5:2,lime)})
}
function move(e){
 if(active)return
 const b=arena.getBoundingClientRect();cursor={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height}
}
arena.onpointermove=arena.onpointerdown=move
onkeydown=e=>{if(e.key.startsWith('Arrow')){keys.add(e.key);e.preventDefault()}}
onkeyup=e=>keys.delete(e.key);onblur=()=>keys.clear()
function distance(x,y,a,b){
 const u=b[0]-a[0],v=b[1]-a[1],s=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/(u*u+v*v||1)))
 return Math.hypot(x-a[0]-s*u,y-a[1]-s*v)
}
function play(dt){
 const [w,h]=size(arena),r=Math.min(48,Math.max(25,Math.min(w,h)*.08)),c=ctx
 for(let [key,axis,d] of [['Left','x',-1],['Right','x',1],['Up','y',-1],['Down','y',1]])
 if(keys.has('Arrow'+key))cursor[axis]=Math.max(0,Math.min(1,cursor[axis]+dt*d*.85))
 const input=controls(),hands={}
 for(let [id,p] of Object.entries(input))hands[id]=[p.x*w,p.y*h]
 if(!Object.keys(hands).length)dt=0
 elapsed+=dt
 if(elapsed>=next&&elapsed<(mode?28.7:29)){
 targets.push({x:.21+Math.random()*.58,y:.25+Math.random()*.48,start:elapsed,dir:Math.random()<.5?-1:1})
 next=elapsed+(mode?1.52:.8)-elapsed*.006
 }
 c.fillStyle=mode?'#094957':'#37276d';c.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=40)line(c,[x,0],[x,h],'#ffffff18',1)
 for(let y=0;y<h;y+=40)line(c,[0,y],[w,y],'#ffffff18',1)
 if(mode){c.strokeStyle='#a9ffdf';c.lineWidth=6;c.strokeRect(w*.06,h*.08,w*.88,h*.84)}
 if(active)skeleton(c,w,h)
 targets=targets.filter(o=>{
 const age=elapsed-o.start,f=age/(mode?1.24:2.25)
 const x=(o.x+(mode?0:o.dir*(f-.5)*.26))*w,y=(mode?o.y:1.14-3.65*f*(1-f))*h
 if(mode){c.beginPath();c.arc(x,y,r*(1+2*Math.max(0,1-f)),0,7);c.strokeStyle=lime;c.lineWidth=4;c.stroke()}
 icon(c,x,y,mode?r*(.36+.64*f):r,mode,f*2,o.dir===1?'#ff405a':'#ffad24')
 for(let [id,b] of Object.entries(hands)){
 const a=prev[id]||b
 if(mode?f>=.93&&Math.hypot(x-b[0],y-b[1])<r*(id==='chest'?2.1:1.65):
 Math.hypot(b[0]-a[0],b[1]-a[1])>2&&distance(x,y,a,b)<r*1.2){
 points+=10;sparks.push({x,y,t:elapsed});return false}
 }
 return f<1.04
 })
 sparks=sparks.filter(o=>{
 let f=(elapsed-o.t)*2
 for(let j=0;j<10;j++)dot(c,o.x+Math.sin(j*5)*r*f*2,o.y+Math.cos(j*5)*r*f*2,5*(1-f>0?1-f:0),lime)
 c.fillStyle='white';c.font='bold 26px system-ui';c.fillText('+10',o.x-20,o.y-35*f);return f<1})
 for(let [id,b] of Object.entries(hands)){
 line(c,prev[id]||b,b,lime,8);dot(c,...b,id==='chest'?r:17,lime);dot(c,...b,8,ink)
 }
 prev=hands;hud.textContent=points+' pts · '+Math.ceil(30-elapsed)+'s'
 if(!dt){c.fillStyle='white';c.font='bold 22px system-ui';c.fillText('Paused',22,40)}
 if(elapsed>=30){result.textContent=points+' points · '+points/10+(mode?' save':' slice')+(points===10?'':'s');end.hidden=false}
}
let last=0
function frame(t){track(t);if(mode!==null&&end.hidden)play(Math.min(.1,(t-last)/1000));last=t;requestAnimationFrame(frame)}
requestAnimationFrame(frame)
