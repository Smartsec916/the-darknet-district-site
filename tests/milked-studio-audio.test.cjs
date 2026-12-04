const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('Nyx loops the ordinary takes only during her first two scheduled dances and interrupts them for the closing cue',async()=>{
 const calls=[],sources=[],node={},output={},ctx={state:'running',createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),decodeAudioData:async id=>({id,duration:5.88}),createBufferSource(){const s={connect(){},disconnect(){},start(_,offset){calls.push([this.buffer.id,offset]);},stop(){this.stopped=true;}};sources.push(s);return s;}};
 const api={settings:{enabled:true,voiceEnabled:true},bus:()=>({context:ctx,node:output}),worldOutput:(b,n)=>{assert.equal(b,output);assert.equal(n,node);return {node:{},dispose(){}};}};
 const sandbox={VoidAudio:api,performance,AbortController,fetch:async url=>({ok:true,arrayBuffer:async()=>Number(url.match(/nyx-(\d)/)[1])})};
 vm.runInNewContext(fs.readFileSync(require.resolve('../void-runner/milked-studio-audio.js'),'utf8'),sandbox);
 const a=sandbox.VoidMilkedStudioAudio.create(),p={node,clip:'dance-stage',rot:{until:40}};
 a.update(0,p);await new Promise(r=>setImmediate(r));assert.equal(sources.length,0);
 p.clip='dance-femalemasturbation';a.update(0,p);
 for(const t of [5,10,15,20]){sources.at(-1).onended();a.update(t,p);}
 assert.deepEqual(calls.map(x=>x[0]),[0,1,2,4,0]);a.update(35.49,p);assert.equal(calls.length,5);a.update(35.5,p);assert.deepEqual(calls.at(-1),[3,0]);
 p.clip='dance-girlmasturbate';p.requestUntil=52;a.update(40,p);assert.equal(sources.at(-2).stopped,true);a.update(47.5,p);assert.deepEqual(calls.at(-1),[3,0]);
 p.clip='dance-denim';a.update(52,p);assert.equal(sources.at(-1).stopped,true);a.dispose();
});
