// Loaded only by smoke.py after installing the deterministic browser clock.
async () => {
 const {game}=await import('./js/games.js')
 const $=id=>document.getElementById(id)
 let time=performance.now()
 function tick(n){
  for(let i=0;i<n;i++){
    if(!mockAudio.paused)mockAudio.currentTime+=.1
    frame(time+=100)
  }
 }
 function ensure(ok,hint){if(!ok)throw Error(hint+' / '+document.body.dataset.screen)}
 function click(id){$(id).click()}
 const solo=JSON.stringify(localStorage)
 for(const event of ['cup','rush']){
  click('party')
  $('count').value=event==='cup'?'2':'4';$('count').onchange()
  $('event').value=event
  $('players').firstElementChild.querySelector('input').value='Test Guest'
  $('lineup').requestSubmit()
  const pairs={}
  for(let i=0;i<(event==='cup'?10:4);i++){
    ensure($('night').open,'missing rest')
    const before=game.elapsed
    tick(10)
    ensure(game.elapsed===before,'clock leaked')
    click('start-turn')
    tick(34)
    ensure(document.body.dataset.screen==='play','turn failed')
    for(let j=0;j<305&&!$('night').open;j++){
      $('arena').dispatchEvent(new PointerEvent('pointermove',{clientX:innerWidth*(j%2?.2:.8),clientY:innerHeight*.5,pointerType:'touch'}))
      tick(1)
    }
    const score=[game.hits,game.shots,game.points].join()
    if(pairs[game.id])ensure(score===pairs[game.id],game.id+' parity')
    pairs[game.id]=score
  }
  ensure($('night-title').textContent==='Shared victory!','tied podium')
  click('start-turn')
  ensure($('night-title').textContent.startsWith('Nova'),'rematch order')
  click('leave')
  ensure(solo===JSON.stringify(localStorage),'guest data persisted')
 }
 return 'party parity and rest passed'
}
