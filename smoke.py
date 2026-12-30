"""Optional local regression test. Run with Python Playwright and Chromium installed."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

class Local(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def run():
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(Path(__file__).parent/'Rally/dist'))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'))
        page=browser.new_page(viewport={'width':1280,'height':760})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append('external request') if not r.url.startswith((url,'blob:','data:')) else None)
        page.goto(url)
        page.wait_for_selector('#cup')
        page.wait_for_timeout(600)
        retina=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
        retina.goto(url)
        assert retina.evaluate("""async()=>{
          const {fit}=await import('./js/art.js'),{reachCheck}=await import('./js/serve.js')
          const c=document.createElement('canvas')
          c.style.cssText='width:390px;height:300px'
          document.body.append(c)
          fit(c)
          reachCheck(c,{},{held:0,side:1},0)
          const [red,green]=c.getContext('2d').getImageData(Math.round(.74*c.width),210,1,1).data
          return c.width===780&&red>190&&green>230
        }""")
        retina.close()
        page.keyboard.press('Tab')
        assert page.evaluate("document.activeElement.id==='party'&&getComputedStyle(document.activeElement).outlineStyle!=='none'")
        assert page.locator('[data-game]').count()==5
        for width,height in [(1280,760),(390,844),(320,568),(844,390)]:
            page.set_viewport_size(dict(width=width,height=height))
            page.wait_for_timeout(120)
            assert page.evaluate('lobby.scrollWidth<=lobby.clientWidth'),width
            if os.getenv('RALLY_SHOTS'):
                page.screenshot(path=f'lobby-{width}.png')
        page.set_viewport_size(dict(width=1100,height=720))
        page.evaluate("""async()=>{
          navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('denied','NotAllowedError')}
          document.getElementById('camera').click()
        }""")
        page.get_by_text('The camera is blocked.',exact=False).wait_for(timeout=3000)
        # Run the actual worker on blank frames. This measures the detector path only.
        print(page.evaluate("""async()=>{
          const worker=new Worker('./js/pose-worker.js'),canvas=document.createElement('canvas')
          canvas.width=640;canvas.height=480
          const query=(payload,transfers=[])=>new Promise((resolve,reject)=>{
            worker.onmessage=e=>e.data.type==='error'?reject(Error(e.data.message)):resolve(e.data)
            worker.onerror=e=>reject(Error(e.message));worker.postMessage(payload,transfers)
          })
          const ready=await query({type:'start',root:location.href,from:1})
          const times=[]
          for(let i=0;i<20;i++){
            const picture=await createImageBitmap(canvas)
            const data=await query({picture,time:100+i*40},[picture])
            if(data.points)throw Error('unexpected pose')
            if(i>=8)times.push(data.cost)
          }
          worker.terminate()
          return [ready.setup,'blank frame median ms',times.sort((a,b)=>a-b)[6]]
        }"""))
        # Camera lifecycle with an in-memory canvas and synthetic worker landmarks.
        page.add_init_script("""window.Worker=class{
          postMessage(data){
            data.picture?.close()
            const points=Array.from({length:33},(_,i)=>({x:i%2?.58:.42,y:i>20?.7:.4,visibility:1}))
            if(window.spot){
              const p=window.spot()
              for(const i of [15,16,19,20])points[i]={x:1-(.18+.64*p.x),y:.16+.64*p.y,visibility:1}
            }
            setTimeout(()=>this.onmessage?.({data:{type:data.picture?'pose':'ready',
                points:window.occluded?null:points,time:data.time,cost:2,setup:'fixture'}}),window.slow?360:3)
          }
          terminate(){}
        }
        navigator.mediaDevices.getUserMedia=async opts=>{
          if(opts.audio!==false)throw Error('unexpected audio')
          const c=document.createElement('canvas')
          c.width=640;c.height=480
          const img=new Image()
          img.src='paddle.svg'
          const stream=c.captureStream(30)
          window.track=stream.getVideoTracks()[0]
          const interval=setInterval(()=>{
            if(track.readyState==='ended')clearInterval(interval)
            c.getContext('2d').fillRect(0,0,640,480)
            if(window.marker&&img.complete)c.getContext('2d').drawImage(img,240,160,160,160)
          },33)
          return stream
        }""")
        page.reload()
        page.locator('#options').click()
        page.locator('#assist').check()
        page.locator('#camera').click()
        page.wait_for_selector('body.camera[data-screen=calib]')
        page.locator('#calib-cancel').click()
        assert page.evaluate('track.readyState')=='ended'
        page.set_viewport_size(dict(width=390,height=844))
        page.locator('#camera').click()
        page.wait_for_function("document.querySelector('#calib-title').innerText.includes('left')",timeout=6000)
        assert '100%' in page.locator('#quality').inner_text()
        if os.getenv('RALLY_SHOTS'): page.screenshot(path='reach.png')
        page.set_viewport_size(dict(width=568,height=320))
        assert page.evaluate("document.getElementById('mirror').clientHeight>=260&&document.querySelector('#calib-cancel').getBoundingClientRect().bottom<=320")
        page.set_viewport_size(dict(width=390,height=844))
        page.evaluate('window.spot=()=>({x:.26,y:.5})')
        page.wait_for_function("document.querySelector('#calib-title').innerText.includes('right')",timeout=5000)
        page.evaluate('window.spot=()=>({x:.74,y:.5})')
        page.wait_for_selector('body.camera[data-screen=lobby]',timeout=6000)
        page.set_viewport_size(dict(width=1100,height=720))
        page.locator('.export summary').click()
        with page.expect_download() as saving:
            page.locator('#export').click()
        import json
        numbers=json.loads(saving.value.path().read_text())
        assert numbers['visibility']==100 and all(type(v) in [float,int] for v in numbers.values())
        page.locator('.export summary').click()
        page.locator('#tag').check()
        page.evaluate("window.marker=true")
        page.wait_for_function("document.querySelector('#signal').innerText.includes('Locked')",timeout=3500)
        page.locator('[data-game=tennis]').click()
        page.wait_for_selector('#input-source:text("Marker locked")',timeout=6000)
        page.evaluate('window.marker=false')
        page.wait_for_selector('#input-source:text("Wrist mode")',timeout=2500)
        page.keyboard.press('Escape')
        page.locator('#quit').click()
        print('camera restart, reach, numeric export and marker fallback passed')
        page.evaluate("""async()=>{
          const {game}=await import('./js/games.js'),{light}=await import('./js/lantern.js')
          window.spot=()=>light(game.seed||0,game.current||0,game.elapsed%3)
        }""")
        page.locator('#glow').click()
        page.wait_for_function("Number(document.getElementById('points').textContent)>0",timeout=8500)
        page.evaluate("window.spot=null")
        page.keyboard.press('Escape')
        page.locator('#quit').click()
        page.locator('[data-game=dash]').click()
        page.wait_for_selector('body[data-screen=play]',timeout=5000)
        # Verify that old frames cannot control a turn.
        page.evaluate('window.slow=true')
        page.wait_for_selector('body[data-screen=lost]',timeout=4000)
        assert page.locator('#banner-big').inner_text()=='Camera delayed'
        page.evaluate('window.slow=false')
        page.wait_for_selector('body[data-screen=count]',timeout=4000)
        # Verify that old frames cannot control a turn.
        page.evaluate('window.occluded=true')
        page.wait_for_selector('body[data-screen=lost]',timeout=4000)
        page.locator('#manual').click()
        assert page.evaluate('track.readyState')=='ended'
        print('one-hand setup, loss, recovery and stream release passed')
        page.add_init_script("""window.requestAnimationFrame=f=>window.frame=f
        Math.random=()=>.5
        window.Audio=class{
          constructor(){window.mockAudio=this}
          paused=true;currentTime=0
          play(){this.paused=false;return Promise.resolve()}
          pause(){this.paused=true}
        }""")
        page.goto(url)
        page.wait_for_function('typeof window.frame==="function"',polling=50)
        print(page.evaluate("""async()=>{
          const {tracker}=await import('./js/tracking.js')
          const {game}=await import('./js/games.js')
          let t=0
          const $=id=>document.getElementById(id)
          const state=()=>document.body.dataset.screen
          function frames(n){
            for(let i=0;i<n;i++){
              if(!mockAudio.paused)mockAudio.currentTime+=.1
              frame(t+=100)
            }
          }
          function check(ok){if(!ok)throw Error(game.id+' '+state()+' '+game.elapsed)}
          function move(x,y){
            $('arena').dispatchEvent(new PointerEvent('pointermove',{clientX:x*innerWidth,clientY:y*innerHeight,pointerType:'touch'}))
          }
          $('cup').click()
          const scores=[]
          for(const id of ['juice','rush','dash','box','tennis']){
            frames(33);check(game.id===id&&state()==='play')
            if(id==='juice'){
              tracker.ready=true;const start=game.elapsed;frames(9);check(state()==='lost'&&game.elapsed===start)
              $('manual').click();frames(33);check(state()==='play'&&!tracker.ready)
              dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));check(state()==='paused')
              $('primary').click();frames(33)
            }
            for(let i=0;i<310&&state()==='play';i++){
              const cue=game.queue?.[0]
              if(id==='juice')move(i%2?.1:.9,.4)
              else if(id==='box')move(.5,.5)
              else if(cue)move(cue.x+(id==='dash'?0:i%2?.12:-.12),cue.kind==='DUCK'?.9:cue.kind==='STAR'?.15:cue.y)
              frames(1)
            }
            check(state()==='end'&&game.points>0)
            scores.push(game.points)
            $('primary').click()
          }
          check(game.id==='juice'&&state()==='count'&&game.points===0)
          frames(32);$('pause').click();$('quit').click();check(state()==='lobby')
          check($('daily').textContent.includes('2.5')&&$('cup-best').textContent.includes('/ 500'))
          $('profile').selectedIndex=1;$('profile').dispatchEvent(new Event('change'))
          check(!$('cup-best').textContent.includes('/ 500'))
          return scores
        }"""))
        page.reload()
        assert page.locator('#profile').input_value()=='Nova','settings remembered'
        page.locator('#profile').select_option('Sky')
        assert page.locator('#cup-best').inner_text().startswith('Best')
        print(page.evaluate(Path(__file__).with_name('night-smoke.js').read_text()))
        assert not errors,errors
        browser.close()
        server.shutdown()

if __name__=='__main__':
    run()
