/* Optional self-contained GLB replacements. No remote textures or decoder services. */
(function(root) {
  const models = {
      ships: {},
      stations: {},characters: {}
    },
    containers = new Map();
  let loader;
  const base = typeof document !== 'undefined' ? new URL('.', document.currentScript.src) : null;

  function validate(buffer) {
    const v = new DataView(buffer);
    if (v.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67 || v.getUint32(4, true) !== 2 || v.getUint32(8, true) !== v.byteLength || v.getUint32(16, true) !== 0x4e4f534a) throw Error('Expected a glTF 2.0 GLB.');
    const length = v.getUint32(12, true);
    if (length > v.byteLength - 20) throw Error('Invalid GLB JSON chunk.');
    const data = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
    for (const item of [...data.buffers || [], ...data.images || []])
      if (item.uri && !item.uri.startsWith('data:')) throw Error('Use a self-contained GLB; external asset URIs are not enabled.');
    // KTX2 / Basis Universal textures (KHR_texture_basisu) are decoded by the locally hosted transcoder in
    // vendor/ktx2 (useKTX2Locally), and meshopt geometry (EXT_meshopt_compression, lossless, 18 Nov 2026) by the
    // locally hosted vendor/meshopt_decoder-1.3.0.js (useMeshoptLocally). Draco still has no decoder here.
    const compressed = ['KHR_draco_mesh_compression', 'KHR_meshopt_compression'];
    if ((data.extensionsUsed || []).some(e => compressed.includes(e))) throw Error('Compressed geometry needs a configured, locally hosted decoder. Export an uncompressed or EXT_meshopt_compression GLB.');
    return data;
  }

  // KTX2 textures stay compressed on the GPU (BC7, ASTC or ETC, whichever the device supports; plain RGBA where it
  // supports none). Babylon's decoder and the Basis Universal / UASTC / Zstandard transcoders are served from
  // vendor/ktx2 (see its README for sources and licences), never from a CDN.
  function useKTX2Locally() {
    const K = root.BABYLON?.KhronosTextureContainer2;
    if (!K || !base || K.URLConfig.jsDecoderModule?.startsWith(base.origin)) return;
    const at = f => new URL('vendor/ktx2/' + f, base).href;
    K.URLConfig = {jsDecoderModule: at('babylon.ktx2Decoder.js'), wasmUASTCToASTC: at('uastc_astc.wasm'), wasmUASTCToBC7: at('uastc_bc7.wasm'),
      wasmUASTCToRGBA_UNORM: at('uastc_rgba8_unorm_v2.wasm'), wasmUASTCToRGBA_SRGB: at('uastc_rgba8_srgb_v2.wasm'), wasmUASTCToR8_UNORM: at('uastc_r8_unorm.wasm'),
      wasmUASTCToRG8_UNORM: at('uastc_rg8_unorm.wasm'), jsMSCTranscoder: at('msc_basis_transcoder.js'), wasmMSCTranscoder: at('msc_basis_transcoder.wasm'), wasmZSTDDecoder: at('zstddec.wasm')};
    K.DefaultNumWorkers = Math.max(1, Math.min(2, (root.navigator?.hardwareConcurrency || 2) - 1));
  }

  // Babylon's meshopt decoder defaults to a CDN; the game serves its own copy (meshoptimizer 1.3.0, MIT:
  // vendor/LICENSE-meshoptimizer.md), set before any model loads.
  function useMeshoptLocally() {
    const M = root.BABYLON?.MeshoptCompression;
    if (!M || !base) return;
    const url = new URL('vendor/meshopt_decoder-1.3.0.js', base).href;
    if (M.Configuration?.decoder?.url !== url) M.Configuration = {decoder: {url}};
  }

  // Licensed models whose terms ask games to keep the file from casual extraction ship as .vrpak: the GLB
  // with a "VRPK" header and its bytes XOR-scrambled by a fixed xorshift stream (tools/assets/pack-model.cjs).
  // This only stops casual saving; it is not encryption.
  function unpack(buffer) {
    const v = new DataView(buffer);
    if (v.byteLength < 8 || v.getUint32(0, true) !== 0x4b505256) throw Error('Expected a VRPK model.');
    const out = new Uint8Array(buffer.byteLength - 8), src = new Uint8Array(buffer, 8);
    let x = (0x9e3779b9 ^ v.getUint32(4, true)) >>> 0 || 1;
    for (let i = 0; i < out.length; i++) {
      if ((i & 3) === 0) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; }
      out[i] = src[i] ^ (x >>> ((i & 3) * 8)) & 255;
    }
    return out.buffer;
  }

  // On the live site the licensed models are encrypted instead (CGTrader's licence asks games to take "commercially
  // reasonable measures" such as "encrypting the Product data"): a "VRPE" header, a 12-byte IV, then AES-256-GCM.
  // tools/assets/build-pages.cjs encrypts them at deploy time and writes the key here. The browser has to hold the key
  // to draw the model, so a determined player can still extract it; this keeps the files out of reach of casual
  // saving and off the public repository, nothing more. Local builds keep the placeholder and the scrambled files.
  const ASSET_KEY = '__VOID_ASSET_KEY__';
  let assetKey = null;
  async function open(buffer) {
    const v = new DataView(buffer);
    if (v.byteLength < 32 || v.getUint32(0, true) !== 0x45505256) return unpack(buffer);
    if (ASSET_KEY.startsWith('__')) throw Error('Encrypted model, but this build has no asset key.');
    assetKey ??= root.crypto.subtle.importKey('raw', Uint8Array.from(root.atob(ASSET_KEY), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    return root.crypto.subtle.decrypt({name: 'AES-GCM', iv: new Uint8Array(buffer, 4, 12)}, await assetKey, new Uint8Array(buffer, 16));
  }

  function loadPlugin(task) {
    useKTX2Locally();
    useMeshoptLocally();
    if (loader) return loader;
    loader = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = new URL('vendor/babylonjs-loaders-8.26.0.min.js', base);
      const abort=()=>{s.remove();loader=null;reject(task.signal.reason);};
      task?.signal.addEventListener('abort',abort,{once:true});
      s.onload = ()=>{task?.signal.removeEventListener('abort',abort);resolve();};
      s.onerror = () => {
        loader = null;
        s.remove();
        task?.signal.removeEventListener('abort',abort);
        reject(Error('GLB loader unavailable.'));
      };
      document.head.append(s);
    });
    return loader;
  }
  async function load(id, def, scene, task) {
    const visit=generation;
    const container = await loadContainer(def, scene, task, id);
    if(visit!==generation||scene.isDisposed){container.dispose();throw Error('Location changed during model loading.');}
    containers.set(id, {
      container,
      def
    });
    return container;
  }
  // Loads and validates a model into a container the caller owns (not tracked or released here).
  async function loadContainer(def, scene, task, id = def.src) {
    // The bundled glTF loader applies our final light budget before it dirties scene materials.
    scene.voidModelLightLimit = 8;
    const url = new URL(def.src, base);
    const packed = url.pathname.endsWith('.vrpak');
    if (url.origin !== location.origin || !(packed || url.pathname.endsWith('.glb'))) throw Error('Model must be a locally hosted GLB.');
    let source=url.href;
    if(!def.localBuffer){
      const {assetUrl}=await import('./asset-url.js');
      source=await assetUrl(source);
    }
    let buffer=def.localBuffer;
    if(buffer)validate(buffer);
    for(let attempt=1;!def.localBuffer&&attempt<=2;attempt++){
      task?.check();
      try{
        const response=await fetch(source,{signal:task?.signal});
        if(!response.ok)throw Error('Model HTTP '+response.status);
        buffer=await response.arrayBuffer();
        if(packed)buffer=await open(buffer);
        validate(buffer);
        break;
      }catch(error){
        if(task?.signal.aborted||attempt===2)throw Error('Model unavailable: '+id+' · '+error.message);
        console.warn('[VOID//RUNNER assets] retry', {id,attempt,reason:error.message});
        await new Promise(resolve=>setTimeout(resolve,650));
      }
    }
    await loadPlugin(task);
    task?.check();
    def.onSource?.(buffer);   // The encounter can retarget a clip against the exact rig already downloaded.
    const prepared=root.VoidFacePatches?await root.VoidFacePatches.prepare(buffer,url):buffer;
    // Every accepted model is self-contained. Import the bytes we validated, including on a cold HTTP cache.
    const container = await BABYLON.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(prepared),scene,null,'.glb');
    if(task?.signal.aborted){container.dispose();task.check();}
    // The Casual F bake has split, inward-facing cheek normals. Smooth only
    // the facial oval in bind space, including the duplicate speech vertices.
    // Preserve UVs, indices, speech targets, skin weights and source bytes.
    if(url.pathname.endsWith('/npc-casual-f.glb')){
      for(const mesh of container.meshes){
        const p=mesh.getVerticesData?.('position'),n=mesh.getVerticesData?.('normal')?.slice();
        if(!p||!n||mesh.material?.name==='Mouth interior')continue;
        for(let i=0;i<p.length;i+=3){
          const x=p[i]+.0036,y=p[i+1]-1.546,z=p[i+2];
          if(z<.008||Math.abs(x)>.082||y<-.108||y>.09)continue;
          const t=Math.min(1,(z-.008)/.023,(.082-Math.abs(x))/.016,(y+.108)/.018,(.09-y)/.014);
          const nose=Math.exp(-((x/.017)**2+((y+.011)/.029)**2));
          const nx=x*(9+40*nose),ny=y*5.7+(y+.011)*22*nose,nz=1;
          const w=t/Math.hypot(nx,ny,nz);
          n[i]=n[i]*(1-t)+nx*w;n[i+1]=n[i+1]*(1-t)+ny*w;n[i+2]=n[i+2]*(1-t)+nz*w;
          const length=Math.hypot(n[i],n[i+1],n[i+2])||1;
          n[i]/=length;n[i+1]/=length;n[i+2]/=length;
        }
        mesh.setVerticesData('normal',n);
        if(mesh.material?.bumpTexture)mesh.material.bumpTexture.level=.18;
      }
    }
    root.VoidLipSync?.labelFaceParts?.(container,url);
    // Container-owned materials may sit outside scene.materials. Also cover a previously cached loader.
    for(const m of [...container.materials,...scene.materials])if(m.maxSimultaneousLights>scene.voidModelLightLimit)m.maxSimultaneousLights=scene.voidModelLightLimit;
    // Character models get their edge light now, before any of their materials is prepared (character-finish.js): a material's plugins must be in place first.
    try{globalThis.VoidCharacterFinish?.applyContainer?.(id,container);}catch(error){console.warn('[VOID//RUNNER character finish]',error);}
    trimLeadIn(container);
    return container;
  }

  /* The bind pose at both ends of a clip (18 Nov 2026). The talk, watch, drink and wipe clips that almost every figure carries (the crowd looks, the named
     residents, Fish, Eva, Admin, Iris, the companions) open with ONE key in the bind pose (arms straight out to the sides) and close by easing back into it
     over their last nine keys (about half a second). So every time such a loop came round the figure raised its arms out to both sides and dropped them
     again (the owner: "that arms down then out to both sides thing that many of the NPCs are currently doing"), and a clip started from its beginning flicked
     them out. leadInEnd(keys) / leadOutStart(keys): given an upper arm's rotation keys ({frame, value:[x,y,z,w]}), the frame the clip should start at (the
     first key that leaves a bind-pose opening by more than 45 degrees) and end at (where the closing ease toward that same pose begins), else null.
     trimLeadIn plays each such clip between the two; copies of a figure get the same range (keepTrim). The model files are untouched. */
  const keyAngle=(p,q)=>2*Math.acos(Math.min(1,Math.abs(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+p[3]*q[3])));
  function leadInEnd(keys){if(!keys||keys.length<4)return null;const p=keys[0].value;
    // the opening key may be doubled (Babylon copies a clip's first key to frame 0): skip copies of it, then look at the first key that differs
    for(let i=1;i<Math.min(4,keys.length-1);i++){const a=keyAngle(p,keys[i].value);if(a<.02)continue;return a>Math.PI/4?keys[i].frame:null;}return null;}
  function leadOutStart(keys){if(leadInEnd(keys)===null)return null;const bind=keys[0].value,n=keys.length,d=i=>keyAngle(keys[i].value,bind);if(d(n-1)>.05)return null;
    // back from the end while each key is clearly further from the bind pose than the one after it (the closing ease); stop at the plateau before it
    let i=n-1;while(i>1&&d(i-1)>d(i)+.02)i--;return i<n-1&&n-1-i<=n*.25?keys[i].frame:null;}
  function trimLeadIn(container){let n=0;for(const g of container?.animationGroups||[]){let start=null,end=null;
    for(const ta of g.targetedAnimations){if(ta.animation.targetProperty!=='rotationQuaternion'||!/(^|:)(Left|Right)Arm$/.test(ta.target?.name||''))continue;const keys=ta.animation.getKeys().map(k=>({frame:k.frame,value:k.value.asArray?k.value.asArray():k.value}));if(keys[0].frame>g.from+1e-3)continue;   // only keys that open the clip count
     const f=leadInEnd(keys),e=leadOutStart(keys);if(f!==null)start=Math.max(start??f,f);if(e!==null)end=Math.min(end??e,e);}
    if(start!==null&&(end??g.to)>start){g.normalize(start,end??g.to);n++;}}
   return n;}
  // A copy of a model (instantiateModelsToScene) rebuilds each clip's range from its keys: give the copies the trimmed start again (groups come in the same order).
  function keepTrim(container,result){(result?.animationGroups||[]).forEach((g,i)=>{const src=container?.animationGroups?.[i];if(src&&src.name&&g.name.endsWith(src.name)&&(src.from>g.from+1e-3||src.to<g.to-1e-3)&&src.from<src.to)g.normalize(src.from,src.to);});return result;}

  // What the glTF loader does to every material when a model finishes loading (above), done now: one light slot per light in the scene, at most eight.
  // A place calls this before its loading screen lifts (neochinatown.js prepare), so the next model to arrive changes no material and no shader is rebuilt
  // mid-walk. A material lit by no more lights than it already had slots for draws exactly the same; one lit by more is drawn as it would be after that model.
  // keepLights: settle now, and return a check for each frame that settles again whenever the scene's number of materials has changed (a road taxi, a
  // figure's tinted clothes made after the loading screen), before that frame is drawn.
  function keepLights(scene){settleLights(scene);let count=scene?.materials?.length;return ()=>{const n=scene?.materials?.length;if(n!==count){count=n;settleLights(scene);}};}
  function settleLights(scene){const n=Math.min(8,scene?.lights?.length||0);let raised=0;for(const m of scene?.materials||[])if(m.maxSimultaneousLights!==undefined&&m.maxSimultaneousLights<n){m.maxSimultaneousLights=n;raised++;}if(raised)scene.incrementRenderId?.();return raised;}   /* a scene that has drawn no frame since takes its shaders as current: this makes the next readiness check look again */

  // Clones own skeletons (including their bone textures) and animation groups; materials stay with the container.
  // A copy's own face shapes (morph targets). instantiateModelsToScene gives each copied mesh its own manager, and each manager holds a GPU texture that disposing the
  // mesh does not free: every visit to an area with characters left a pair of them behind (site audit, 9 Dec 2026). Managers a mesh outside the copy still uses are left alone.
  function ownMorphs(result,owner) {
    const meshes=new Set((result.rootNodes||[]).flatMap(n=>[n,...(n.getChildMeshes?.()||[])])),own=new Set();
    for(const m of meshes)if(m.morphTargetManager&&!m.isAnInstance)own.add(m.morphTargetManager);
    // Keep exact manager identity evidence separate from animation and skeleton cleanup.
    const retained=new Set();let finished=false,verify=()=>false;
    try{
      const scene=owner.getScene?.(),registry=scene?.morphTargetManagers,originalMeshes=scene?.meshes,tracked=[...own];
      const valid=Array.isArray(result.rootNodes)&&result.rootNodes.every(n=>typeof n.getChildMeshes==='function')&&
        Array.isArray(registry)&&Array.isArray(originalMeshes)&&tracked.every(manager=>registry.includes(manager)&&manager.getScene?.()===scene)&&
        [...meshes].every(m=>!own.has(m.morphTargetManager)||originalMeshes.includes(m));
      verify=()=>finished&&valid&&Array.isArray(scene.morphTargetManagers)&&Array.isArray(scene.meshes)&&tracked.every(manager=>{
        const current=scene.morphTargetManagers;
        if(retained.has(manager))return registry.includes(manager)&&current.includes(manager)&&
          scene.meshes.some(m=>!meshes.has(m)&&!m.isDisposed()&&m.morphTargetManager===manager);
        return !registry.includes(manager)&&!current.includes(manager);
      });
    }catch(e){}
    const dispose=()=>{if(own.size){
      const scene=[...own][0].getScene?.();
      for(const m of scene?.meshes||[])if(!meshes.has(m)&&!m.isDisposed()&&own.has(m.morphTargetManager)){
        retained.add(m.morphTargetManager);own.delete(m.morphTargetManager);
      }
      for(const manager of own)manager.dispose();own.clear();
    }finished=true;};
    dispose.verified=()=>{try{return verify()===true;}catch(e){return false;}};
    return dispose;
  }
  const instanceMorphEvidence=new WeakMap();
  function instanceMorphCleanupVerified(owner){
    try{return instanceMorphEvidence.get(owner)?.()===true;}catch(e){return false;}
  }
  // Separate exact registry evidence for the copy's animation groups and skeletons. A callback returning is not proof of removal.
  const instanceAnimationEvidence=new WeakMap();
  function instanceAnimationCleanupVerified(owner){
    try{return instanceAnimationEvidence.get(owner)?.()===true;}catch(e){return false;}
  }
  function ownInstance(result, owner) {
    let disposed=false;const morphs=ownMorphs(result,owner);
    try{
      const previous=instanceMorphEvidence.get(owner);
      instanceMorphEvidence.set(owner,()=>disposed&&(!previous||previous())&&morphs.verified());
    }catch(e){instanceMorphEvidence.set(owner,()=>false);}
    try{
      const previous=instanceAnimationEvidence.get(owner);
      const scene=owner.getScene?.(),kinds=['animationGroups','skeletons'];
      const tracked=kinds.map(key=>({key,registry:scene?.[key],items:Array.isArray(result[key])?result[key].slice():null}));
      const valid=tracked.every(({registry,items})=>Array.isArray(registry)&&items!==null&&items.every(item=>item&&registry.includes(item)));
      instanceAnimationEvidence.set(owner,()=>disposed&&valid&&(!previous||previous())&&tracked.every(({key,registry,items})=>{
        const current=scene[key];
        return Array.isArray(current)&&items.every(item=>!registry.includes(item)&&!current.includes(item));
      }));
    }catch(e){instanceAnimationEvidence.set(owner,()=>false);}
    const dispose=()=>{if(disposed)return;disposed=true;
      for(const g of result.animationGroups||[]){g.stop();g.dispose();}
      for(const s of result.skeletons||[])s.dispose();
      morphs();
    };
    owner.onDisposeObservable.addOnce(dispose);
    return dispose;
  }
  // `only` names one model of a kit file (several models sharing their textures): the copy keeps just that one.
  function instance(id, parent, only) {
    const item = containers.get(id);
    if (!item) return null;
    return instantiateOwned(item,id,parent,only);
  }
  function instantiateOwned(item,id,parent,only) {
    const result = keepTrim(item.container, item.container.instantiateModelsToScene(name => id + '-' + name, false)),
      node = new BABYLON.TransformNode(id + '-model', parent.getScene()),
      asset = new BABYLON.TransformNode(id + '-asset', parent.getScene());
    node.parent = parent;
    asset.parent = node;
    for (const mesh of result.rootNodes) mesh.parent = asset;
    if (only) {
      const keep = id + '-' + only, pieces = result.rootNodes.flatMap(r => r.getChildren());
      if (!pieces.some(p => p.name === keep)) { for (const r of result.rootNodes) r.dispose(); node.dispose(); asset.dispose(); return null; }
      for (const p of pieces) if (p.name !== keep) p.dispose();
    }
    asset.scaling.setAll(item.def.scale || 1);
    asset.rotation.y = item.def.yaw || 0;
    // Cloned clips belong to this copy; they start stopped and the caller picks one (crowd figures).
    for (const group of result.animationGroups) group.stop();
    node.metadata = { animationGroups: result.animationGroups };
    ownInstance(result,node);
    return node;
  }
  // Private guard asset pool for a single isolated scene. It uses the same
  // validated importer and clone bookkeeping as ordinary assets, but never
  // registers a container, request or listener in the shared scene cache.
  // Close only after the gate releases its clones and subscriptions. A
  // completed drain is not independent renderer/scene disposal evidence.
  function createSceneModelProvider(scene,{load=loadContainer,verifyTextureDisposal=false,verifyOriginalAssetDisposal=false,verifyTextureCacheDisposal=false}={}){
    if(!scene||scene.isDisposed!==false||typeof load!=='function')throw Error('Invalid private model scene');
    const requests=new Map(),ready=new Map(),failed=new Map(),listeners=new Set(),instances=new Set(),disposeFailed=new Set();
    let closing=false,uncertain=false,creating=false,draining=false;
    if(typeof verifyTextureDisposal!=='boolean')throw Error('Invalid private texture audit option');
    if(typeof verifyOriginalAssetDisposal!=='boolean')throw Error('Invalid private original asset audit option');
    if(typeof verifyTextureCacheDisposal!=='boolean'||(verifyTextureCacheDisposal&&!verifyTextureDisposal))
      throw Error('Invalid private texture cache audit option');
    // Engine cache identities are bookkeeping evidence, not physical GPU memory.
    // Never evict or dispose an engine cache entry directly. Attribute only
    // handles observed on our own original wrappers after the pool baseline.
    const cacheEngine=verifyTextureCacheDisposal?scene.getEngine?.():null;
    const cacheReader=cacheEngine?.getLoadedTexturesCache;
    const observedCacheHandles=new Set();
    function readCache(){
      if(!cacheEngine||typeof cacheReader!=='function'||cacheEngine.getLoadedTexturesCache!==cacheReader)
        throw Error('Missing original private engine cache reader');
      const list=cacheReader.call(cacheEngine);
      if(!Array.isArray(list))throw Error('Invalid private engine cache registry');
      return new Set(list);
    }
    function liveForeignWrappers(){
      if(!Array.isArray(cacheEngine.scenes))throw Error('Invalid engine scene registry');
      const wrappers=[];
      for(const other of cacheEngine.scenes){
        if(other===scene||other.isDisposed===true)continue;
        if(other.isDisposed!==false||!Array.isArray(other.textures))throw Error('Unconfirmed foreign scene textures');
        for(const wrapper of other.textures){
          if(typeof wrapper?.getInternalTexture!=='function')throw Error('Unconfirmed foreign texture handle');
          const handle=wrapper.getInternalTexture();
          if(handle)wrappers.push({other,wrapper,handle});
        }
      }
      return wrappers;
    }
    const cacheBaseline=verifyTextureCacheDisposal?readCache():null;
    const preservedCache=verifyTextureCacheDisposal?liveForeignWrappers().filter(row=>cacheBaseline.has(row.handle)):[];
    function observeCacheHandles(rows){
      if(!verifyTextureCacheDisposal)return;
      const cache=readCache();
      for(const {texture} of rows){
        if(typeof texture.getInternalTexture!=='function')throw Error('Unconfirmed private texture handle');
        const handle=texture.getInternalTexture();
        if(handle&&cache.has(handle)&&!cacheBaseline.has(handle))observedCacheHandles.add(handle);
      }
    }
    function confirmTextureCacheDisposal(){
      if(!verifyTextureCacheDisposal||!closing||uncertain||ready.size||scene.isDisposed!==true)return false;
      try{
        const cache=readCache(),foreign=liveForeignWrappers(),handles=new Set(foreign.map(row=>row.handle));
        // A genuinely shared handle may remain cached, but only while a
        // surviving foreign scene wrapper still owns the exact same identity.
        if([...observedCacheHandles].some(handle=>cache.has(handle)&&!handles.has(handle)))return false;
        // Preserve baseline handles still referenced by the same live foreign
        // wrapper. Natural source-scene retirement or texture replacement is
        // not a private-pool leak.
        return preservedCache.every(row=>!foreign.some(now=>now.other===row.other&&now.wrapper===row.wrapper&&now.handle===row.handle)||cache.has(row.handle));
      }catch{return false;}
    }
    const textureOwners=new WeakMap(),originalAssetOwners=new WeakMap();
    const originalAssetKeys=['meshes','transformNodes','materials'];
    const originalRigKeys=['skeletons','animationGroups'],originalRigOwners=new WeakMap();
    const live=()=>scene.isDisposed===false;
    const failure=(id,error)=>{failed.set(id,String(error?.message||error));uncertain=true;return false;};
    function container(id){return !closing&&live()?ready.get(id)?.container||null:null;}
    function requestModel(id,def,requestedScene=scene){
      if(closing||!live()||requestedScene!==scene||typeof id!=='string'||!id.trim()||typeof def?.src!=='string'||!def.src.trim())return Promise.resolve(false);
      const spec=Object.freeze({src:def.src,scale:def.scale||1,yaw:def.yaw||0});
      if(!Number.isFinite(spec.scale)||spec.scale<=0||!Number.isFinite(spec.yaw))return Promise.resolve(false);
      const previous=requests.get(id);
      if(previous)return previous.spec.src===spec.src&&previous.spec.scale===spec.scale&&previous.spec.yaw===spec.yaw?previous.promise:Promise.resolve(false);
      const record={spec,pending:true,promise:null};
      // Register before calling the importer, including synchronous reentry.
      record.promise=Promise.resolve().then(async()=>{
        if(closing||!live())return false;
        let c;
        try{
          c=await load(spec,scene,undefined,id);
          if(!c||c.scene!==scene||typeof c.dispose!=='function'||[...ready.values()].some(item=>item.container===c))
            return failure(id,'Unconfirmed private model ownership');
          const item={container:c,def:spec,registeredTextures:new Set(),textureRegistry:null,textureRegistrationFailed:false,textureAudit:null,originalAssetAuditFailed:false,originalAssetAudit:null,originalRigAudit:null};
          ready.set(id,item);
          if(verifyTextureDisposal){
            try{armTextureAudit(item);}catch(e){item.textureRegistrationFailed=true;return failure(id,e);}
          }
          if(verifyOriginalAssetDisposal){
            try{armOriginalAssetAudit(item);armOriginalRigAudit(item);}catch(e){item.originalAssetAuditFailed=true;return failure(id,e);}
          }
          if(closing||!live())return false;
          for(const listener of [...listeners])if(!closing&&live()&&listeners.has(listener))try{listener(id,true);}catch(e){}
          return !closing&&live();
        }catch(e){return failure(id,e);}
      }).finally(()=>{record.pending=false;});
      requests.set(id,record);
      return record.promise;
    }
    function onLoaded(listener){
      if(!closing&&live()&&typeof listener==='function')listeners.add(listener);
      const off=()=>listeners.delete(listener);off.isSubscribed=()=>listeners.has(listener);return off;
    }
    // Strict private destination pools preserve original detached wrapper
    // identities at import, before clone or registry mutation. A successful
    // container.dispose() return is not independent disposal evidence.
    function armTextureAudit(item){
      const list=item.container.textures;
      if(!Array.isArray(list)||new Set(list).size!==list.length)throw Error('Unconfirmed original private texture list');
      const rows=list.map(texture=>{
        if(!texture||texture.getScene?.()!==scene||typeof texture.dispose!=='function')throw Error('Unconfirmed original private texture owner');
        const other=textureOwners.get(texture);
        if(other){other.textureRegistrationFailed=true;throw Error('Original private texture claimed twice');}
        const observable=texture.onDisposeObservable;
        if(typeof observable?.addOnce!=='function'||!Array.isArray(observable.observers))throw Error('Missing original private texture disposal observable');
        return {texture,observable,observer:null,disposed:false};
      });
      item.textureAudit={list,rows};
      observeCacheHandles(rows);
      for(const row of rows){
        textureOwners.set(row.texture,item);
        row.observer=row.observable.addOnce(()=>{row.disposed=true;});
        if(!row.observer||!row.observable.observers.includes(row.observer)||row.disposed)throw Error('Cannot observe original private texture disposal');
      }
    }
    function requireTextureAudit(item){
      const audit=item.textureAudit,list=item.container.textures;
      if(!audit||list!==audit.list||!Array.isArray(list)||list.length!==audit.rows.length||
        new Set(list).size!==list.length||audit.rows.some(row=>!list.includes(row.texture)||
        row.texture.getScene?.()!==scene||textureOwners.get(row.texture)!==item||row.disposed||
        row.texture.onDisposeObservable!==row.observable||!Array.isArray(row.observable.observers)||
        !row.observable.observers.includes(row.observer)))throw Error('Original private texture ownership changed before disposal');
      observeCacheHandles(audit.rows);
    }
    // Observe original detached mesh, node and material identities before
    // instantiation. Clearing a container list alone is not disposal proof.
    function armOriginalAssetAudit(item){
      const seen=new Set();
      const groups=originalAssetKeys.map(key=>{
        const list=item.container[key];
        if(!Array.isArray(list)||!Array.isArray(scene[key]))throw Error('Unconfirmed original private '+key+' registry');
        const rows=list.map(asset=>{
          if(!asset||asset.getScene?.()!==scene||typeof asset.dispose!=='function'||seen.has(asset))
            throw Error('Unconfirmed original private '+key+' ownership');
          seen.add(asset);
          const other=originalAssetOwners.get(asset);
          if(other){other.originalAssetAuditFailed=true;throw Error('Original private asset claimed twice');}
          const observable=asset.onDisposeObservable;
          if(typeof observable?.addOnce!=='function'||!Array.isArray(observable.observers))
            throw Error('Missing original private asset disposal observable');
          return {asset,observable,observer:null,disposed:false};
        });
        return {key,list,rows};
      });
      item.originalAssetAudit=groups;
      for(const {rows} of groups)for(const row of rows){
        originalAssetOwners.set(row.asset,item);
        row.observer=row.observable.addOnce(()=>{row.disposed=true;});
        if(!row.observer||!row.observable.observers.includes(row.observer)||row.disposed)
          throw Error('Cannot observe original private asset disposal');
      }
    }
    function requireOriginalAssetAudit(item){
      const groups=item.originalAssetAudit;
      if(!groups||groups.some(({key,list,rows})=>item.container[key]!==list||
        !Array.isArray(scene[key])||list.length!==rows.length||new Set(list).size!==list.length||
        rows.some(row=>!list.includes(row.asset)||row.asset.getScene?.()!==scene||
          originalAssetOwners.get(row.asset)!==item||row.disposed||
          row.asset.onDisposeObservable!==row.observable||!Array.isArray(row.observable.observers)||
          !row.observable.observers.includes(row.observer))))
        throw Error('Original private asset ownership changed');
    }
    function originalAssetsDisposed(item){
      return item.originalAssetAudit?.every(({key,rows})=>Array.isArray(scene[key])&&
        rows.every(row=>row.disposed&&!scene[key].includes(row.asset)))===true;
    }
    // Detached rigs do not consistently expose disposal observables. Observe the
    // exact original method, rather than treating registry removal as proof.
    function rigScene(rig){return typeof rig.getScene==='function'?rig.getScene():rig._scene;}
    function armOriginalRigAudit(item){
      const seen=new Set();
      const groups=originalRigKeys.map(key=>{
        const list=item.container[key];
        if(!Array.isArray(list)||!Array.isArray(scene[key]))throw Error('Unconfirmed original private '+key+' registry');
        const rows=list.map(rig=>{
          if(!rig||rigScene(rig)!==scene||typeof rig.dispose!=='function'||seen.has(rig))
            throw Error('Unconfirmed original private '+key+' ownership');
          seen.add(rig);
          const other=originalRigOwners.get(rig);
          if(other){other.originalAssetAuditFailed=true;throw Error('Original private rig claimed twice');}
          return {rig,release:rig.dispose,calls:0,completed:0,foreign:0,wrapper:null};
        });
        return {key,list,rows};
      });
      item.originalRigAudit=groups;
      for(const {rows} of groups)for(const row of rows){
        originalRigOwners.set(row.rig,item);
        row.wrapper=function(...args){
          row.calls++;
          if(this!==row.rig){row.foreign++;return row.release.apply(this,args);}
          const result=row.release.apply(this,args);
          if(result!==false)row.completed++;
          return result;
        };
        row.rig.dispose=row.wrapper;
        if(row.rig.dispose!==row.wrapper)throw Error('Cannot observe original private rig disposal');
      }
    }
    function requireOriginalRigAudit(item,beforeMount=false){
      const groups=item.originalRigAudit;
      if(!groups||groups.some(({key,list,rows})=>item.container[key]!==list||
        !Array.isArray(scene[key])||list.length!==rows.length||new Set(list).size!==list.length||
        rows.some(row=>!list.includes(row.rig)||rigScene(row.rig)!==scene||
          originalRigOwners.get(row.rig)!==item||row.calls!==0||
          typeof row.rig.dispose!=='function'||(beforeMount&&row.rig.dispose!==row.wrapper))))
        throw Error('Original private rig ownership changed');
    }
    function originalRigsDisposed(item){
      return item.originalRigAudit?.every(({key,rows})=>Array.isArray(scene[key])&&
        rows.every(row=>row.calls===1&&row.completed===1&&row.foreign===0&&!scene[key].includes(row.rig)))===true;
    }
    // Babylon 8.26 registers shared materials when instantiating a detached
    // container, but not their texture wrappers. Register only the exact
    // private container textures before mounting; never add source nodes.
    function registerPrivateTextures(item){
      const textures=item.container.textures??[];
      if(!Array.isArray(textures))throw Error('Unconfirmed private texture list');
      if(!textures.length)return;
      const registry=scene.textures;
      if(!Array.isArray(registry)||typeof scene.addTexture!=='function'||
        (item.textureRegistry&&item.textureRegistry!==registry))throw Error('Unconfirmed private texture registry');
      const exact=new Set(textures);
      for(const texture of exact){
        if(!texture||texture.getScene?.()!==scene||typeof texture.dispose!=='function')
          throw Error('Unconfirmed private texture ownership');
        for(const other of ready.values())if(other!==item&&other.container.textures?.includes(texture)){
          other.textureRegistrationFailed=true;
          throw Error('Private texture claimed by another container');
        }
      }
      item.textureRegistry=registry;
      for(const texture of exact){
        item.registeredTextures.add(texture);
        if(!registry.includes(texture))scene.addTexture(texture);
        if(scene.textures!==registry||registry.filter(t=>t===texture).length!==1)
          throw Error('Unconfirmed private texture registration');
      }
    }
    function instance(id,parent){
      if(closing||creating||!live()||parent?.getScene?.()!==scene||parent.isDisposed?.()!==false)return null;
      const item=ready.get(id);if(!item||item.container.scene!==scene)return null;
      if(item.textureRegistrationFailed||item.originalAssetAuditFailed)return null;
      creating=true;
      try{
        try{if(verifyOriginalAssetDisposal){requireOriginalAssetAudit(item);requireOriginalRigAudit(item,true);}}catch(error){
          item.originalAssetAuditFailed=true;failure(id,error);return null;
        }
        try{if(verifyTextureDisposal)requireTextureAudit(item);registerPrivateTextures(item);}catch(error){
          item.textureRegistrationFailed=true;failure(id,error);return null;
        }
        const node=instantiateOwned(item,id,parent);
        if(!node||node.getScene?.()!==scene){uncertain=true;return null;}
        instances.add(node);
        if(closing||!live()){node.dispose(false,false);return null;}
        return node;
      }catch(e){uncertain=true;return null;}
      finally{creating=false;}
    }
    function dispose(){
      closing=true;
      if(draining||creating||!live()||listeners.size||[...requests.values()].some(r=>r.pending))return false;
      draining=true;
      try{
        // Refuse to release shared-within-this-pool materials under a live
        // guard, or under a clone whose rig/morph cleanup is unconfirmed.
        for(const node of instances)if(node.isDisposed?.()!==true||
          !instanceAnimationCleanupVerified(node)||!instanceMorphCleanupVerified(node))return false;
        for(const [id,item] of ready){
          if(disposeFailed.has(item.container)||item.textureRegistrationFailed||item.originalAssetAuditFailed)continue;
          try{
            const c=item.container;
            if(c.scene!==scene)throw Error('Unconfirmed private container ownership');
            if(verifyTextureDisposal)requireTextureAudit(item);
            if(verifyOriginalAssetDisposal){requireOriginalAssetAudit(item);requireOriginalRigAudit(item);}
            // Older Babylon AssetContainer scene-disposal observers can call
            // dispose again even after explicit drain. Protect only this owned
            // container, not the scene observer list or the shared cache.
            const release=c.dispose;
            let invoked=false,finished=false,result;
            const once=function(){
              if(invoked)return finished?result:false;
              invoked=true;
              result=release.call(c);
              finished=true;
              return result;
            };
            c.dispose=once;
            if(c.dispose!==once||once()===false)throw Error('Unconfirmed private container disposal');
            if(item.textureRegistry&&(scene.textures!==item.textureRegistry||
              [...item.registeredTextures].some(t=>item.textureRegistry.includes(t))))
              throw Error('Private container retained registered textures');
            if(verifyTextureDisposal&&(!Array.isArray(scene.textures)||item.textureAudit.rows.some(row=>!row.disposed||scene.textures.includes(row.texture))))
              throw Error('Original private texture disposal not independently observed');
            if(verifyOriginalAssetDisposal&&!originalAssetsDisposed(item))
              throw Error('Original private asset disposal not independently observed');
            if(verifyOriginalAssetDisposal&&!originalRigsDisposed(item))
              throw Error('Original private rig disposal not independently observed');
            ready.delete(id);
          }catch(e){disposeFailed.add(item.container);failure(id,e);}
        }
        return !uncertain&&ready.size===0;
      }catch(e){uncertain=true;return false;}
      finally{draining=false;}
    }
    return Object.freeze({ownsScene:target=>target===scene&&live()&&!closing,container,requestModel,onLoaded,instance,dispose,confirmTextureCacheDisposal,instanceAnimationCleanupVerified,instanceMorphCleanupVerified,get failed(){return new Map(failed);}});
  }

  async function prepare(scene, definitions, task) {
    release();const gen=generation,later=[],missed=[];
    await Promise.all(Object.entries(definitions).map(async ([id,def])=>{
      // Large optional models (crowd figures) load with the scene only when already in the offline cache.
      // Otherwise they wait until the scene is on screen, so they never slow it down, and are swapped in
      // when they arrive (onLoaded); a finished download is cached for next time.
      if(def.background&&!(await cached(def))){later.push([id,def]);return;}
      try{await VoidPreparation.run(t=>t.wait('optional',()=>load(id,def,scene,t),def.src));}catch(error){
        missed.push({id,asset:def.src,reason:error.message});
        // A timeout cancels the download and the service worker caches only finished ones, so a slow
        // connection would miss on every visit. Finish it in the background so the next visit has it.
        if(/timed out/.test(error.message)&&gen===generation&&!(await cached(def)))later.push([id,def]);
      }
    }));
    if(missed.length)console.warn('[VOID optional models] '+missed.length+' using procedural placeholders; timed-out downloads continue in the background for the next visit',missed);
    task?.check();
    // Once the scene is ready, so background downloads and parsing never hold up its readiness check.
    if(later.length){
      // First presentation is the readiness boundary: background parsing must not re-block whenReadyAsync.
      const batch={scene,items:later.slice(),observer:null};scheduled.add(batch);
      batch.observer=scene.onAfterRenderObservable.addOnce(()=>{scheduled.delete(batch);if(gen===generation){queue.push(...batch.items.map(([id,def])=>({id,def,scene,gen})));pump();}});
    }
  }
  async function cached(def){try{return typeof caches!=='undefined'&&!!(await caches.match(new URL(def.src,base).href));}catch{return false;}}
  // Background downloads, four at a time. Released scenes cancel theirs, so the next place loads at full speed.
  const backgroundLimit=120000,parallel=4;let generation=0;const listeners=new Set(),jobs=new Set(),scheduled=new Set(),queue=[],failed=new Map();
  function pump(){
    while(jobs.size<parallel&&queue.length){const next=queue.shift();if(next.gen===generation&&!next.scene.isDisposed)background(next);}
  }
  function background({id,def,scene,gen}){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(Error('Background model timed out.')),backgroundLimit);
    const task={signal:controller.signal,check(){if(controller.signal.aborted)throw controller.signal.reason;}},job={controller,gen,id};jobs.add(job);
    return loadContainer(def,scene,task,id).then(container=>{
      if(gen!==generation||scene.isDisposed){container.dispose();return false;}
      // Not a swap-in model (a timed-out prop or fitting): the finished download is now cached for the next visit.
      if(!def.background){container.dispose();return true;}
      containers.set(id,{container,def});failed.delete(id);
      for(const listener of listeners)try{listener(id,true);}catch(error){console.warn('[VOID//RUNNER assets] listener',error);}
      return true;
    },error=>{if(gen!==generation)return false;
      // Reported, not silent: the console says which model and why, VoidAssets.failed lists it, and listeners hear
      // (id, false) so stand-ins can switch to a look that did load.
      console.warn('[VOID optional model] failed',{id,asset:def.src,reason:error.message});failed.set(id,error.message);
      for(const listener of listeners)try{listener(id,false);}catch(e){console.warn('[VOID//RUNNER assets] listener',e);}return false;})
     .finally(()=>{clearTimeout(timer);jobs.delete(job);pump();});
  }
  // Repeated crowd requests must not starve a visible building. A mission
  // may promote its actor, but a retry cannot demote it or reset its age.
  function requestModel(id,def,scene,priority){
    const rank=priority==='mission'?3:priority==='foreground'?2:1;
    if(!scene||scene.isDisposed||container(id)||[...jobs].some(job=>job.gen===generation&&job.id===id))return;
    for(const batch of scheduled)batch.items=batch.items.filter(([key])=>key!==id);
    const i=queue.findIndex(item=>item.gen===generation&&item.id===id);
    if(i>=0){
      if(queue[i].rank>=rank)return;
      queue.splice(i,1);
    }
    const at=queue.findIndex(item=>(item.rank||0)<rank);
    queue.splice(at<0?queue.length:at,0,{id,def:{...def,background:true},scene,gen:generation,rank});
    pump();
  }
  // Called with a model id whenever a background model becomes available for the current scene.
  function onLoaded(listener){listeners.add(listener);const off=()=>listeners.delete(listener);off.isSubscribed=()=>listeners.has(listener);return off;}
  const pending=()=>jobs.size+queue.length+[...scheduled].reduce((n,b)=>n+b.items.length,0);

  // Transfer a prepared single-owner source to the proximity streamer, which will dispose it.
  function takeContainer(id){const item=containers.get(id);if(!item)return null;containers.delete(id);return item.container;}
  function unload(id){const item=containers.get(id);if(item){item.container.dispose();containers.delete(id);}}
  // Told just before the loaded models are let go (a change of place), so whoever still shows a copy of one can take it down first: a copy left standing for one more
  // frame is drawn without its model and breaks that frame (Mission 006's security robot, riding the elevator down; the owner, 11 Dec 2026).
  const releasing=new Set();
  function onRelease(listener){releasing.add(listener);return ()=>releasing.delete(listener);}
  function release() {
    for(const l of releasing)try{l();}catch(e){console.warn('[Assets] release listener',e.message);}
    generation++;queue.length=0;for(const b of scheduled)b.scene.onAfterRenderObservable.remove(b.observer);scheduled.clear();for(const job of jobs)job.controller.abort(Error('Scene released.'));
    for (const {
        container
      }
      of containers.values()) container.dispose();
    containers.clear();
  }
  // The loaded container for an id (for builders that place many copies themselves), or null.
  function container(id){return containers.get(id)?.container||null;}
  const api = {
    models,unload,container,takeContainer,requestModel,loadContainer,createSceneModelProvider,loadPlugin,ownInstance,instanceAnimationCleanupVerified,instanceMorphCleanupVerified,onLoaded,onRelease,get pending(){return pending();},get failed(){return new Map(failed);},
    validate,
    leadInEnd,leadOutStart,trimLeadIn,keepTrim,
    unpack,
    open,
    useKTX2Locally,
    useMeshoptLocally,
    load,
    instance,
    prepare,
    release,
    settleLights,
    keepLights,
    isCached:src=>cached({src})   // is a model already in the offline cache (then loading it costs no download)
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.VoidAssets = api;
})(globalThis);
