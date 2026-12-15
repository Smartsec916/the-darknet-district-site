/* Actual apartment hack runtime, with a controlled monotonic clock and no renderer. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../void-runner/apartment-integration.js'),'utf8');
function harness(source=src){
 const start=source.indexOf(' function run(job,pos,range=1.8){'),end=source.indexOf(' function useAP(item)',start);
 assert.ok(start>=0&&end>start);
 return new Function(`
  let hacking=null,now=0,mode='walking',walker={x:0,z:0},walkingLocation={},owner={},next=0;
  const timers=new Map(),listeners=new Set(),calls=[],notices=[];
  const document={hidden:false,addEventListener(n,f){listeners.add(f);},removeEventListener(n,f){listeners.delete(f);}};
  const performance={now:()=>now},timer={},hud={hidden:true,querySelector:k=>k==='.remaining'?timer:{style:{}}};
  const setInterval=f=>{timers.set(++next,f);return next;},clearInterval=id=>timers.delete(id);
  const playerState=()=>owner,LC=()=>({hack:job=>calls.push(job.key)}),here=()=>null,root={},announce=t=>notices.push(t);
  `+source.slice(start,end)+`
  return {get countdown(){return hud.hidden?null:timer.textContent;},start(stay=true,hold=2){run({key:'mission/hack',hold,stay},[0,0,0]);},
   advance(ms){now+=ms;for(const f of [...timers.values()])f();},pause(v){mode=v?'pause':'walking';},
   hide(v){document.hidden=v;for(const f of [...listeners])f();},move(x){walker.x=x;},newScene(){walkingLocation={};},newOwner(){owner={};},
   get progress(){return hacking?.t??null;},get running(){return !!hacking;},get pending(){return timers.size+listeners.size;},calls,notices};
 `)();
}
test('two authored seconds complete despite delayed rendering; not early or twice',()=>{const h=harness();h.start();h.advance(1900);assert.equal(h.running,true);assert.equal(h.progress,1.9);h.advance(100);assert.deepEqual(h.calls,['mission/hack']);assert.equal(h.pending,0);h.advance(5000);assert.equal(h.calls.length,1);});
test('visible main-thread starvation cannot stretch a two-second hold to thirty seconds',()=>{const h=harness();h.start();h.advance(5000);assert.deepEqual(h.calls,['mission/hack']);assert.equal(h.running,false);});
test('observed pause and hidden time are not credited',()=>{const h=harness();h.start();h.advance(500);h.pause(true);h.advance(5000);assert.equal(h.progress,.5);h.pause(false);h.advance(1000);assert.equal(h.progress,.5);h.hide(true);h.advance(10000);assert.equal(h.progress,.5);h.hide(false);h.advance(1499);assert.equal(h.running,true);h.advance(1);assert.equal(h.calls.length,1);});
test('range check wins over a delayed completion callback',()=>{const h=harness();h.start();h.move(3);h.advance(5000);assert.equal(h.running,false);assert.equal(h.calls.length,0);assert.match(h.notices[0],/walked away/);assert.equal(h.pending,0);});
test('scene and player identity cannot authorize stale completion',()=>{for(const action of ['newScene','newOwner']){const h=harness();h.start();h[action]();h.advance(5000);assert.equal(h.running,false);assert.equal(h.calls.length,0);assert.equal(h.pending,0);}});
test('authored stay=false still permits movement away in the same scene',()=>{const h=harness();h.start(false);h.move(3);h.advance(2000);assert.equal(h.calls.length,1);});

test('M009 countdown follows active time and clears when cancelled, restarted or complete',()=>{
 const h=harness();h.start(true,20);assert.equal(h.countdown,'00:20');
 h.advance(999);assert.equal(h.countdown,'00:20');
 h.advance(1);assert.equal(h.countdown,'00:19');
 h.hide(true);h.advance(25000);assert.equal(h.countdown,'00:19');h.hide(false);
 h.move(3);h.advance(10);assert.equal(h.countdown,null);assert.equal(h.calls.length,0);
 h.move(0);h.start(true,20);assert.equal(h.countdown,'00:20');
 h.advance(19950);assert.equal(h.countdown,'00:01');
 h.advance(50);assert.equal(h.countdown,null);assert.equal(h.calls.length,1);
});
