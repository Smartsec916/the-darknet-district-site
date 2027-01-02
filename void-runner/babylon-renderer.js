/* Presentation only. The caller owns physics, combat, campaign and animation timing. */
(function(root) {
  const base = new URL('.', document.currentScript.src);
  // scale below 1 supersamples; maxDpr is how much of devicePixelRatio the buffer may use;
  // maxWidth/maxHeight are the framebuffer cap. Ultra is the largest (above 4K).
  // glow 0 means no post stack. The other numbers are bloom, MSAA and a light sharpen.
  // Bloom and glow are deliberately restrained (the values the game had before 12 Nov 2026): a low threshold with a heavy weight
  // makes every lit surface bleed and the whole picture look hazy. Only true light sources should bloom.
  const presets = {
    low: {
      scale: 1.5,
      maxDpr: 1,
      maxWidth: 1920,
      maxHeight: 1080,
      rocks: 18,
      stars: 180,
      fragments: 60,
      glow: 0
    },
    // MEDIUM (the default): the picture is drawn at the page's own size (scale 1) with at most 1.25x the pixel ratio and never above 2560x1440, so no screen is forced to 4K.
    // Two-sample MSAA plus FXAA, restrained bloom and a half-size glow layer keep the neon look at a moderate cost.
    medium: {
      scale: 1,
      maxDpr: 1.25,
      maxWidth: 2560,
      maxHeight: 1440,
      rocks: 34,
      stars: 360,
      fragments: 120,
      samples: 2,
      bloomThreshold: .8,
      bloomWeight: .28,
      bloomKernel: 48,
      bloomScale: .5,
      sharpen: .22,
      glow: .3
    },
    high: {
      scale: .85,
      maxDpr: 2,
      maxWidth: 3840,
      maxHeight: 2160,
      rocks: 48,
      stars: 600,
      fragments: 220,
      samples: 4,
      bloomThreshold: .78,
      bloomWeight: .32,
      bloomKernel: 48,
      bloomScale: .5,
      sharpen: .3,
      glow: .45
    },
    ultra: {
      scale: .75,
      maxDpr: 2,
      maxWidth: 5120,
      maxHeight: 2880,
      rocks: 64,
      stars: 900,
      fragments: 320,
      samples: 4,
      bloomThreshold: .74,
      bloomWeight: .38,
      bloomKernel: 64,
      bloomScale: .5,
      sharpen: .36,
      glow: .55
    }
  };
  let engine, scene, camera, surface, loadPromise, spaceRoot, roomRoot, planet, station, sky, cockpit, rocks = [],
    ships = new Map(),
    pools = {},
    poolSources = {},
    effects = new Map(),
    signs = [];
  let activeLocation = null,
    room = null,
    quality = 'medium',
    materials = {},
    lastWidth = 0,
    lastHeight = 0;
  let roomFrame = 0;const doorCache={root:null,count:-1,list:[]};
  const diagnostics = {
    ready: false,
    location: null,
    preparations: 0,
    frames: 0,
    meshCount: 0,
    exteriorReady: false
  };
  const B = () => root.BABYLON;
  const vector = o => new(B().Vector3)(o.x, -o.y, o.z);

  function color(hex) {
    return B().Color3.FromHexString(hex);
  }

  // Station window glass: almost clear, with faint scratches and scuffs and a little specular glint, so the view
  // outside reads true instead of through a green-teal tint (the owner, 2026-10-23).
  function windowGlass(){
    if(materials['window-glass-clear'])return materials['window-glass-clear'];
    const b=B(),t=new b.DynamicTexture('window-scratches',{width:512,height:512},scene,true),g=t.getContext();let seed=11;const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    g.clearRect(0,0,512,512);g.fillStyle='rgba(200,220,230,.035)';g.fillRect(0,0,512,512);
    for(let i=0;i<70;i++){const x=rnd()*512,y=rnd()*512,a=(rnd()-.5)*.6+(i%3?0:Math.PI/2),l=20+rnd()*140;g.strokeStyle='rgba(235,245,250,'+(.08+rnd()*.22)+')';g.lineWidth=.6+rnd()*.9;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
    for(let i=0;i<14;i++){const x=rnd()*512,y=rnd()*512,r=10+rnd()*36,s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,'rgba(220,230,235,.07)');s.addColorStop(1,'rgba(220,230,235,0)');g.fillStyle=s;g.fillRect(x-r,y-r,r*2,r*2);}
    t.update();t.hasAlpha=true;t.uScale=4;t.vScale=1;
    const m=new b.StandardMaterial('window-glass-clear',scene);m.diffuseTexture=t;m.useAlphaFromDiffuseTexture=true;m.diffuseColor=new b.Color3(.85,.92,.96);m.specularColor=new b.Color3(.55,.6,.65);m.specularPower=96;m.backFaceCulling=false;
    return materials['window-glass-clear']=m;
  }
  function material(name, hex, emissive = false, alpha = 1) {
    const key = name + hex + alpha;
    if (materials[key]) return materials[key];
    const m = new(B().StandardMaterial)(name, scene);
    m.diffuseColor = color(hex);
    m.specularColor = new(B().Color3)(.16, .19, .22);
    m.alpha = alpha;
    if (emissive) {
      m.emissiveColor = color(hex);
      m.disableLighting = true;
    } else if (['rock', 'hull', 'station', 'concrete', 'floor'].includes(name)) {
      const t = new(B().DynamicTexture)(name + '-surface', {
          width: 128,
          height: 128
        }, scene, false),
        g = t.getContext();
      g.fillStyle = '#c4c4c4';
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) {
        const x = (i * 73) % 128,
          y = (i * 37 + Math.floor(i / 128) * 11) % 128;
        g.fillStyle = i % 3 ? '#80808030' : '#ffffff30';
        g.fillRect(x, y, 1 + i % 4, 1);
      }
      if (name !== 'rock') {
        g.strokeStyle = '#33333390';
        g.strokeRect(1, 1, 126, 126);
        g.strokeRect(7, 7, 114, 114);
      }
      t.update();
      m.diffuseTexture = t;
    }
    return materials[key] = m;
  }

  function box(name, size, pos, mat, parent) {
    const m = B().MeshBuilder.CreateBox(name, {
      width: size[0],
      height: size[1],
      depth: size[2]
    }, scene);
    m.position.set(...pos);
    m.material = mat;
    m.parent = parent;
    return m;
  }

  function effectMaterial(kind) {
    const key = 'effect-' + kind;
    if (materials[key]) return materials[key];
    const b = B(),
      t = new b.DynamicTexture(key, {
        width: 128,
        height: 128
      }, scene, false),
      g = t.getContext(),
      r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    if (kind === 'ring') {
      r.addColorStop(0, '#ffd69c00');
      r.addColorStop(.76, '#ffd69c00');
      r.addColorStop(.84, '#ffd69caa');
      r.addColorStop(.94, '#ffd69c00');
      r.addColorStop(1, '#ffd69c00');
    } else {
      const c = kind === 'smoke' ? '#4e4b51' : kind === 'impact' ? '#8cdeff' : '#ff9e51';
      r.addColorStop(0, kind === 'smoke' ? c + '70' : '#fff5d8ff');
      r.addColorStop(.16, c + 'ec');
      r.addColorStop(.5, c + '65');
      r.addColorStop(1, c + '00');
    }
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    t.hasAlpha = true;
    t.update();
    const m = new b.StandardMaterial(key, scene);
    m.diffuseTexture = t;
    m.emissiveColor = new b.Color3(1, 1, 1);
    m.disableLighting = true;
    m.useAlphaFromDiffuseTexture = true;
    m.backFaceCulling = false;
    m.disableDepthWrite = true;
    m.alphaMode = kind === 'smoke' ? b.Engine.ALPHA_COMBINE : b.Engine.ALPHA_ADD;
    return materials[key] = m;
  }

  function effectPlane(kind) {
    const m = B().MeshBuilder.CreatePlane(kind, {
      size: 1
    }, scene);
    m.parent = spaceRoot;
    m.billboardMode = B().Mesh.BILLBOARDMODE_ALL;
    m.material = effectMaterial(kind);
    return m;
  }

  function disposeNode(node) {
    if (node) node.dispose(false, false);
  }

  function loadEngineOnce(task) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.dataset.voidRetry = 'engine';
      s.src = new URL('vendor/babylon-8.26.0.js', base);
      let done = false;
      const finish = error => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        task.signal.removeEventListener('abort', abort);
        if (error) { s.remove(); reject(error); }
        else resolve();
      };
      const abort = () => finish(task.signal.reason);
      const timer = setTimeout(() => finish(Error('Babylon download timed out.')), 60000);
      task.signal.addEventListener('abort', abort, {once:true});
      s.onload = () => finish(root.BABYLON?.Engine ? null : Error('Babylon script loaded without an engine.'));
      s.onerror = () => finish(Error('Babylon download failed.'));
      document.head.append(s);
    });
  }
  async function script(task) {
    if (root.BABYLON?.Engine) return;
    for (let attempt = 1; attempt <= 3; attempt++) {
      task.check();
      if(root.BABYLON?.Engine)return;
      VoidLoading.stage('core', attempt === 1 ? 'INITIALIZING ENGINE' : 'RETRYING ENGINE DOWNLOAD · '+attempt+'/3');
      try { await loadEngineOnce(task); return; }
      catch (error) {
        if (task.signal.aborted) throw error;
        console.warn('[VOID//RUNNER startup] engine download', {attempt, reason:error.message});
        if (attempt === 3) { const failure = Error('Babylon engine unavailable after 3 attempts. Check the connection, then retry.'); failure.phase='module'; throw failure; }
        await new Promise((resolve,reject) => {
          const abort=()=>{clearTimeout(timer);reject(task.signal.reason);};
          const timer=setTimeout(()=>{task.signal.removeEventListener('abort',abort);resolve();}, 700*2**(attempt-1)+Math.random()*300);
          task.signal.addEventListener('abort',abort,{once:true});
        });
      }
    }
  }
  function checkGraphics() {
    const probe=document.createElement('canvas');
    let context=null;
    try { context=probe.getContext('webgl2')||probe.getContext('webgl')||probe.getContext('experimental-webgl'); } catch {}
    if (!context) { const error=Error('WebGL could not start in this browser. Check graphics drivers and hardware acceleration, then retry.'); error.phase='graphics'; throw error; }
    context.getExtension('WEBGL_lose_context')?.loseContext();
  }
  // Shared camera look: ACES tone mapping, MSAA plus FXAA, a light sharpen, bloom and emissive glow.
  // Exposure stays near 1 so the tonemapper keeps shadows black and leaves the neon above the bloom threshold.
  // Low quality keeps only tone mapping. Every setting above Low gets the glow layer.
  // Reflection environment for PBR materials (imported models need one to show their detail).
  // Built in code, no downloads: a dim industrial room (gradient dome plus overhead strip lights),
  // captured once into a small cube map in a separate helper scene and shared with the game scene.
  const reflections = {
    helper: null, cube: null,
    apply(target, intensity = .7) {
      const b = B();
      if (!this.cube) {
        const s = this.helper = new b.Scene(target.getEngine());s.autoClear = true;
        const cam = new b.FreeCamera('env-camera', b.Vector3.Zero(), s);s.activeCamera = cam;
        const dome = b.MeshBuilder.CreateSphere('env-dome', {diameter: 400, segments: 16, sideOrientation: b.Mesh.BACKSIDE}, s);
        const tex = new b.DynamicTexture('env-gradient', {width: 8, height: 256}, s, false), g = tex.getContext(), grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#9aa6b4');grad.addColorStop(.45, '#4a5360');grad.addColorStop(.55, '#2a2f36');grad.addColorStop(1, '#0c0e11');g.fillStyle = grad;g.fillRect(0, 0, 8, 256);tex.update();
        const domeMat = new b.StandardMaterial('env-dome', s);domeMat.emissiveTexture = tex;domeMat.disableLighting = true;dome.material = domeMat;
        const probe = new b.ReflectionProbe('env-probe', 128, s);probe.refreshRate = b.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;probe.renderList.push(dome);
        for (let i = 0; i < 4; i++) {
          const strip = b.MeshBuilder.CreatePlane('env-strip', {width: 120, height: 10}, s), a = i * Math.PI / 2;
          strip.position.set(Math.cos(a) * 150, 90, Math.sin(a) * 150);strip.lookAt(b.Vector3.Zero());
          const m = new b.StandardMaterial('env-strip', s);m.emissiveColor = new b.Color3(1.6, 1.55, 1.45);m.disableLighting = true;strip.material = m;probe.renderList.push(strip);
        }
        this.cube = probe.cubeTexture;this.probe = probe;s.render();
        // A lost graphics context empties the cube; draw it again on restore.
        target.getEngine().onContextRestoredObservable.add(() => {probe.refreshRate = b.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;this.helper.render();});
      }
      target.environmentTexture = this.cube;target.environmentIntensity = intensity;
    }
  };
  const look = {
    apply(targetScene, targetCamera, level = quality) {
      const b = B(), ip = targetScene.imageProcessingConfiguration, state = targetScene.metadata ??= {};
      const tier = presets[level] || presets.medium;
      ip.toneMappingEnabled = true;
      ip.toneMappingType = b.ImageProcessingConfiguration.TONEMAPPING_ACES;
      ip.exposure = 1.55;
      ip.contrast = 1.06;
      ip.vignetteEnabled = level !== 'low';
      ip.vignetteWeight = .5;
      ip.vignetteStretch = .85;
      ip.vignetteColor = new b.Color4(0, 0, 0, 0);
      ip.vignetteBlendMode = b.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
      if (!tier.glow) {
        state.lookPipeline?.dispose(); state.lookPipeline = null;
        state.lookGlow?.dispose(); state.lookGlow = null; state.lookGlowSpec = '';
        return;
      }
      if (!state.lookPipeline) {
        try {
          const pipeline = new b.DefaultRenderingPipeline('void-look', true, targetScene, [targetCamera]);
          pipeline.imageProcessingEnabled = true;
          state.lookPipeline = pipeline;
        } catch (error) { console.warn('Post-processing unavailable; continuing without it.', error); state.lookPipeline = null; }
      }
      const pipeline = state.lookPipeline;
      if (pipeline) {
        pipeline.fxaaEnabled = true;
        pipeline.samples = tier.samples;
        pipeline.bloomEnabled = true;
        pipeline.bloomThreshold = tier.bloomThreshold;
        pipeline.bloomWeight = tier.bloomWeight;
        pipeline.bloomKernel = tier.bloomKernel;
        pipeline.bloomScale = tier.bloomScale;
        pipeline.sharpenEnabled = true;
        if (pipeline.sharpen) { pipeline.sharpen.edgeAmount = tier.sharpen; pipeline.sharpen.colorAmount = .3; }
      }
      // The glow buffer grows with the preset: half size on Medium, larger on High, largest on Ultra.
      const spec = (level === 'ultra' ? .85 : level === 'high' ? .65 : .5) + ':' + (level === 'ultra' ? 64 : level === 'high' ? 40 : 32);
      if (state.lookGlow && state.lookGlowSpec !== spec) { state.lookGlow.dispose(); state.lookGlow = null; }
      if (!state.lookGlow) {
        try {
          const parts = spec.split(':'), glow = new b.GlowLayer('void-glow', targetScene, { mainTextureRatio: +parts[0], blurKernelSize: +parts[1] });
          state.lookGlow = glow; state.lookGlowSpec = spec;
        } catch (error) { state.lookGlow = null; }
      }
      if (state.lookGlow) state.lookGlow.intensity = tier.glow;
    }
  };
  root.VoidLook = look;
  // Prepare real submeshes, including the sources of later clones. The engine polls
  // KHR_parallel_shader_compile where available. Completion can still trigger driver
  // reflection, so finish binding each program while the loading cover is present.
  async function prepareQuayMaterials(task, models) {
    const sources=new Set(models.flatMap(model=>model?.meshes||[]));
    const meshes=new Set([...scene.meshes,...sources]),originalLimits=new Map(),swapping=new Map();
    const glow=scene.effectLayers?.find(layer=>layer.name==='void-glow');
    async function compile(entries,glowPass=false){
      let pending=entries;
      while(pending.length){
        task.check();
        const engine=scene.getEngine(),previousPass=engine.currentRenderPassId;
        try{
          if(glowPass)engine.currentRenderPassId=glow._thinEffectLayer.objectRenderer.renderPassId;
          pending=pending.filter(({mesh,sub,material,instances})=>{
            if(mesh.isDisposed())return false;
            if(glowPass)return !glow.isReady(sub,instances);
            const ready=material._storeEffectOnSubMeshes?material.isReadyForSubMesh(mesh,sub,instances):material.isReady(mesh,instances);
            return !ready;
          });
        }finally{engine.currentRenderPassId=previousPass;}
        if(pending.length)await new Promise(resolve=>setTimeout(resolve,16));
      }
    }
    const entries=[],figures=[],probes=[],streamed=[],preparedGeometry=new Map();
    function probeFor(entry,material,rendering=entry.mesh){
      const {sub,mesh}=entry;
      const probe=new (B().SubMesh)(sub.materialIndex,sub.verticesStart,sub.verticesCount,sub.indexStart,sub.indexCount,mesh,mesh,false,false);
      probe.getMaterial=()=>material;probe.getRenderingMesh=()=>rendering;probes.push(probe);
      return {...entry,sub:probe,material};
    }
    roomRoot.onDisposeObservable.addOnce(()=>{for(const probe of probes)probe.resetDrawCache();});
    for(const mesh of meshes){
      if(mesh.sourceMesh||!mesh.subMeshes?.length)continue;
      // Detached glTF sources have no scene lights. Match the real clone's lighting
      // before compiling so its skinned material doesn't require a new program.
      if(sources.has(mesh))mesh._resyncLightSources?.();
      for(const sub of mesh.subMeshes){
        const material=sub.getMaterial();if(!material)continue;
        const entry={mesh,sub,material,instances:!!(mesh.hasInstances||mesh.hasThinInstances)};
        entries.push(entry);
        // glTF also checks readiness before a streamed primitive owns its index
        // buffer. Babylon keys that program separately, even on WebGL2. Describe
        // that import stage to a private probe without changing the actual geometry.
        if(sources.has(mesh)&&mesh.skeleton&&mesh.geometry?.getIndexBuffer()){
          const rendering=Object.create(mesh),geometry=Object.create(mesh.geometry);
          geometry.getIndexBuffer=()=>null;Object.defineProperty(rendering,'geometry',{value:geometry});
          const unindexed=probeFor(entry,material,rendering);
          entries.push(unindexed);figures.push(unindexed);streamed.push(entry,unindexed);
        }
        // A later crowd visit can select another already-built outfit. Use a detached
        // submesh with the same indexed geometry so this never dresses the visible actor.
        for(const variant of root.VoidNPCVariants?.preparedFor(material.metadata?.npcVariantOf||material)||[]){
          if(variant===material||!mesh.geometry)continue;
          let seen=preparedGeometry.get(variant);if(!seen){seen=new Set();preparedGeometry.set(variant,seen);}
          if(seen.has(mesh.geometry))continue;seen.add(mesh.geometry);
          const extra=probeFor(entry,variant);entries.push(extra);figures.push(extra);
          if(!swapping.has(variant))swapping.set(variant,variant.allowShaderHotSwapping);
          if(!originalLimits.has(variant))originalLimits.set(variant,variant.maxSimultaneousLights);
        }
        if(!swapping.has(material))swapping.set(material,material.allowShaderHotSwapping);
        if(material.maxSimultaneousLights!==undefined){
          figures.push(entry);originalLimits.set(material,material.maxSimultaneousLights);
        }
      }
    }
    try{
      for(const material of swapping.keys())material.allowShaderHotSwapping=false;
      await compile(entries);
      if(glow?._thinEffectLayer?.objectRenderer?.renderPassId!=null)await compile(entries,true);
      // The loader can increase an imported material's light slots on the next import.
      // Compile both genuine configurations and restore each original material value.
      for(const slots of [4,scene.voidModelLightLimit||8]){
        for(const material of originalLimits.keys())material.maxSimultaneousLights=slots;
        // A material dirties only registered scene meshes. Streaming containers and
        // unattached outfit probes also need their light and geometry defines refreshed.
        for(const {sub} of figures){
          const draw=sub._drawWrapper;
          draw?.defines?.markAllAsDirty?.();
          if(draw)draw._wasPreviouslyReady=false;
        }
        scene.incrementRenderId();await compile(figures);
      }
      // A fresh import can also start directly at the area's eight-slot budget.
      const fresh=streamed.map(entry=>probeFor(entry,entry.material,entry.sub.getRenderingMesh()));
      scene.incrementRenderId();await compile(fresh);
    }finally{
      for(const [material,slots] of originalLimits)material.maxSimultaneousLights=slots;
      for(const [material,original] of swapping)material.allowShaderHotSwapping=original;
      scene.incrementRenderId();
    }
  }
  async function initialize(task) {
    if (!task) return VoidPreparation.run(t=>initialize(t));
    if (engine && diagnostics.ready) return;
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      checkGraphics();
      await task.wait('module',()=>script(task),new URL('vendor/babylon-8.26.0.js',base).href);
      task.check();
      const b = B();
      surface = document.createElement('canvas');
      surface.setAttribute('aria-hidden', 'true');
      // No second audio context and no second animation loop.
      try { engine = new b.Engine(surface, true, {
        preserveDrawingBuffer: true,
        stencil: true,
        audioEngine: false
      }); } catch(cause) {
        const error=Error('WebGL engine could not start. Check graphics drivers and browser hardware acceleration.');
        error.phase='graphics';error.cause=cause;throw error;
      }
      scene = new b.Scene(engine);
      scene.clearColor = new b.Color4(.008, .018, .035, 1);
      camera = new b.FreeCamera('presentation-camera', b.Vector3.Zero(), scene);
      camera.minZ = .1;
      camera.maxZ = 3500;
      camera.inputs.clear();
      const hemi = new b.HemisphericLight('ambient', new b.Vector3(0, 1, 0), scene);
      hemi.intensity = .48;
      hemi.groundColor = new b.Color3(.12, .15, .21);
      const sun = new b.DirectionalLight('sun', new b.Vector3(.6, -.7, .4), scene);
      sun.intensity = 1.5;
      look.apply(scene, camera);
      reflections.apply(scene);
      diagnostics.ready = true;
      engine.onContextLostObservable.add(() => {
        diagnostics.ready = false;
        diagnostics.exteriorReady = false;
        VoidLoading.graphicsState?.('lost');
        root.VoidHeadset?.exit();
      });
      engine.onContextRestoredObservable.add(() => {
        diagnostics.ready = true;
        VoidLoading.graphicsState?.('restored');
      });
    })().catch(error => {
      scene?.dispose(); engine?.dispose();
      scene=engine=camera=surface=null;
      diagnostics.ready=false;
      loadPromise = null;
      throw error;
    });
    return loadPromise;
  }

  // Faction ships (design doc 08). The Communion builds smooth, pale, automated hulls with cyan
  // light; the Natural Order builds boxy, plated, crewed hulls with exposed pipes and amber burners.
  // Imported models registered as 'ship:<name>' replace these through the asset hook above.
  function factionShipModel(name, parent) {
    const b = B(), node = new b.TransformNode(name, scene), heavy = /warden|hauler/.test(name);node.parent = parent;
    const ellipsoid = (id, scale, pos, mat, rot) => {const m = b.MeshBuilder.CreateSphere(id, {diameter: 1, segments: 10}, scene);m.parent = node;m.scaling.set(...scale);m.position.set(...pos);if (rot) m.rotation.set(...rot);m.material = mat;return m;};
    const tube = (id, height, diameter, pos, mat) => {const m = b.MeshBuilder.CreateCylinder(id, {height, diameter, tessellation: 10}, scene);m.parent = node;m.rotation.x = Math.PI / 2;m.position.set(...pos);m.material = mat;return m;};
    if (name.startsWith('communion-')) {
      const shell = material('communion-shell', '#e2e8ec'), silver = material('communion-silver', '#a9b6c1'), glow = material('communion-glow', '#7fe6ff', true), eye = material('communion-eye', '#24425c');
      shell.emissiveColor = new b.Color3(.12, .13, .14);silver.emissiveColor = new b.Color3(.06, .07, .08);
      const span = heavy ? 3.6 : 2.8;
      ellipsoid('communion-fuselage', [heavy ? 1.15 : .9, .55, heavy ? 5.2 : 4.6], [0, 0, 0], shell);
      ellipsoid('communion-prow', [.5, .34, 1.5], [0, .02, 2.05], silver);
      ellipsoid('communion-sensor', [.42, .16, .9], [0, .24, .95], eye);
      for (const side of [-1, 1]) {
        ellipsoid('communion-blade', [span, .08, 1.25], [side * (span * .45), -.05, -.45], silver, [0, side * .38, side * -.06]);
        const tip = b.MeshBuilder.CreateSphere('communion-tip-light', {diameter: .16, segments: 6}, scene);tip.parent = node;tip.position.set(side * span * .86, -.05, -.95);tip.material = glow;
      }
      box('communion-spine-light', [.06, .04, 3.1], [0, .29, -.2], glow, node);
      for (const z of heavy ? [-2.35, -1.75] : [-2.3]) {
        const halo = b.MeshBuilder.CreateTorus('communion-halo', {diameter: heavy ? 1.4 : 1.1, thickness: .11, tessellation: 24}, scene);halo.parent = node;halo.rotation.x = Math.PI / 2;halo.position.set(0, 0, z);halo.material = glow;
      }
      const burn = b.MeshBuilder.CreateDisc('communion-drive', {radius: heavy ? .5 : .4, tessellation: 20}, scene);burn.parent = node;burn.position.set(0, 0, heavy ? -2.6 : -2.35);burn.rotation.y = Math.PI;burn.material = glow;
      if (heavy) ellipsoid('communion-keel', [.12, .9, 2.2], [0, -.45, -.6], silver);
    } else {
      const steel = material('order-steel', '#2c2e31'), plate = material('order-plate', '#4b4944'), vent = material('order-vent', '#121314'), orange = material('order-stripe', '#a8602a'), pipe = material('order-pipe', '#55524c'), amber = material('order-burn', '#ffa640', true), glass = material('order-glass', '#3a2c16');
      steel.emissiveColor = new b.Color3(.03, .03, .03);plate.emissiveColor = new b.Color3(.04, .04, .035);steel.specularColor = plate.specularColor = new b.Color3(.07, .07, .07);glass.emissiveColor = new b.Color3(.16, .1, .03);
      const w = heavy ? 2.2 : 1.6, h = heavy ? 1.1 : .9, l = heavy ? 4.6 : 3.8;
      box('order-hull', [w, h, l], [0, 0, 0], steel, node);
      const nose = box('order-nose', [w * .7, h * .66, 1], [0, -.05, l / 2 + .35], plate, node);nose.rotation.x = .12;
      box('order-dorsal-plate', [w * .75, .12, l * .55], [0, h / 2 + .06, -.1], plate, node);
      box('order-stripe', [w + .04, .14, .32], [0, .05, l * .32], orange, node);
      box('order-canopy', [.62, .3, .72], [0, h / 2 + .2, l * .28], glass, node);
      for (const side of [-1, 1]) {
        box('order-side-armor', [.12, h * .8, l * .7], [side * (w / 2 + .06), 0, -.1], plate, node);
        // Worn, repairable plating: seams, a service band, intake vents and underside pipework.
        for (let k = 0; k < 4; k++) box('order-seam', [.14, h * .82, .06], [side * (w / 2 + .07), 0, -l * .3 + k * l * .2], steel, node);
        box('order-side-band', [.15, .2, l * .36], [side * (w / 2 + .08), h * .18, l * .08], orange, node);
        box('order-vent', [.15, .2, .8], [side * (w / 2 + .08), -h * .22, -l * .28], vent, node);
        tube('order-under-pipe', l * .75, .13, [side * w * .34, -h / 2 - .08, -.15], pipe);
        box('order-nose-lamp', [.08, .08, .1], [side * w * .3, .05, l / 2 + .86], amber, node);
        box('order-stub-wing', [1.3, .16, 1.1], [side * (w / 2 + .65), -.15, -.5], steel, node);
        tube('order-cannon', 1.5, .15, [side * (w / 2 + 1.1), -.15, .45], pipe);
        tube('order-pipe', l * .8, .11, [side * w * .3, h / 2 + .1, -.2], pipe);
        tube('order-engine', 1.25, .62, [side * w * .3, -.05, -l / 2 - .45], plate);
        const burn = b.MeshBuilder.CreateDisc('order-burner', {radius: .25, tessellation: 14}, scene);burn.parent = node;burn.position.set(side * w * .3, -.05, -l / 2 - 1.09);burn.rotation.y = Math.PI;burn.material = amber;
        box('order-lamp', [.1, .08, .12], [side * (w / 2 + 1.25), -.15, -.95], amber, node);
      }
      if (heavy) {box('order-turret', [.7, .4, .8], [0, h / 2 + .32, -.9], plate, node);tube('order-turret-gun', 1.3, .13, [0, h / 2 + .38, -.1], pipe);tube('order-engine', 1.25, .7, [0, .25, -l / 2 - .45], plate);}
    }
    node.metadata = {placeholder: true, faction: name.startsWith('communion-') ? 'communion' : 'natural-order'};
    return node;
  }
  // Tessaly police cutter (Admin's sealed-cargo patrols): navy and white hull, red and blue light bar.
  function policeShipModel(parent) {
    const b = B(), node = new b.TransformNode('police-cutter', scene);node.parent = parent;
    const white = material('police-white', '#d9dee4'), navy = material('police-navy', '#1d2b45'), dark = material('police-dark', '#10151d'), red = material('police-red', '#ff3b3b', true), blue = material('police-blue', '#3b7bff', true), burn = material('police-burn', '#7fb4ff', true);
    white.emissiveColor = new b.Color3(.1, .11, .12);navy.emissiveColor = new b.Color3(.03, .04, .07);
    box('police-hull', [1.3, .7, 4.2], [0, 0, 0], navy, node);
    const nose = box('police-nose', [.9, .5, 1.2], [0, -.05, 2.5], white, node);nose.rotation.x = .18;
    box('police-dorsal', [1.1, .12, 2.6], [0, .41, .3], white, node);
    box('police-canopy', [.6, .28, .8], [0, .55, 1.2], dark, node);
    box('police-lightbar-red', [.34, .14, .3], [-.22, .68, .2], red, node);box('police-lightbar-blue', [.34, .14, .3], [.22, .68, .2], blue, node);
    for (const side of [-1, 1]) {
      const wing = box('police-wing', [1.8, .1, 1.4], [side * 1.4, -.1, -.6], white, node);wing.rotation.y = side * .25;
      const stripe = box('police-wing-stripe', [1.6, .11, .2], [side * 1.45, -.09, -.25], blue, node);stripe.rotation.y = side * .25;
      const pod = b.MeshBuilder.CreateCylinder('police-engine', {height: 1.4, diameter: .55, tessellation: 12}, scene);pod.parent = node;pod.rotation.x = Math.PI / 2;pod.position.set(side * .75, -.05, -2);pod.material = dark;
      const glow = b.MeshBuilder.CreateDisc('police-burn', {radius: .24, tessellation: 16}, scene);glow.parent = node;glow.position.set(side * .75, -.05, -2.72);glow.rotation.y = Math.PI;glow.material = burn;
    }
    return node;
  }
  function cipherModel(allegiance,parent,opts){
    const b=B(),node=shipModel('starter',allegiance,parent,opts);
    node.name='cipher-hull';
    node.metadata={...node.metadata,identity:'cipher',landed:!!opts.landed};
    const rig=node.metadata.kestrel;
    if(!rig)return node;
    // The Cipher shares the Kestrel airframe and its existing gear and muzzle hardpoints.
    const airframe=node.getChildren().find(child=>child.name.endsWith('-asset'));
    airframe?.scaling.multiplyInPlace(new b.Vector3(1.035,1.025,1.045));
    const own=[];
    const copy=(mat,name)=>{
      if(!mat)return null;
      const result=mat.clone('cipher-'+name);
      own.push(result);
      return result;
    };
    const hull=rig.hooks.hull,canopy=rig.hooks.canopy;
    if(hull?.material){
      const finish=copy(hull.material,'ceramic-coat');
      finish.albedoColor=new b.Color3(.93,.97,1);
      finish.emissiveColor=new b.Color3(.19,.21,.23);
      finish.roughness=.55;
      hull.material=finish;
    }
    if(canopy?.material){
      const finish=copy(canopy.material,'laminated-canopy');
      finish.albedoColor=new b.Color3(.82,.94,1);
      finish.roughness=.23;
      if(finish.clearCoat)finish.clearCoat.roughness=.18;
      canopy.material=finish;
    }
    const collar=new b.PBRMaterial('cipher-exhaust-collar',scene);
    collar.albedoColor=new b.Color3(.27,.32,.33);
    collar.emissiveColor=new b.Color3(.045,.052,.056);
    collar.metallic=.72;
    collar.roughness=.48;
    own.push(collar);
    for(const key of ['engine_left','engine_right']){
      const hardpoint=rig.hooks[key];
      if(!hardpoint)continue;
      // Measure the hook in ship coordinates so this trim follows the original engine.
      hardpoint.computeWorldMatrix(true);
      const at=b.Vector3.TransformCoordinates(hardpoint.getAbsolutePosition(),b.Matrix.Invert(node.computeWorldMatrix(true)));
      for(const [offset,diameter,thickness] of [[.11,.42,.031],[.18,.45,.027]]){
        const band=b.MeshBuilder.CreateTorus('cipher-machined-collar',{diameter,thickness,tessellation:24},scene);
        band.parent=node;
        band.position.set(at.x,at.y,at.z+offset);
        band.rotation.x=Math.PI/2;
        band.material=collar;
        band.isPickable=false;
      }
    }
    if(hull?.getIndices){
      const world=node.computeWorldMatrix(true);
      hull.computeWorldMatrix(true);
      const above=b.Vector3.TransformCoordinates(new b.Vector3(0,1.35,-.85),world);
      const down=b.Vector3.TransformNormal(new b.Vector3(0,-1,0),world).normalize();
      const surface=new b.Ray(above,down,2).intersectsMesh(hull);
      if(surface.hit){
        const tex=new b.DynamicTexture('cipher-registration',{width:256,height:96},scene,true);
        const g=tex.getContext();
        g.clearRect(0,0,256,96);
        g.fillStyle='#252c2f';g.fillRect(14,9,228,78);
        g.fillStyle='#a9bbb9';g.fillRect(14,9,4,78);
        g.font='bold 36px monospace';g.fillText('CIPHER 02',27,49);
        g.font='14px monospace';g.fillText('FLIGHT HARDWARE',27,72);
        tex.hasAlpha=true;tex.update();
        const stamp=new b.StandardMaterial('cipher-registration',scene);
        stamp.diffuseTexture=tex;stamp.useAlphaFromDiffuseTexture=true;
        stamp.emissiveColor=new b.Color3(.15,.18,.19);stamp.specularColor=b.Color3.Black();
        const decal=b.MeshBuilder.CreateDecal('cipher-registry-plate',hull,{
          position:surface.pickedPoint,normal:surface.getNormal(true),size:new b.Vector3(.48,.18,.13)
        });
        decal.setParent(node);decal.material=stamp;decal.isPickable=false;
        stamp.zOffset=-2;own.push(stamp);
        node.onDisposeObservable.addOnce(()=>tex.dispose());
      }
    }
    node.onDisposeObservable.addOnce(()=>{for(const mat of own)mat.dispose(false,false);});
    return node;
  }

  function shipModel(name, allegiance, parent, opts = {}) {
    if(name==='ship2')return cipherModel(allegiance,parent,opts);
    const model = VoidAssets.instance('ship:' + name, parent);
    // The Kestrel ('starter'): the Meshy model (kestrel-model.js) with its gear, engine glow and gun hooks; the code ship below stays the stand-in.
    if (model) return name==='starter'&&root.VoidKestrel?VoidKestrel.dress(model,{scene,landed:!!opts.landed,allegiance}):model;
    if (/^(communion|order)-/.test(name)) return factionShipModel(name, parent);
    if (name === 'police-cutter') return policeShipModel(parent);
    const b = B(),
      node = new b.TransformNode(name, scene),
      metal = material('hull', name==='starter'?'#a8a299':'#465964'),
      dark = material('hull-dark', '#202e36'),
      light = material('engine', allegiance === 'hostile' ? '#ed765b' : '#60d7d0', true);
    node.parent = parent;
    if(name==='starter'){
      const positions=[],indices=[],normals=[],uvs=[],rings=[[-2,.52,.22],[-1.3,.78,.34],[.65,.64,.32],[2.15,.16,.12]];
      for(const [z,w,h]of rings)for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;positions.push(Math.cos(a)*w,Math.sin(a)*h,z);uvs.push(i/8,(z+2)/4.15);}
      for(let r=0;r<3;r++)for(let i=0;i<8;i++){const a=r*8+i,c=r*8+(i+1)%8;indices.push(a,c,c+8,a,c+8,a+8);}for(let i=1;i<7;i++){indices.push(0,i+1,i,24,24+i,24+i+1);}
      for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];b.VertexData.ComputeNormals(positions,indices,normals);const hull=new b.Mesh('kestrel-hull',scene),data=new b.VertexData();Object.assign(data,{positions,indices,normals,uvs});data.applyToMesh(hull);hull.parent=node;hull.material=metal;hull.convertToFlatShadedMesh();
      // Sleek flanks (the owner, 2026-10-23): no service stripes, vents, side panels or cheek plates; the cargo is carried inside.
      const armor=material('kestrel-armor','#a5a297'),panel=material('kestrel-panel','#727a76'),wingMat=material('kestrel-wing','#a8a39b'),rust=material('kestrel-rust','#9d6550');
      if(!armor.diffuseTexture){armor.diffuseTexture=new b.Texture(new URL('art/vesper-weathered-panels.webp',base).href,scene,true,false);armor.diffuseTexture.uScale=2;armor.diffuseTexture.vScale=2;armor.diffuseColor=b.Color3.White();}
      // The landing-pad view sees the working ship from below; retain readable hull panels in shade.
      armor.emissiveColor=new b.Color3(.16,.15,.13);wingMat.emissiveColor=new b.Color3(.20,.19,.16);metal.emissiveColor=new b.Color3(.23,.22,.19);
      function plate(name,footprint,y,thickness,mat){const ps=[],ids=[],normals=[],uv=[];for(const h of [y-thickness/2,y+thickness/2])for(const [x,z] of footprint){ps.push(x,h,z);uv.push(x,z);}const n=footprint.length;for(let i=1;i<n-1;i++){ids.push(n,n+i,n+i+1,0,i+1,i);}for(let i=0;i<n;i++){const j=(i+1)%n;ids.push(i,j,n+j,i,n+j,n+i);}b.VertexData.ComputeNormals(ps,ids,normals);const mesh=new b.Mesh(name,scene),data=new b.VertexData();Object.assign(data,{positions:ps,indices:ids,normals,uvs:uv});data.applyToMesh(mesh);mesh.parent=node;mesh.material=mat;return mesh;}
      plate('kestrel-dorsal-armor',[[-.54,-1.53],[.54,-1.53],[.62,.45],[.42,1.24],[-.42,1.24],[-.62,.45]],.36,.075,armor);
      plate('kestrel-ventral-armor',[[-.52,-1.56],[.52,-1.56],[.60,.20],[.29,1.54],[-.29,1.54],[-.60,.20]],-.44,.055,wingMat);
      plate('kestrel-nose-armor',[[-.42,1.20],[.42,1.20],[.26,2.12],[-.26,2.12]],.14,.06,panel);
      for(const side of [-1,1]){
        const wing=plate('kestrel-swept-wing',[[side*.52,.20],[side*2.45,-.65],[side*2.75,-1.28],[side*1.15,-1.62]],-.13,.15,wingMat);wing.material.backFaceCulling=false;

        const border=box('kestrel-wing-edge',[1.45,.075,.10],[side*1.7,-.04,-1.20],dark,node);border.rotation.y=side*.35;

        box('kestrel-weapon-pylon',[.25,.18,1.18],[side*2.35,-.28,-.98],dark,node);
        const cannon=b.MeshBuilder.CreateCylinder('kestrel-laser-barrel',{height:1.25,diameter:.105,tessellation:10},scene);cannon.parent=node;cannon.rotation.x=Math.PI/2;cannon.position.set(side*2.35,-.30,-.04);cannon.material=panel;
        box('kestrel-empty-missile-rail',[.16,.08,.72],[side*1.45,-.31,-.88],dark,node);
        const intake=b.MeshBuilder.CreateCylinder('kestrel-engine-cowl',{height:1.20,diameter:.72,tessellation:12},scene);intake.parent=node;intake.rotation.x=Math.PI/2;intake.position.set(side*1.06,-.03,-1.50);intake.material=panel;
        const ring=b.MeshBuilder.CreateTorus('kestrel-exhaust-ring',{diameter:.60,thickness:.07,tessellation:16},scene);ring.parent=node;ring.position.set(side*1.06,-.03,-2.22);ring.material=armor;


      }
      box('kestrel-canopy-rear-frame',[.91,.06,.06],[0,.60,.14],armor,node);
      box('kestrel-canopy-front-frame',[.69,.06,.06],[0,.56,1.28],armor,node);
      // Reference-art details: red service stripe, swept tail fin, chin guns, orange
      // engine glow and amber running lights.
      const red=material('kestrel-red','#8e2c26');
      box('kestrel-dorsal-stripe',[.16,.012,2.3],[.22,.405,-.35],red,node);
      {const fin=new b.Mesh('kestrel-tail-fin',scene),ps=[],ids=[],ns=[],pts=[[-1.05,.40],[-1.95,.40],[-2.25,1.45],[-1.80,1.45]];for(const x of [-.04,.04])for(const [z,y] of pts)ps.push(x,y,z);ids.push(0,1,2,0,2,3,4,6,5,4,7,6);for(let i=0;i<4;i++){const j=(i+1)%4;ids.push(i,j,4+j,i,4+j,4+i);}b.VertexData.ComputeNormals(ps,ids,ns);const d=new b.VertexData();Object.assign(d,{positions:ps,indices:ids,normals:ns});d.applyToMesh(fin);fin.parent=node;fin.material=armor;armor.backFaceCulling=false;
       box('kestrel-fin-stripe',[.09,.16,.62],[0,1.18,-1.95],red,node).rotation.x=-.3;}
      for(const side of [-1,1]){const gun=b.MeshBuilder.CreateCylinder('kestrel-chin-gun',{height:.7,diameter:.06,tessellation:8},scene);gun.parent=node;gun.rotation.x=Math.PI/2;gun.position.set(side*.12,-.40,1.95);gun.material=dark;}
      const amberLamp=material('kestrel-lamp','#ffb14a',true);for(const side of [-1,1]){box('kestrel-nose-lamp',[.14,.05,.03],[side*.2,-.1,2.1],amberLamp,node);box('kestrel-wingtip-lamp',[.06,.06,.12],[side*2.7,-.12,-1.25],amberLamp,node);}
    }else box('hull', [1.4, .65, 4], [0, 0, 0], metal, node);
    const canopyMaterial=name==='starter'?material('kestrel-glass', '#344c55'):material('glass', '#182b3c');
    if(name==='starter')canopyMaterial.emissiveColor=new b.Color3(.035,.065,.075);
    box('canopy', [.85, name==='starter'?.23:.32, 1.3], [0, name==='starter'?.48:.44, .65], canopyMaterial, node);
    for (const side of [-1, 1]) {
      if(name!=='starter'){const wing = box('swept-wing', [2.3, .18, 1.6], [side * 1.3, -.1, -.6], metal, node);wing.rotation.y = side * -.32;box('engine-pod', [.55, .55, 1.8], [side * 1.05, 0, -1.35], dark, node);}
      if(name==='starter'){const glow=b.MeshBuilder.CreateDisc('kestrel-engine-glow',{radius:.27,tessellation:20},scene);glow.parent=node;glow.position.set(side*1.06,-.03,-2.24);glow.rotation.y=Math.PI;glow.material=material('kestrel-burn',allegiance==='hostile'?'#ed765b':'#ff9a3c',true);}
      else box('exhaust', [.38, .34, .15], [side * 1.05, 0, -2.3], light, node);
    }
    if(name==='ship3')node.scaling.z=1.3;
    node.metadata = {
      placeholder: true,
      reference: 'art/ships.png',
      landed: !!opts.landed && name==='starter'
    };
    return node;
  }
  // A landed Kestrel gets boarding stairs up to the cockpit's right side, a lit ring at their foot and a KESTREL / BOARD
  // sign, as on Vesper. The ring is the boarding spot: the room's BOARD YOUR SHIP point moves onto it.
  function landBoarding(def){
    const b=B();if(!roomRoot)return;
    for(const ship of roomRoot.getDescendants(false)){
      if(!ship.metadata?.landed||ship.metadata.boarding)continue;ship.computeWorldMatrix(true);
      // Ship space: the hull's side is at x .72 and the deck at y -1 (the ship stands 1 unit up); the cockpit runs z 0 to 1.3,
      // clear of the wing and guns (they end at z .6). Steps climb from the deck to the hull's side by the cockpit, on the
      // left (sd -1): the right side is where the hangar's maintenance terminal stands, and the two must not share a spot.
      const apron=def.id==='neochinatown'&&ship.position.x===22&&ship.position.z===-96;
      const k=ship.scaling.y||1,ground=((apron ? .12 : 0)-ship.position.y)/k,top=-.12,sd=-1,x0=sd*(ship.metadata.kestrel?.62:.8),x1=sd*1.9,z0=1.05,steps=6,steel=material('kestrel-steps','#7c858a'),lamp=material('kestrel-boarding-lamp','#ffcf80',true);
      ship.metadata.kestrel?.fitGround(ground);   // the Meshy Kestrel's legs stand on this floor (kestrel-model.js)
      for(let i=0;i<steps;i++){const f=(i+1)/steps,h=ground+(top-ground)*f;const s=box('kestrel-boarding-step',[Math.abs(x1-x0)/steps+.04,.035,.5],[x1-(x1-x0)*(i+.5)/steps,h-.018,z0],steel,ship);s.isPickable=false;}
      for(const dz of [-.26,.26]){const len=Math.hypot(x1-x0,top-ground),r=b.MeshBuilder.CreateCylinder('kestrel-boarding-handrail',{diameter:.03,height:len},scene);r.parent=ship;r.position.set((x0+x1)/2,(ground+top)/2+.3,z0+dz);r.rotation.z=Math.atan2(x1-x0,top-ground);r.material=steel;r.isPickable=false;
        const post=b.MeshBuilder.CreateCylinder('kestrel-boarding-handrail',{diameter:.03,height:.3},scene);post.parent=ship;post.position.set(x1,ground+.15+.035,z0+dz);post.material=steel;post.isPickable=false;}
      const foot=new b.Vector3(x1+sd*.55,ground,z0),ring=b.MeshBuilder.CreateTorus('kestrel-boarding-locus',{diameter:1.5/k,thickness:.03/k,tessellation:28},scene);ring.parent=ship;ring.position.set(foot.x,ground+.03/k,foot.z);ring.material=lamp;ring.isPickable=false;
      const t=new b.DynamicTexture('kestrel-board-sign',{width:256,height:48},scene,true),g=t.getContext();g.fillStyle='#0b1218';g.fillRect(0,0,256,48);g.fillStyle='#d4bd87';g.font='bold 26px monospace';g.textAlign='center';g.fillText((ship.metadata.identity==='cipher'?'CIPHER':'KESTREL')+' / BOARD',128,33);t.update();
      const signZ=z0+(apron ? 1.07 : .75),signHeight=(apron ? 1.36 : 1.76)/k;
      if(apron)t.level=1.8;
      const sm=new b.StandardMaterial('kestrel-board-sign',scene);sm.diffuseTexture=t;sm.emissiveTexture=t;sm.disableLighting=true;const sign=b.MeshBuilder.CreatePlane('kestrel-board-sign',{width:1.1/k*1.4,height:.21/k*1.4},scene);sign.parent=ship;sign.position.set(x1+sd*.3,ground+signHeight,signZ);sign.rotation.y=-sd*Math.PI/2;sign.material=sm;sign.onDisposeObservable.add(()=>{sm.dispose();t.dispose();});sign.isPickable=false;const back=sign.clone('kestrel-board-sign-back');back.rotation.y+=Math.PI; // readable from both sides, never mirrored
      const post=b.MeshBuilder.CreateCylinder('kestrel-board-sign-post',{diameter:.03,height:signHeight},scene);post.parent=ship;post.position.set(x1+sd*.3,ground+signHeight/2,signZ);post.material=steel;post.isPickable=false;
      if(apron&&ship.metadata.kestrel)root.VoidKestrel?.padLighting?.(ship,scene);
      ship.metadata.boarding=true;
      const w=b.Vector3.TransformCoordinates(foot,ship.getWorldMatrix()),board=def?.interactions?.find(i=>i.id==='board'||i.action==='board');
      if(board){board.position=[w.x,1.7,w.z];board.range=2.2;}
    }
  }


  // Worn steel pressure door: panel seams, centre split, hazard bands and status lamps.
  function doorMaterial(){
    if(materials['pressure-door'])return materials['pressure-door'];
    const b=B(),t=new b.DynamicTexture('pressure-door',{width:512,height:256},scene,true),g=t.getContext();
    g.fillStyle='#2a3035';g.fillRect(0,0,512,256);
    for(let i=0;i<900;i++){g.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'120,130,135')+','+(Math.random()*.08)+')';g.fillRect(Math.random()*512,Math.random()*256,2+Math.random()*10,1+Math.random()*3);}
    g.strokeStyle='#14181b';g.lineWidth=3;for(const x of [40,128,212,300,384,472])g.strokeRect(x-36,24,72,208);
    g.fillStyle='#0c0f11';g.fillRect(253,0,6,256);
    for(let x=0;x<512;x+=28){g.fillStyle='#b8862e';g.beginPath();g.moveTo(x,226);g.lineTo(x+14,226);g.lineTo(x+28,256);g.lineTo(x+14,256);g.fill();}
    g.fillStyle='#14181b';g.fillRect(0,222,512,4);
    g.fillStyle='#4a545a';for(let y=40;y<210;y+=34)for(const x of [232,280])g.fillRect(x-6,y,12,6);
    g.fillStyle='#d9a441';g.fillRect(200,10,112,14);g.fillStyle='#14181b';g.font='bold 12px monospace';g.textAlign='center';g.fillText('PRESSURE DOOR',256,21);
    g.fillStyle='#ef5b4c';g.fillRect(222,30,10,6);g.fillStyle='#5fd0a0';g.fillRect(280,30,10,6);
    t.update();
    const m=new b.StandardMaterial('pressure-door',scene);m.diffuseTexture=t;m.specularColor=new b.Color3(.12,.13,.14);m.emissiveColor=new b.Color3(.02,.02,.02);
    materials['pressure-door']=m;return m;
  }
  // Faction outposts share the walkable plan but not the look: the Communion's Vigil is smooth,
  // pale and lit in cyan; the Natural Order's Holdfast is riveted steel, pipework and amber lamps.
  function factionDressing(id,node){
    const b=B();
    if(id==='vigil'){
      const glow=material('vigil-glow','#7fe6ff',true),dim=material('vigil-votive','#2c5b6c',true),pale=material('vigil-shell','#dfe6ea'),silver=material('vigil-silver','#9fb0bc');
      for(const side of [-1,1]){
        box('vigil-light-strip',[.08,.08,28],[side*17.6,7.6,-11],glow,node);box('vigil-corridor-light',[.06,.06,13],[side*3.65,4.6,11],glow,node);box('vigil-hall-light',[.08,.08,15],[side*17.6,5.6,26],glow,node);
        for(let i=0;i<4;i++)box('vigil-rib',[.35,8.4,.5],[side*17.5,4.4,-23+i*8],silver,node);
      }
      // A wall of small lit panels in the hall, kept like votive lights.
      for(let r=0;r<4;r++)for(let c=0;c<12;c++)box('vigil-panel',[.5,.32,.06],[-8.25+c*1.5,1+r*.6,33.6],(r*12+c)%5===0?glow:dim,node);
      const halo=b.MeshBuilder.CreateTorus('vigil-halo',{diameter:120,thickness:2.2,tessellation:96},scene);halo.parent=node;halo.position.set(0,6,4);halo.material=pale;
      const ring=b.MeshBuilder.CreateTorus('vigil-halo-light',{diameter:120,thickness:.5,tessellation:96},scene);ring.parent=node;ring.position.set(0,7.3,4);ring.material=glow;
      const spire=b.MeshBuilder.CreateCylinder('vigil-spire',{height:60,diameterTop:.4,diameterBottom:7,tessellation:24},scene);spire.parent=node;spire.position.set(0,40,26);spire.material=pale;
      return;
    }
    const amber=material('holdfast-lamp','#ffb04a',true),steel=material('holdfast-steel','#3d3a36'),rust=material('holdfast-rust','#6b4a2e'),pipe=material('holdfast-pipe','#57524a');
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){box('holdfast-beam',[.6,8.6,.6],[side*17.4,4.3,-24+i*6.5],steel,node);box('holdfast-lamp',[.5,.3,.5],[side*16.9,7.8,-24+i*6.5],amber,node);}
      for(let k=0;k<3;k++){const p=b.MeshBuilder.CreateCylinder('holdfast-pipe',{height:30,diameter:.35+k*.1,tessellation:10},scene);p.parent=node;p.rotation.x=Math.PI/2;p.position.set(side*(17.1-k*.5),6.6+k*.55,-11);p.material=pipe;}
      box('holdfast-plate',[.2,3,28],[side*17.6,1.5,-11],rust,node);
    }
    for(let i=0;i<6;i++)box('holdfast-crate',[1.6,1.2+(i%3)*.4,1.6],[12.4+(i%3)*1.9,.6+(i%3)*.2,-20+Math.floor(i/3)*2.1],i%2?rust:steel,node);
    box('holdfast-gantry',[36,.8,.8],[0,8.4,-18],steel,node);box('holdfast-hook',[.25,3,.25],[4,6.6,-18],pipe,node);
    for(let i=0;i<5;i++)box('holdfast-hall-lamp',[1.6,.1,.45],[-12+i*6,5.85,26],amber,node);
  }
  function stationModel(id, parent, exterior=false,layoutDef=null) {
    if(VoidStationLayouts.meridianClass.includes(id)&&exterior){const imported=id==='meridian'&&VoidAssets.instance('station:meridian',parent);if(imported){imported.metadata={identity:'meridian',source:'shared-glb'};return imported;}const kitOn=!!root.VoidStationKit?.ready(),built=VoidMeridian.build(scene,parent,{name:VoidStationLayouts.labels[id],kit:kitOn});if(!(kitOn&&VoidStationKit.dressExterior({scene,parent:built,id,quality})))globalThis.VoidMeridianKitbash?.dress(scene,built,'kit:');root.VoidAnchorage?.dress({scene,parent:built,id,quality,instance:(m,p)=>VoidAssets.instance(m,p)});return built;}
    const b=B(),node=new b.TransformNode('station-'+id,scene);node.parent=parent;
    const def=layoutDef||VoidStationLayouts.layout(id),hull=material('station',def.color),metal=material('truss','#343e47'),trim=material('navigation','#a9d7c5',true);
    for(const p of def.shell){const colors={frame:'#252c31',panel:'#61676a',seat:'#735a42',ceramic:'#b0b9b5',counter:'#655846',door:'#59656c',amber:'#d7a465',teal:'#82beb0'};const mesh=box(p.id,p.size,p.position,p.kind==='glass'?windowGlass():p.kind==='floor'?material('floor','#29333c'):colors[p.kind]?material(p.kind,colors[p.kind],['amber','teal'].includes(p.kind)):hull,node);if(p.kind==='door'){mesh.metadata={stationDoor:p};mesh.material=doorMaterial();}}
    if(def.rooms){ // every station shares Meridian's design; only the hull lettering differs
      const kitOn=!!root.VoidStationKit?.ready(),exterior=VoidMeridian.build(scene,node,{occupied:true,name:VoidStationLayouts.labels[id],kit:kitOn});if(!(kitOn&&VoidStationKit.dressExterior({scene,parent:exterior,id,occupied:true,quality})))globalThis.VoidMeridianKitbash?.dress(scene,exterior,'kit:',{occupied:true});node.metadata={layout:id,exterior};return node;
    }
    // Open physical aperture at z=-26; split pressure doors slide into the jambs.
    const doors=[-1,1].map(side=>box('hangar-door',[9.8,7,.35],[side*15,3.5,-26],metal,node));
    const arrays=[];
    for(const side of [-1,1]){
      box('structural-truss',[45,.7,.7],[side*38,5,9],metal,node);
      for(let i=0;i<3;i++){
        const pivot=new b.TransformNode('solar-gimbal',scene);pivot.parent=node;pivot.position.set(side*(25+i*14),5,9);arrays.push(pivot);
        box('solar-frame',[11,.22,29],[0,0,0],metal,pivot);
        box('solar-array',[10.6,.12,28.6],[0,.17,0],material('solar','#213958'),pivot);
        for(let j=-6;j<=6;j++)box('solar-cell-seam',[10.6,.03,.045],[0,.25,j*2],trim,pivot);
        box('external-tank',[3,3,7],[side*(23+i*5),1,27],hull,node);
      }
      box('radiator',[10,.2,12],[side*26,2,-13],material('radiator','#b1b7b7'),node);
      for(let z=-34;z<-24;z+=3)box('approach-light',[.35,.25,.8],[side*9,.4,z],trim,node);
      box('antenna',[.15,8,.15],[side*15,10,29],metal,node);
    }
    if(id==='vigil'||id==='holdfast')factionDressing(id,node);
    node.metadata={layout:id,doors,arrays,placeholder:true};return node;
  }

  let actors=[],stationActivity=null,lastActivityTime=null,crowdLocation=null,waitingCrowd=[],lastRoomTime=null;
  // Turns toward a heading along the short way round.
  const turnToward=(from,to,k)=>{let d=((to-from+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return from+d*Math.min(1,k);};
  // The clip for a crew member's routine state; one-shot moves (sitting down, standing up, reaching) play once on entering the state.
  function crewClip(actor,a,time){const c=actor.crowd,s=a.state,was=actor.was;actor.was=s;
    if(s==='walk'){c.walk(time+a.id);return;}
    if(s!==was){const o=VoidCrowd.onceClip[s];if(o){c.playOnce(o[0],o[1]);return;}}
    if(!c.busy){const base=VoidCrowd.activityClip[s]||'idle';if(!vary(actor,c,base))c.play(base);}}
  // Every 12-30 s an ambient figure may play a one-off from its look's variety (crowd.js), then return to its loop.
  function vary(actor,c,base,dt=1/60){actor.varyIn=(actor.varyIn??6+Math.random()*14)-dt;if(actor.varyIn>0)return false;actor.varyIn=12+Math.random()*18;
   const options=VoidCrowd.varietyFor?.(c.look,base)||[];if(!options.length||Math.random()<.35)return false;return c.playOnce(options[Math.floor(Math.random()*options.length)],base)>0;}
  // Station contacts face their service aisle. The imported asset can have its own yaw (Rook faces -Z).
  function stationContact(node,id){
    if(!VoidStationLayouts.appearances[id]||id==='elias')return;
    const offset=node.metadata?.placeholder?0:(root.VoidModelRegistry?.characters?.[id]?.yaw||0);
    const rest=({rook:Math.PI,elara:Math.PI,marcus:Math.PI,iona:Math.PI,sol:Math.PI/2,nyx:Math.PI/2})[id]||0;
    node.metadata={...node.metadata,character:id,contact:{offset,rest}};
    node.rotation.y=rest-offset;
  }
  function characterModel(id,parent,position,ambient=false,onMissing=null){
    const model=VoidAssets.instance('character:'+id,parent);if(model){if(!ambient){stationContact(model,id);root.VoidLipSync?.bind(model,id);}model.position.set(position[0],0,position[2]);actors.push({node:model,base:position.slice(),ambient});return model;}const look=ambient&&id.startsWith('crew-')&&root.VoidCrowd?VoidCrowd.pick(crowdLocation,id):null,figure=look&&VoidAssets.instance('crowd:'+look,parent);if(figure){figure.position.set(position[0],0,position[2]);figure.metadata={...figure.metadata,crowd:look,character:id,ambient};actors.push({node:figure,base:position.slice(),ambient,crowd:VoidCrowd.animate(figure,look,VoidCrowd.clipFor(id))});return figure;}
    const b=B(),a=VoidStationLayouts.appearances[id]||{coat:['#48565b','#665541','#566249','#4d5264'][Number(id.slice(-1))%4]||'#59676e',hair:'#30363c',skin:['#ae8a70','#75533f','#c7a184'][Number(id.slice(-1))%3]||'#ae8a70'},node=new b.TransformNode('npc-'+id,scene);
    node.parent=parent;node.position.set(...position);node.position.y=0;
    const coat=material('coat',a.coat),skin=material('skin',a.skin),dark=material('clothing','#252b33');
    box('torso',[.55,.68,.3],[0,1.15,0],coat,node);box('coat-tail',[.6,.35,.32],[0,.77,0],coat,node);
    for(const side of [-1,1]){box('leg',[.19,.65,.23],[side*.15,.36,0],dark,node);box('boot',[.22,.16,.36],[side*.15,.08,.05],dark,node);const arm=box('arm',[.16,.59,.19],[side*.37,1.14,0],coat,node);arm.rotation.z=side*.1;box('hand',[.14,.16,.16],[side*.4,.8,0],skin,node);}
    const head=b.MeshBuilder.CreateSphere('head',{diameter:.36,segments:12},scene);head.parent=node;head.position.y=1.7;head.scaling.y=1.2;head.material=skin;
    if(!ambient&&VoidStationLayouts.appearances[id]&&root.VoidLipSync){
      const lip=material('station-lips',a.skin);lip.diffuseColor=skin.diffuseColor.multiply(new b.Color3(.95,.64,.67));lip.backFaceCulling=false;
      root.VoidLipSync.stationMouth(head,lip);root.VoidLipSync.bind(node,id);
    }
    box('hair',[.36,.12,.34],[0,1.88,-.02],material('hair',a.hair),node);
    if(a.style==='beard')box('beard',[.28,.14,.08],[0,1.57,.15],material('hair',a.hair),node);
    if(a.style==='braids')for(let i=-2;i<=2;i++)box('braid',[.055,.4,.06],[i*.08,1.61,-.17],material('hair',a.hair),node);
    if(a.eye)box('cybernetic-eye',[.085,.06,.04],[.09,1.73,.177],material('implant',a.eye,true),node);
    if(a.style==='glasses')box('spectacles',[.31,.085,.045],[0,1.73,.18],dark,node);
    if(a.archive){node.getChildMeshes().forEach(m=>m.visibility=.6);box('archive-projector',[.8,.12,.6],[0,.05,0],material('archive','#70bdd6',true),node);}
    if(ambient){
      const pieces=node.getChildMeshes();for(const old of pieces){if(['torso','arm','leg','hair'].includes(old.name)){const size=old.getBoundingInfo().boundingBox.extendSize.scale(2),shape=old.name==='hair'?b.MeshBuilder.CreateSphere('crew-hair',{diameter:1,segments:12},scene):b.MeshBuilder.CreateCapsule(old.name,{height:size.y,radius:Math.min(size.x,size.z)/2,tessellation:10},scene);shape.parent=node;shape.position.copyFrom(old.position);shape.rotation.copyFrom(old.rotation);shape.material=old.material;if(old.name==='torso')shape.scaling.x=1.65;if(old.name==='hair')shape.scaling.set(size.x,.2,size.z);old.dispose();}}
      for(const x of [-.07,.07]){const eye=b.MeshBuilder.CreateSphere('crew-eye',{diameter:.035,segments:6},scene);eye.parent=node;eye.position.set(x,1.73,.162);eye.material=dark;}box('crew-nose',[.055,.08,.07],[0,1.67,.18],skin,node);box('crew-belt',[.46,.08,.33],[0,.86,0],dark,node);box('crew-badge',[.08,.13,.02],[-.15,1.3,.16],material('badge','#d1b879'),node);
    }
    node.metadata={placeholder:true,reference:'art/characters.png',character:id,ambient};
    if(!ambient&&VoidStationLayouts.appearances[id]&&!a.archive){
      // Rotate the face as a unit, including glasses, hair, the implant and the jaw. Avoid inheriting the skull's nonuniform scale.
      const pivot=new b.TransformNode('station:Head',scene);pivot.parent=node;pivot.position.y=1.7;
      const chest=new b.TransformNode('station:Spine',scene);chest.parent=node;chest.position.y=.93;chest.rotationQuaternion=b.Quaternion.Identity();
      for(const part of node.getChildren()){
        const parent=part===head||/^(hair|braid|beard|cybernetic-eye|spectacles)$/.test(part.name)?pivot:
          part===pivot||/^(torso|arm|hand)$/.test(part.name)?chest:null;
        if(parent){part.parent=parent;part.position.y-=parent.position.y;}
      }
      node.metadata.headPivot=pivot.name;stationContact(node,id);
    }
    actors.push({node,base:position.slice(),ambient});
    // A crowd look still downloading: the person waits hidden (no primitive stand-in) and appears when it arrives.
    if(look){waitingCrowd.push({node,look,id,parent,onMissing});node.setEnabled(false);onMissing?.(look);}return node;
  }
  // A crowd figure that was still downloading when the scene was built replaces its stand-in when it
  // arrives (asset-pipeline.js background models): same spot, facing, activity and cup.
  // If a look fails to download, its people take another look of the same place that has loaded (and the clip).
  root.VoidAssets?.onLoaded?.((id,ok=true)=>{
   if(id.startsWith('character:')){
    if(!ok)return;
    const who=id.slice('character:'.length);
    for(const actor of actors){
     const old=actor.node;
     if(!old.metadata?.placeholder||old.metadata.character!==who||old.isDisposed())continue;
     const model=VoidAssets.instance(id,old.parent);if(!model)continue;
     model.position.copyFrom(old.position);stationContact(model,who);
     model.rotation.y=old.rotation.y+(old.metadata?.contact?.offset||0)-(model.metadata?.contact?.offset||0);
     actor.node=model;old.dispose();root.VoidLipSync?.bind(model,who);
    }
    return;
   }
   if(!id.startsWith('crowd:'))return;const failedLook=id.slice(6);
   if(!ok){for(const p of waitingCrowd)if(p.look===failedLook){const cast=VoidCrowd.castFor(crowdLocation,p.id)||[],clip=VoidCrowd.clipFor(p.id),alt=cast.find(l=>l!==failedLook&&VoidAssets.container('crowd:'+l)&&VoidCrowd.clips[l]?.includes(clip))||cast.find(l=>l!==failedLook&&!VoidAssets.failed.has('crowd:'+l));if(alt){p.look=alt;if(!VoidAssets.container('crowd:'+alt))p.onMissing?.(alt);console.info('[VOID//RUNNER crowd] '+p.id+': '+failedLook+' failed, using '+alt);}}
    const ready=[...new Set(waitingCrowd.map(p=>p.look))].filter(l=>VoidAssets.container('crowd:'+l));for(const l of ready)swapIn('crowd:'+l);return;}
   swapIn(id);});
  function swapIn(id){const look=id.slice(6);waitingCrowd=waitingCrowd.filter(p=>{if(p.look!==look)return true;if(p.node.isDisposed()||p.parent?.isDisposed?.())return false;const figure=VoidAssets.instance(id,p.parent);if(!figure)return true;figure.position.copyFrom(p.node.position);figure.rotation.copyFrom(p.node.rotation);figure.metadata={...figure.metadata,crowd:look,character:p.id,ambient:true};const actor=actors.find(a=>a.node===p.node),crowd=VoidCrowd.animate(figure,look,VoidCrowd.clipFor(p.id));if(actor){actor.node=figure;actor.crowd=crowd;if(actor.cup)actor.cup.parent=figure;}p.node.dispose();return false;});}
  // Places a layout's approved props. Each group replaces its procedural fittings only when every
  // model in the group loaded, so a missing file never leaves a hole. Collision is not touched.
  function placeProps(def,parent){
    const groups={};
    for(const p of def.props||[]){const g=groups[p.group]??={ok:true,replaces:new Set(),nodes:[]};for(const id of p.replaces||[])g.replaces.add(id);
      const node=VoidAssets.instance('prop:'+p.model,parent);if(!node){g.ok=false;continue;}node.position.set(...p.position);node.rotation.y=p.yaw||0;g.nodes.push(node);}
    for(const g of Object.values(groups)){
      if(!g.ok){for(const n of g.nodes)n.dispose();continue;}
      for(const m of parent.getChildMeshes(true))if(g.replaces.has(m.name))m.setEnabled(false);
    }
    // Which groups are modelled, so later passes (meridian-art.js) don't add their own versions.
    parent.metadata={...parent.metadata,propGroups:Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,g.ok]))};
  }
  async function prepareStation(def,task){
    root.VoidKestrel?.register(VoidAssets,quality);
    release(); // A new visit owns exactly one room and its actors, signs and lights.
    const propModels=Object.fromEntries((def.props||[]).filter(p=>VoidAssets.models.props?.[p.model]).map(p=>['prop:'+p.model,VoidAssets.models.props[p.model]]));
    const kitReady=!!(def.rooms&&await root.VoidStationKit?.fetchAll(task)),kitProps=kitReady&&quality!=='low'&&await root.VoidStationKit.fetchProps('interior',task); // the modelled station kit (station-kit.js); the older dressing below is the fallback
    crowdLocation=def.id;root.VoidCrowd?.begin();await prepareSpace(def.id,['raider','courier','shuttle','security',def.ship],task,{...(root.VoidCrowd?.models(def.id,quality)||{}),...propModels,...(def.rooms&&!kitReady&&globalThis.VoidMeridianInteriorKit?VoidMeridianInteriorKit.definitions('ikit:'):{}),...(root.VoidVantor?.relayModels(def,quality)||{}),...Object.fromEntries(def.interactions.filter(i=>i.character&&VoidAssets.models.characters[i.character]).map(i=>['character:'+i.character,VoidAssets.models.characters[i.character]]))});task.check();station.setEnabled(false);rocks.forEach((mesh,i)=>{mesh.position.set((i%2?-1:1)*(75+i*6),30+Math.sin(i)*24,90+i*17);mesh.scaling.setAll(2+i%5);});
    roomRoot=stationModel(def.id,null,false,def);room=def;actors=[];waitingCrowd=[];stationActivity=def.activityPoints?VoidStationActivities.create(def):null;lastActivityTime=null;
    const ship=shipModel(def.ship,'friendly',roomRoot,{landed:true});ship.position.set(-7,2,-9);ship.scaling.setAll(2);landBoarding(def);
    for(const item of def.interactions)if(item.character)characterModel(item.character,roomRoot,item.visualPosition||item.position);
    if(stationActivity){for(const a of stationActivity.actors){const node=characterModel('crew-'+a.id,roomRoot,[a.x,0,a.z],true);actors[actors.length-1].activity=a;const cup=box('crew-cup',[.1,.16,.1],[.4,1.4,.2],material('cup','#b7b2a1'),node);cup.setEnabled(false);actors[actors.length-1].cup=cup;}}else if(!VoidUniverse.locations[def.id]?.placeholder)for(let i=0;i<4;i++)characterModel('crew-'+i,roomRoot,[i<2?-13:13,0,i<2?-8+i*7:20+i*3],true);
    for(let i=0;i<5;i++)box('cargo-crate',[1.3,1.3,1.3],[12+(i%2)*1.5,.65,-17+Math.floor(i/2)*1.5],material('cargo','#716b56'),roomRoot);
    const colors=['#d47575','#78a5cf','#d39865','#84bd94','#b398cf'];
    const shelfZ=def.furniture?.store?.shelves;if(!VoidUniverse.locations[def.id]?.placeholder)colors.forEach((c,i)=>shelfZ?box('outfitter-category',[.12,.6,.9],[-17.55,3.35,shelfZ[0]-.6+i*(shelfZ[shelfZ.length-1]-shelfZ[0]+1.2)/4],material('shop',c,true),roomRoot):box('outfitter-category',[.55,.9,.12],[-14+i*1.5,1.7,29],material('shop',c,true),roomRoot));
    for(let z=-20;z<(VoidUniverse.locations[def.id]?.placeholder?4:32);z+=7){box('floor-guide',[.12,.025,3],[0,.03,z],material('guide','#80baaa',true),roomRoot);if(z<4||z>18)box('ceiling-light',[8,.06,.2],[0,z<4?8.7:5.7,z],material('lamp','#d1d4be',true),roomRoot);}
    for(const signDef of def.signs)sign(signDef,roomRoot);
    root.VoidVantor?.dressRelay({scene,parent:roomRoot,def,quality,instance:(id,p)=>VoidAssets.instance(id,p)});
    // Hangar / Maintenance is a real console: install, remove and configure equipment here (the outfitter only sells).
    for(const item of def.interactions.filter(i=>i.action==='maintenance'))maintenanceTerminal(item.position,roomRoot);
    // Props first: the fit-out then batches the remaining static pieces, skipping the hidden ones.
    placeProps(kitReady?{...def,props:(def.props||[]).filter(p=>!['supplies','outfitter','hangar-cargo'].includes(p.group)&&!(kitProps&&p.group==='bar-stools'))}:def,roomRoot); // the kit models the shelves, the counter and the cargo itself
    const kitNode=kitReady?root.VoidStationKit.dressInterior({scene,parent:roomRoot,def,quality}):null;
    if(def.rooms){fitoutMeridian(roomRoot);if(def.id==='meridian')planet.position.set(340,-65,140);
      // Interior dressing from the reference sheet (meridian-interior-kit.js): visual only, after the fit-out so it is never merged.
      if(!kitNode)globalThis.VoidMeridianInteriorKit?.dress(scene,roomRoot,'ikit:');}
    const roomLight=new BABYLON.PointLight('concourse-light',new BABYLON.Vector3(0,4,25),scene);roomLight.parent=roomRoot;roomLight.diffuse=new BABYLON.Color3(1,.69,.38);roomLight.intensity=1.4;roomLight.range=28;
    const fill=new BABYLON.PointLight('hangar-light',new BABYLON.Vector3(-3,7,-9),scene);fill.parent=roomRoot;fill.diffuse=new BABYLON.Color3(1,.8,.76);fill.specular=new BABYLON.Color3(.5,.4,.38);fill.intensity=1.5;fill.range=34;fill.falloffType=BABYLON.Light.FALLOFF_STANDARD; // brighter, slightly red (the owner, 2026-10-23); range falloff so the PBR wall panels 15 m out still catch it
    // These routes are station-relative and visible through the observation apertures.
    for(let i=0;i<3;i++){const n=shipModel(i?'shuttle':'courier','neutral',roomRoot);n.metadata={...n.metadata,traffic:true,lane:i};actors.push({node:n,traffic:true,lane:i});}
    await task.wait('scene',()=>scene.whenReadyAsync(),'station-'+def.id);diagnostics.location=def.id;
  }

  function maintenanceTerminal([x,,z],parent){
    const b=B(),frame=material('maintenance-frame','#2c353b'),trim=material('maintenance-trim','#f2b33d',true),glow=material('maintenance-ring','#7fe0c8',true);
    const node=new b.TransformNode('hangar-maintenance-terminal',scene);node.parent=parent;node.position.set(x,0,z+1.25);node.rotation.y=Math.PI; // screen faces the hangar floor (-z)
    box('maintenance-base',[1.5,.9,.7],[0,.45,0],frame,node);box('maintenance-hazard',[1.52,.08,.72],[0,.06,0],trim,node);
    box('maintenance-arm',[.12,1.1,.12],[-.62,1.45,.12],frame,node);box('maintenance-arm',[.12,1.1,.12],[.62,1.45,.12],frame,node);
    const t=new b.DynamicTexture('maintenance-screen',{width:512,height:320},scene,true),g=t.getContext();
    g.fillStyle='#071419';g.fillRect(0,0,512,320);g.strokeStyle='#7fe0c8';g.lineWidth=6;g.strokeRect(10,10,492,300);
    g.fillStyle='#f2b33d';g.font='bold 44px monospace';g.textAlign='center';g.fillText('HANGAR /',256,92);g.fillText('MAINTENANCE',256,146);
    g.fillStyle='#bfeee2';g.font='bold 28px monospace';g.fillText('INSTALL · REMOVE',256,210);g.fillText('CONFIGURE EQUIPMENT',256,248);
    g.fillStyle='#7fe0c8';g.font='22px monospace';g.fillText('[E] OPEN',256,292);t.update();
    const sm=new b.StandardMaterial('maintenance-screen',scene);sm.diffuseTexture=t;sm.emissiveTexture=t;sm.disableLighting=true;
    node.onDisposeObservable.addOnce(()=>{sm.dispose(false,false);t.dispose();});
    const screen=b.MeshBuilder.CreatePlane('maintenance-screen',{width:1.3,height:.82},scene);screen.parent=node;screen.position.set(0,1.42,.05);screen.rotation.set(-.18,Math.PI,0);screen.material=sm; // faces -z (plane front is -z; turned to face the player)
    const ring=b.MeshBuilder.CreateTorus('maintenance-floor-ring',{diameter:2.6,thickness:.05,tessellation:40},scene);ring.parent=node;ring.position.set(0,.03,1.25);ring.material=glow;ring.isPickable=false;
    node.metadata={animated:true};for(const m of node.getChildMeshes())m.metadata={...m.metadata,animated:true};
  }
  function fitoutMeridian(parent){
    const b=B(),steel=material('brushed-steel','#454e55'),warm=material('lamp-warm','#ffd39a',true),rubber=material('rubber','#232a30'),copper=material('copper','#967053');
    const F=room?.furniture||VoidMeridianInterior.layout().furniture;
    scene.getLightByName('ambient').intensity=.22;scene.getLightByName('sun').intensity=.28;const kitOn=!!parent.metadata?.stationKit; // kitOn: station-kit.js models the ceilings, lights, ribs, frames and the terminal
    const R=room?.rooms||VoidMeridianInterior.rooms,C=R.corridor,H=R.hall;
    // Red light strips along the hangar's side walls, high and at the deck edge, for a slight red cast (no extra lights).
    {const G=R.hangar,red=material('hangar-red-strip','#ff3a2c',true),glowRed=material('hangar-red-soft','#7a1612',true);
     if(!kitOn)for(const x of [G.x0+.42,G.x1-.42]){box('hangar-red-strip',[.06,.08,G.z1-G.z0-2],[x,G.h-1.4,(G.z0+G.z1)/2],red,parent);box('hangar-red-strip',[.06,.05,G.z1-G.z0-2],[x,.12,(G.z0+G.z1)/2],red,parent);box('hangar-red-wash',[.03,1.2,G.z1-G.z0-2],[x+(x<0?.02:-.02),G.h-2.1,(G.z0+G.z1)/2],glowRed,parent);}}
    function pipe(x,y,z,length){const m=b.MeshBuilder.CreateCylinder('service-pipe',{diameter:.13,height:length,tessellation:10},scene);m.parent=parent;m.position.set(x,y,z);m.rotation.x=Math.PI/2;m.material=copper;}
    function luminaire(x,y,z,along='x'){const w=along==='x'?[1.8,.22,.45]:[.45,.22,1.8],d=along==='x'?[1.5,.04,.3]:[.3,.04,1.5];box('luminaire-housing',w,[x,y,z],steel,parent);box('warm-diffuser',d,[x,y-.14,z],warm,parent);}
    // The corridor: a line of ceiling lights, service pipes, ribs on both walls and deck joints. Ribs skip the doorways.
    if(!kitOn)for(let z=C.z0+2;z<C.z1;z+=4){luminaire(0,C.h-.12,z,'z');for(const s of [-1,1]){pipe(s*1.55,C.h-.3,z,4);box('floor-expansion-joint',[C.x1-C.x0,.018,.04],[0,.027,z+2],rubber,parent);}}
    if(!kitOn)for(let z=C.z0+1;z<C.z1;z+=2.4)for(const x of [C.x0+.1,C.x1-.1]){if(x<0&&(z>10.2&&z<13.8||z>25.2&&z<30.8))continue;box('corridor-rib',[.14,C.h-.1,.2],[x,(C.h-.1)/2,z],steel,parent);}
    if(!kitOn)for(const z of F.portholes){box('porthole-frame',[.12,1.12,1.62],[C.x1-.05,1.75,z],steel,parent);box('porthole-lamp',[.06,.08,1],[C.x1-.08,2.45,z],warm,parent);}
    // Living area and store: luminaires across each room.
    if(!kitOn)for(const r of [R.living,R.store])for(let z=r.z0+3;z<r.z1-1;z+=5)for(let x=r.x0+3;x<r.x1-1;x+=5)luminaire(x,r.h-.12,z);
    // The hall: two rows of lights, pipes along the bar wall, amber lamps on the solid wall, deck joints.
    if(!kitOn)for(let z=H.z0+3;z<H.z1-1;z+=4){for(const x of [-6,6])luminaire(x,H.h-.25,z);pipe(H.x0+.8,H.h-.35,z,4);box('pressure-frame',[.22,H.h-.5,.25],[H.x0+.2,(H.h-.5)/2,z],steel,parent);box('amber-wall-lamp',[.12,1.3,.15],[H.x0+.32,2.8,z],warm,parent);
     for(const x of [-12,-6,0,6,12])box('floor-expansion-joint',[.04,.018,4],[x,.027,z],rubber,parent);}
    for(const [x,z]of F.lights){const light=new b.PointLight('warm-crew-light',new b.Vector3(x,Math.min(4.6,(x>R.corridor.x0&&x<R.corridor.x1&&z<C.z1||z<R.hall.z0?C.h:H.h)-.5),z),scene);light.parent=parent;light.diffuse=new b.Color3(1,.68,.35);light.intensity=1.5;light.range=z<R.hall.z0?14:22;}
    for(const {x,z} of F.tables){const lamp=b.MeshBuilder.CreateCylinder('table-lamp',{diameterTop:.16,diameterBottom:.32,height:.24,tessellation:12},scene);lamp.parent=parent;lamp.position.set(x,1.12,z);lamp.material=warm;box('table-light-base',[.12,.16,.12],[x,.92,z],steel,parent);if(!kitOn)for(const s of [-1,1]){box('chair-metal-leg',[.08,.48,.08],[x+s*1.6,.24,z-.24],steel,parent);box('chair-metal-leg',[.08,.48,.08],[x+s*1.6,.24,z+.24],steel,parent);}}
    if(!kitOn){const front=F.bar.x+.64,n=Math.floor(F.bar.length/3.4);for(let i=0;i<n;i++){const z=F.bar.z-F.bar.length/2+1.7+i*3.4;box('bar-service-panel',[.045,.76,3.1],[front,.65,z],steel,parent);box('bar-underlight',[.04,.035,3],[front+.05,1.04,z],warm,parent);}}
    // The mission terminal on the corridor's outer wall.
    if(!kitOn){const T=F.terminal;box('crew-terminal',[.15,.7,1],[T.x-.08,1.3,T.z],steel,parent);box('terminal-display',[.04,.45,.8],[T.x-.17,1.4,T.z],material('screen','#74bba8',true),parent);box('terminal-stand',[.2,1,.18],[T.x-.05,.5,T.z],steel,parent);}
    parent.metadata={...parent.metadata,art:globalThis.VoidMeridianArt?.enhance({B:b,scene,parent,box,material,quality})};
    for(const m of parent.getChildMeshes())if(m.material)m.material.maxSimultaneousLights=8;
    // Static fittings share material batches; NPCs, signs and doors keep individual nodes.
    const batches=new Map();for(const m of parent.getChildMeshes()){if(m.parent!==parent||m.metadata?.stationDoor||m.metadata?.animated||!m.isVisible||!m.isEnabled())continue;const list=batches.get(m.material)||[];list.push(m);batches.set(m.material,list);}for(const [mat,list] of batches)if(list.length>1){const mesh=b.Mesh.MergeMeshes(list,true,true,undefined,false,false);mesh.name='meridian-interior-'+mat.name;mesh.parent=parent;mesh.material=mat;mesh.isPickable=false;}

  }

  function planetTexture(id) {
    if(id==='meridian')return VoidMeridian.planetTexture(scene);
    const b = B(),
      t = new b.DynamicTexture('planet-map-' + id, {
        width: 512,
        height: 256
      }, scene, false),
      g = t.getContext();
    const gas = id === 'meridian',
      ocean = id === 'kepler' || id === 'earth',
      ice = id === 'rusthaven',
      pale = id === 'vigil',
      dust = id === 'holdfast';
    g.fillStyle = pale ? '#3e4952' : dust ? '#7b5a39' : ocean ? '#1b4662' : ice ? '#7a919b' : gas ? '#aa8366' : '#6c3826';
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 600; i++) {
      const x = (i * 137.29) % 512,
        y = (i * 73.61) % 256;
      g.fillStyle = pale ? i % 9 ? '#5b6873' : '#86dcf2' : dust ? i % 2 ? '#a07a4f' : '#4f3a26' : gas ? i % 2 ? '#cba789' : '#715747' : ocean ? i % 3 ? '#496a50' : '#a3bbc0' : ice ? '#bacbd0' : i % 2 ? '#a36642' : '#352b26';
      g.globalAlpha = .2 + (i % 3) * .12;
      g.beginPath();
      g.ellipse(x, y, gas ? 260 : 5 + i % 21, gas ? 2 + i % 4 : 3 + i % 12, .2, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    t.update();
    return t;
  }
  let surfaceHandle=null,relayNode=null,relayPrepared=false;
  async function prepareSpace(id, shipTypes = ['raider', 'interceptor', 'gunship', 'courier', 'security', 'shuttle'], task,extraModels={}) {
    if(!task) return VoidPreparation.run(t=>prepareSpace(id,shipTypes,t,extraModels));
    await initialize(task);
    scene.getLightByName('ambient').intensity=.48;scene.getLightByName('sun').intensity=1.5;
    task.check();
    const place=VoidUniverse.locations[id];
    const needsRelay=id==='earth'&&typeof state!=='undefined'&&!!state?.story?.flags?.districtFreight;
    if (activeLocation === id && spaceRoot && diagnostics.exteriorReady && (!needsRelay||relayPrepared)) {
      spaceRoot.setEnabled(true);
      roomRoot?.setEnabled(false);
      room = null;
      return;
    }
    release();
    relayPrepared=false;
    // The modelled station kit (station-kit.js) for every Meridian-class hull; the older cladding stays as the fallback.
    const stationKit=VoidStationLayouts.meridianClass.includes(id)&&!!(await root.VoidStationKit?.fetchAll(task));if(stationKit&&quality!=='low')await root.VoidStationKit.fetchProps('exterior',task);task.check();
    const b = B();
    spaceRoot = new b.TransformNode('space-' + id, scene);
    activeLocation = id;
    room = null;
    scene.clearColor = new b.Color4(.008, .018, .035, 1);
    await task.wait('assets',()=>VoidAssets.prepare(scene, {
      ...extraModels,
      ...(place?.patrol?{'patrol:hull':{src:'assets/models/patrol-stations/function-patrol-station-exterior.glb'}}:{}),
      ...(needsRelay||place?.type==='relay'?{
        'relay:functional':{src:'assets/models/relay/relay-t07-functional.glb'},
        'relay:damaged':{src:'assets/models/relay/relay-t07-damaged.glb'}
      }:{}),
      ...(id==='vesper'?Object.fromEntries(Object.entries(VoidOpening.hooks).filter(([,d])=>d.src).map(([key,d])=>['opening:'+key,d])):{}),
      ...(id==='vesper'&&root.VoidVesper?root.VoidVesper.models(quality):{}),
      ...Object.fromEntries(Object.entries(VoidAssets.models.ships).filter(([key]) => shipTypes.includes(key)||key==='starter'&&shipTypes.includes('ship2')).map(([key, value]) => ['ship:' + key, value])),
      // Meridian's hull cladding (meridian-kitbash.js), so every scene that shows Meridian clads it.
      ...(root.VoidAnchorage?.models(id,quality)||{}),
      ...(VoidStationLayouts.meridianClass.includes(id)&&!stationKit&&globalThis.VoidMeridianKitbash?VoidMeridianKitbash.definitions('kit:'):{}),
      ...((VoidAssets.models.stations[id]||(id==='meridian'&&VoidMeridian.model.src?VoidMeridian.model:null)) ? {
        ['station:' + id]: VoidAssets.models.stations[id]||VoidMeridian.model
      } : {})
    },task), 'registered space models');
    relayPrepared=needsRelay;
    const texturePath = ['meridian', 'kepler', 'rusthaven', 'foundry'].includes(id) ? id : 'kepler';
    sky = b.MeshBuilder.CreateSphere('painted-sky', {
      diameter: 3000,
      segments: 16,
      sideOrientation: b.Mesh.BACKSIDE
    }, scene);
    sky.parent = spaceRoot;
    const skyMat = material('sky-' + id, '#ffffff', true);
    skyMat.emissiveColor = new b.Color3(.012, .023, .047);
    skyMat.backFaceCulling = false;
    // Stars and procedural planets are always ready; bitmap skies are optional art references.
    sky.material = skyMat;
    const starMat = material('stars', '#b3c6d3', true),
      starSource = b.MeshBuilder.CreateSphere('star-source', {
        diameter: 1.5,
        segments: 3
      }, scene);
    starSource.parent = spaceRoot;
    starSource.material = starMat;
    starSource.isVisible = false;
    for (let i = 0; i < presets[quality].stars; i++) {
      const y = 1 - 2 * (i + .5) / presets[quality].stars,
        a = i * 2.399963,
        r = Math.sqrt(1 - y * y),
        s = starSource.createInstance('star');
      s.parent = spaceRoot;
      s.position.set(Math.cos(a) * r * 1250, y * 1250, Math.sin(a) * r * 1250);
      s.scaling.setAll(i % 7 === 0 ? 1.6 : .7);
    }
    planet = b.MeshBuilder.CreateSphere('planet', {
      diameter: 330,
      segments: quality === 'low' ? 24 : 48
    }, scene);
    planet.parent = spaceRoot;
    planet.position.set(id === 'kepler' ? -330 : 330, 125, 800);
    const pm = material('planet-' + id, '#ffffff');
    pm.diffuseTexture = planetTexture(id);
    pm.specularColor = new b.Color3(.03, .03, .03);
    planet.material = pm;
    if (id === 'meridian') {
      // The grazing path through the atmosphere is longest at the limb.
      // Use the planet pass and leave space between the stars dark.
      pm.emissiveColor=new b.Color3(.095,.17,.255);
      pm.emissiveFresnelParameters=new b.FresnelParameters();
      pm.emissiveFresnelParameters.leftColor=b.Color3.White();
      pm.emissiveFresnelParameters.rightColor=b.Color3.Black();
      pm.emissiveFresnelParameters.power=.28;
      // A thin, banded annulus over the same radial span as the old torus.
      // Duplicate the seam vertices and put the optical depth in vertex alpha.
      const ring=new b.Mesh('planet-ring',scene),disk=new b.VertexData();
      const strata=[[192.5,.02],[197,.24],[201,.08],[203,.62],[212,.34],[214,.79],
        [217,.26],[218,.02],[221,.02],[222,.52],[226,.24],[228,.66],[231,.21],[237.5,0]];
      const positions=[],colors=[],indices=[],normals=[],stride=strata.length;
      for(let i=0;i<=128;i++){
        const a=i*Math.PI/64;
        strata.forEach(([r,alpha],j)=>{
          positions.push(Math.cos(a)*r,0,Math.sin(a)*r);
          colors.push(1,.93,.81,alpha);
          normals.push(0,1,0);
          const k=i*stride+j;
          if(i&&j)indices.push(k-stride-1,k-1,k,k-stride-1,k,k-stride);
        });
      }
      Object.assign(disk,{positions,colors,indices,normals});
      disk.applyToMesh(ring);
      ring.hasVertexAlpha=true;ring.parent=planet;ring.isPickable=false;
      ring.material=material('ring','#d7c3a5',false,.9);
      ring.material.backFaceCulling=false;
      ring.rotation.z=.3;ring.rotation.x=.4;
    }
    if(id==='vesper'){
      station=new b.TransformNode('vesper-surface',scene);station.parent=spaceRoot;
      surfaceHandle=VoidOpeningScene.build({scene,parent:station,quality,shadowLight:scene.getLightByName('sun'),characterModel,shipModel,state,camera});
      surfaceHandle.ship.setEnabled(false); // The player is now inside this ship.
      sky.setEnabled(false);planet.setEnabled(false);
      for(const mesh of spaceRoot.getChildMeshes())if(mesh.name==='star')mesh.setEnabled(false);
    }else if(place?.type==='relay'){
      station=new b.TransformNode(id,scene);station.parent=spaceRoot;
      const offline=id==='relay-t07'&&typeof state!=='undefined'&&state.story?.flags?.districtRelayOffline;
      const relay=VoidAssets.instance(offline?'relay:damaged':'relay:functional',station);
      if(!relay)throw Error('Missing relay model for '+id);
      relay.position.set(12,8,55);
      for(const group of relay.metadata.animationGroups)group.start(true);
    }else if(place?.patrol){
      station=new b.TransformNode(id,scene);station.parent=spaceRoot;
      const hull=VoidAssets.instance('patrol:hull',station);
      if(!hull)throw Error('Missing patrol hull for '+id);
      // Align the authored H01 berth at Blender x=-38 with the standard docking frame.
      hull.rotation.y=Math.PI;hull.position.set(38,0,-11);
      for(const mesh of hull.getChildMeshes()){
        if(Math.abs(mesh.position.x+38)<6&&/^patrol:hull-(Player courier|Cockpit canopy|Engine nacelle|Thruster inset|Landing strut)(\.|$)/.test(mesh.name))mesh.setEnabled(false);
      }
    }else if(VoidUniverse.locations[id]?.type==='arrival'||VoidUniverse.planetside?.(id)){
      station=new b.TransformNode('open-space-origin',scene);station.parent=spaceRoot;
    }else station = stationModel(id, spaceRoot,true);
    station.position.set(0, 0, -100);
    const rockMaterial = new b.PBRMaterial('asteroid-basalt',scene);
    rockMaterial.albedoColor = new b.Color3(.61,.58,.55);
    rockMaterial.metallic = .04;
    rockMaterial.roughness = .94;
    spaceRoot.onDisposeObservable.addOnce(()=>rockMaterial.dispose());
    const variants=Array.from({length:quality==='low'?4:7},(_,seed)=>asteroidSource(seed,rockMaterial));
    for(let i=0;i<presets[quality].rocks;i++){
      const mesh=variants[i%variants.length].createInstance('asteroid');
      mesh.parent=spaceRoot;
      mesh.isPickable=false;
      rocks.push(mesh);
    }
    // Compile and fetch the current exterior before the launch clock may advance.
    try {

      await task.wait('scene',()=>scene.whenReadyAsync(), 'space-'+id);
    } catch (error) {
      clearSpace();
      throw error;
    }
    diagnostics.preparations++;
    diagnostics.location = id;
    diagnostics.exteriorReady = true;
  }

  function asteroidSource(seed,material){
    const b=B(), rock=b.MeshBuilder.CreateIcoSphere('asteroid-source-'+seed,{
      radius:1,subdivisions:quality==='low'?5:9,flat:true
    },scene);
    const positions=rock.getVerticesData(b.VertexBuffer.PositionKind),normals=[],colors=[],a=seed*1.71;
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=positions[i+1],z=positions[i+2];
      const fracture=Math.sin(7*x+4*y-3*z+a)*Math.cos(4*z-3*y+a);
      const fold=Math.sin(23*x-17*y+12*z+a);
      const basin=Math.max(0,x*Math.cos(a)+y*.45+z*Math.sin(a)-.60);
      const radius=.87+.10*Math.sin(3*x+5*z+a)+.07*fracture+.024*fold-.38*basin;
      positions[i]=x*radius;
      positions[i+1]=y*radius*(.78+seed%3*.10);
      positions[i+2]=z*radius*(.87+seed%2*.10);
      const strata=.59+.16*Math.sin(14*y+4*z+a)+.10*fracture+.08*fold;
      colors.push(strata*1.04,strata*(.94+seed%3*.05),strata*(.88+seed%4*.05),1);
    }
    b.VertexData.ComputeNormals(positions,rock.getIndices(),normals);
    rock.setVerticesData(b.VertexBuffer.PositionKind,positions);
    rock.setVerticesData(b.VertexBuffer.NormalKind,normals);
    rock.setVerticesData(b.VertexBuffer.ColorKind,colors);
    rock.material=material;
    rock.parent=spaceRoot;
    rock.isVisible=false;
    return rock;
  }

  function clearSpace() {
    cockpit?.dispose();cockpit=null;
    station?.metadata?.dispose?.();
    surfaceHandle?.dispose();surfaceHandle=null;
    disposeNode(spaceRoot);
    spaceRoot = null;
    rocks = [];
    ships.clear();
    effects.clear();
    pools = {};
    poolSources = {};
    VoidAssets.release();
    // Per-location texture/material ownership prevents accumulating destination assets.
    for (const [key, m] of Object.entries(materials))
      if (key.startsWith('sky-') || key.startsWith('planet-')) {
        m.dispose(false, true);
        delete materials[key];
      }
    activeLocation = null;
    diagnostics.exteriorReady = false;
  }

  function pool(kind, index, hex) {
    const list = pools[kind] ??= [];
    if (!poolSources[kind]) {
      const source = B().MeshBuilder.CreateSphere(kind + '-source', {
        diameter: 1,
        segments: 4
      }, scene);
      source.material = material(kind, hex, true);
      source.parent = spaceRoot;
      source.isVisible = false;
      poolSources[kind] = source;
    }
    if (!list[index]) {
      const m = poolSources[kind].createInstance(kind);
      m.parent = spaceRoot;
      list.push(m);
    }
    return list[index];
  }

  function setPool(kind, items, hex, size) {
    items.forEach((o, i) => {
      const m = pool(kind, i, hex);
      m.setEnabled(true);
      m.position.copyFrom(vector(o));
      m.scaling.set(size, size, size * 5);
      const dir = o.direction || {
        x: o.vx || 0,
        y: o.vy || 0,
        z: o.vz || 1
      };
      m.lookAt(m.position.add(vector(dir)));
    });
    (pools[kind] || []).slice(items.length).forEach(m => m.setEnabled(false));
  }

  // CSS pixels in, framebuffer pixels out. The page canvas is already backed at up to 2x devicePixelRatio
  // and this view is blitted into it, so a buffer smaller than that is stretched and looks soft.
  // hardwareScalingLevel stays at 1: the size returned here is the real framebuffer, not a hint Babylon scales again.
  function deviceRatio() {
    const d = root.devicePixelRatio;
    return Number.isFinite(d) && d > 0 ? d : 1;
  }
  function renderSize(width, height, level = quality) {
    const p = presets[level] || presets.medium;
    const dpr = Math.min(deviceRatio(), p.maxDpr);
    let w = Math.round(width * dpr / p.scale), h = Math.round(height * dpr / p.scale);
    const fit = Math.min(1, p.maxWidth / Math.max(1, w), p.maxHeight / Math.max(1, h));
    return { width: Math.max(2, Math.round(w * fit)), height: Math.max(2, Math.round(h * fit)) };
  }
  function resize(width, height) {
    const size = renderSize(width, height);
    if (size.width !== lastWidth || size.height !== lastHeight) {
      engine.setSize(size.width, size.height);
      lastWidth = size.width;
      lastHeight = size.height;
    }
  }

  function canopyPosition(out,basis,x,y,z) {
    const {r,u,f}=basis;
    out.set(r.x*x+u.x*y+f.x*z,-(r.y*x+u.y*y+f.y*z),r.z*x+u.z*y+f.z*z);
  }

  function renderFlight(snapshot, width, height) {
    if (!engine || !diagnostics.ready || !spaceRoot) return null;
    resize(width, height);
    spaceRoot.setEnabled(true);
    roomRoot?.setEnabled(false);
    const b = B(),
      basis = root.VoidDockingFlight?.camera(snapshot.basis, snapshot.dt) || snapshot.basis; // docking and departure add a little inertia to the view (docking-flight.js)
    camera.position.set(0, 0, 0);
    camera.upVector.set(-basis.u.x, basis.u.y, -basis.u.z);
    camera.setTarget(vector(basis.f));
    const focal = Math.min(width, height) * .82,
      projection = b.Matrix.PerspectiveFovLH(2 * Math.atan(height / (2 * focal)), width / height, .1, 3500);
    projection.m[9] = .12;
    camera.freezeProjectionMatrix(projection);
    const cipher=snapshot.shipId==='ship2';
    if(cockpit&&cockpit.cipher!==cipher){cockpit.dispose();cockpit=null;}
    cockpit??=root.VoidCockpit3D.build(scene,camera,cipher);
    // The painted cockpit overlay replaces the box cockpit once its image has loaded.
    const painted=root.VoidCockpitOverlay?.ready===true;
    cockpit.setEnabled(!painted);
    if(!painted){cockpit.sync();cockpit.update(snapshot.instruments,snapshot.time);}
    const phase = snapshot.route?.phase || 'encounter',
      arrival = phase === 'arrived',
      warp = phase === 'warp',
      progress = snapshot.route?.progress || 0;
    const flyby=warp&&!snapshot.reducedMotion;
    const distance=progress*progress*(3-2*progress)*(snapshot.route?.policy?.seconds||VoidWarp.config.warpSeconds)*145;
    rocks.forEach((mesh, i) => {
      if(flyby){
        const angle=i*2.399963,offset=9+(i%7)*6,depth=700-(distance*2.2+i*401.72)%780;   // close to the canopy and fast, so they visibly rush past (warp-visuals.js has the rest of the warp graphic)
        mesh.setEnabled(true);
        canopyPosition(mesh.position,basis,Math.cos(angle)*offset,Math.sin(angle)*offset*.65,depth);
        mesh.scaling.setAll((1.8+i%5*.95)*Math.min(1,(700-depth)/85));
        mesh.rotation.set(i+snapshot.time*.13,i*.3+snapshot.time*.08,i*.49);
        return;
      }
      const r = snapshot.rocks[i % snapshot.rocks.length];
      mesh.setEnabled(!!r);
      if (r) {
        mesh.position.copyFrom(vector(r));
        if (i >= snapshot.rocks.length) mesh.position.x += 50;
        mesh.scaling.setAll(r.size);
        mesh.rotation.set(r.phase+snapshot.time*.013,snapshot.time*(.026+i%5*.006)+r.phase,r.phase*.35);
      }
    });
    const orbit=planet.metadata??={};
    if(flyby&&planet.isEnabled()){
      orbit.rest??=planet.position.clone();
      const blend=Math.min(1,progress*8,(1-progress)*5);
      canopyPosition(planet.position,basis,310+progress*180,-180,1450-progress*2100);
      b.Vector3.LerpToRef(orbit.rest,planet.position,blend*blend*(3-2*blend),planet.position);
    }else if(orbit.rest){planet.position.copyFrom(orbit.rest);delete orbit.rest;}
    planet.rotation.y = snapshot.time * .008;
    // the warp graphic: tunnel, streaks, glow ahead and passing planets (warp-visuals.js); built on the first warp of this space scene, hidden otherwise
    const warpFx=(spaceRoot.metadata??={}).warpFx??=(warp&&root.VoidWarpVisuals?root.VoidWarpVisuals.create({B:b,scene,parent:spaceRoot,quality,planetTexture}):undefined);
    warpFx?.update({route:snapshot.route,basis,place:canopyPosition,distance,reducedMotion:snapshot.reducedMotion,time:snapshot.time});
    const destinationVisible = (warp && progress*VoidWarp.config.warpSeconds>=VoidWarp.config.destinationRevealSeconds || arrival) && activeLocation===snapshot.route?.destination;
    const atOrigin = (phase==='departure'||phase==='align') && progress===0 && activeLocation===snapshot.route?.origin;
    station.setEnabled(destinationVisible || atOrigin);
    const skirmish=root.VoidFlightSkirmish?.active;
    if(skirmish?.ctf?.stations){
      const ship=skirmish.position,ports=spaceRoot.metadata??={};
      const team=ship.system===0?0:ship.system===2?1:null;
      for(const side of [0,1]){
        const key=side?'ctfHoldfast':'ctfVigil';
        if(side===team){
          const port=ports[key]??=stationModel(side?'holdfast':'vigil',spaceRoot,true);
          const base=root.VoidFlightCTF.bases[side],direction=side?1:-1;
          port.setEnabled(true);port.rotation.y=side?0:Math.PI;
          port.position.set(base.x-ship.x,ship.y-4,base.z-ship.z+26*direction);
        }else ports[key]?.setEnabled(false);
      }
    }
    if (destinationVisible) {
      const reveal = Math.max(0, (progress * 12 - 8) / 4);
      // H01 opens along local -Z, directly into the player's +Z approach.
      // Keep the station's physical orientation and move through that opening.
      station.rotation.y=0;
      const approach=Math.max(0,Math.min(1,(snapshot.approach||0)/VoidWarp.config.approachSeconds));
      const dockPose=root.VoidDockingFlight?.stationPose(snapshot.route,Math.min(1,reveal)); // stations: the docking movement places the port (docking-flight.js)
      if(dockPose)station.position.copyFrom(vector(dockPose));else station.position.set(0,-4,arrival?120-105*approach:1500-reveal*1380);
    } else if(atOrigin&&VoidUniverse.locations[activeLocation]?.type==='relay'){station.rotation.y=0;station.position.copyFrom(vector(snapshot.departureStation||{x:0,y:0,z:0}));}
    else if(atOrigin){station.rotation.y=Math.PI;station.position.copyFrom(vector(snapshot.departureStation || {x:0,y:4,z:-15}));}
    station.metadata?.arrays?.forEach((n,i)=>n.rotation.z=.14+Math.sin(snapshot.time*.015+i*.2)*.08);
    if(station.metadata?.doors)station.metadata.doors.forEach((d,i)=>d.position.x=(i?1:-1)*(5+10*(phase==='departure'?Math.min(1,(snapshot.route.departure||0)/1.2):1)));
    if(surfaceHandle){
      const lift=atOrigin?3+Math.pow(Math.min(4,snapshot.route.departure||0),2)*4:Math.max(3,45-(snapshot.approach||0)*40);
      station.rotation.y=0;station.position.set(-12,-lift,atOrigin?(snapshot.departureStation?.z||-15)-10:-25);
      if(!flyby)rocks.forEach(mesh=>mesh.setEnabled(false));
    }
    diagnostics.surfaceDeparture=!!surfaceHandle&&atOrigin;
    diagnostics.stationVisible=!surfaceHandle&&station.isEnabled();
    diagnostics.stationPosition=station.position.asArray();
    const relay=globalThis.VoidDistrictRelayContact?.();
    if(relayNode?.isDisposed())relayNode=null;
    const variant=relay?.offline?'damaged':'functional';
    if(relayNode&&(!relay||relayNode.metadata.variant!==variant)){relayNode.dispose();relayNode=null;}
    if(relay&&!relayNode){
      relayNode=VoidAssets.instance('relay:'+variant,spaceRoot);
      if(relayNode){
        relayNode.metadata.variant=variant;
        for(const group of relayNode.metadata.animationGroups)group.start(true);
      }
    }
    if(relayNode){
      relayNode.position.copyFrom(vector(relay));
      relayNode.rotation.y=.4;
      relayNode.scaling.setAll(3);
    }
    const present = new Set();
    for (const e of snapshot.ships) {
      present.add(e);
      let node = ships.get(e);
      if (!node) {
        node = shipModel(e.className || 'ship', VoidStory.relationship(e), spaceRoot);
        if(e.traffic){
          const wake=b.MeshBuilder.CreateSphere('traffic-warp-wake',{diameter:2,segments:6},scene);
          wake.parent=node;wake.material=material('traffic-warp','#b7dce8',true,.75);wake.position.z=-3;
          node.metadata={...node.metadata,warpWake:wake};
        }
        ships.set(e, node);
      }
      node.position.copyFrom(vector(e));
      node.scaling.setAll((e.size || 1) * 1.5);
      const v = e.velocity || {
        x: 0,
        y: 0,
        z: -1
      };
      node.rotation.y = Math.atan2(v.x, v.z);
      node.rotation.x = Math.atan2(v.y, Math.hypot(v.x, v.z));
      // Battle wrecks tumble slowly and read darker than live ships.
      if (e.wreck) {node.rotation.z = (e.spin || .3) * snapshot.time;node.rotation.x += (e.spin || .3) * .4 * snapshot.time;if (!node.metadata?.wrecked) {node.getChildMeshes().forEach(m => m.visibility = .7);node.metadata = {...node.metadata, wrecked: true};}}
      const wake=node.metadata?.warpWake;
      if(wake){wake.setEnabled(e.warp>0);wake.scaling.set(1+e.warp*2,1+e.warp*2,1+e.warp*25);node.scaling.z*=1+e.warp*5;node.getChildMeshes().forEach(m=>m.visibility=1-e.warp);}
    }
    for (const [e, node] of ships)
      if (!present.has(e)) {
        node.dispose();
        ships.delete(e);
      }
    // Weapon visuals (flight-fx.js): glowing bolts, missiles with motor flame and smoke, muzzle flashes. Without it, the old simple shapes.
    const fx = !!root.VoidFlightFx?.render({B: B(), scene, root: spaceRoot, vector, quality}, snapshot);
    root.VoidDockingFlight?.render({B: B(), scene, root: spaceRoot, camera, quality}, snapshot);
    setPool('laser', fx ? [] : snapshot.bullets, '#75ffe0', .16);
    setPool('hostile', fx ? [] : snapshot.hostile, '#ff715f', .2);
    // Faction battle bolts: precise cyan Communion fire, heavier amber Natural Order bursts.
    const factionShots = snapshot.factionShots || [];
    setPool('communion-bolt', factionShots.filter(q => q.side === 'communion'), '#8ff0ff', .12);
    setPool('order-bolt', factionShots.filter(q => q.side !== 'communion'), '#ffae4a', .19);
    setPool('missile', fx ? [] : snapshot.missiles, '#ffca7d', .35);
    let count = 0;
    const activeEffects = new Set(snapshot.effects.slice(-12));
    for (const [cloud, visual] of effects)
      if (!activeEffects.has(cloud)) {
        visual.forEach(m => m.dispose());
        effects.delete(cloud);
      }
    for (const cloud of activeEffects) {
      const t = cloud.age / cloud.life;
      let visual = effects.get(cloud);
      if (!visual) {
        visual = [effectPlane(cloud.kind === 'impact' ? 'impact' : 'plasma'), effectPlane('ring'), effectPlane('smoke')];
        effects.set(cloud, visual);
      }
      for (const m of visual) m.position.copyFrom(vector(cloud));
      visual[0].scaling.setAll(cloud.size * (3 + t * 4));
      visual[0].visibility = Math.max(0, 1 - t / .7);
      visual[1].scaling.setAll(cloud.size * (1 + t * 13));
      visual[1].visibility = Math.max(0, (1 - t) * .65);
      visual[2].scaling.setAll(cloud.size * (2 + t * 7));
      visual[2].visibility = Math.max(0, Math.sin(t * Math.PI) * .4);
      for (const p of cloud.particles) {
        if (p.smoke || count >= presets[quality].fragments) continue;
        const m = pool('fragment', count++, '#ffc177');
        m.setEnabled(true);
        m.position.copyFrom(vector({
          x: cloud.x + p.vx * cloud.age,
          y: cloud.y + p.vy * cloud.age,
          z: cloud.z + p.vz * cloud.age
        }));
        m.scaling.set(.06 * cloud.size, .06 * cloud.size, Math.max(.05, cloud.size * p.scale * .35 * (1 - t)));
        m.lookAt(m.position.add(vector({
          x: p.vx,
          y: p.vy,
          z: p.vz
        })));
        m.visibility = Math.max(0, 1 - t);
      }
    }
    (pools.fragment || []).slice(count).forEach(m => m.setEnabled(false));
    scene.render();
    diagnostics.frames++;
    diagnostics.meshCount = scene.meshes.length;
    return surface;
  }

  function sign(def, parent) {
    const b = B(),
      mesh = b.MeshBuilder.CreatePlane('sign-' + def.id, {
        width: Math.min(14, def.text.length * .29),
        height: 1.15,
        sideOrientation: b.Mesh.DOUBLESIDE
      }, scene);
    mesh.parent = parent;
    mesh.position.set(...def.position);
    mesh.rotation.y = def.rotation || 0;
    const t = new b.DynamicTexture('sign-content', {
        width: 1024,
        height: 128
      }, scene, false),
      g = t.getContext();
    g.fillStyle = '#0a141bea';
    g.fillRect(0, 0, 1024, 128);
    g.strokeStyle = def.color;
    g.strokeRect(8, 8, 1008, 112);
    g.fillStyle = def.color;
    g.font = 'bold 35px monospace';
    g.textAlign = 'center';
    g.fillText(def.text, 512, 78);
    t.update();
    const m = new b.StandardMaterial('sign-material', scene);
    m.diffuseTexture = t;
    if(VoidStationLayouts.meridianClass.includes(room?.id)){
      m.emissiveTexture=t;
      m.emissiveColor=new b.Color3(.55,.55,.55);
    }else m.emissiveColor = color(def.color);
    m.disableLighting = true;
    m.backFaceCulling = false;
    m.alpha = .9;
    mesh.material = m;
    signs.push({
      mesh,
      def,
      texture: t,
      material: m
    });
    return mesh;
  }
  let openingHandle=null,derelictHandle=null,districtHandle=null,planetHandle=null,vrHandle=null,zoneHandle=null;
  async function waitForGate(task,meshes,all,label='checkpoint arrival'){
    if(!meshes.length)throw Error('Missing arrival geometry: '+label);
    await task.wait('scene',async()=>{
      for(;;){
        task.check();scene.incrementRenderId();
        const ready=mesh=>mesh.isReady(true);
        if(all?meshes.every(ready):meshes.some(ready))return;
        await new Promise(resolve=>setTimeout(resolve,32));
      }
    },label);
  }
  function arrivalMeshes(spawn){
    const [x,y,z]=spawn;
    return roomRoot.getChildMeshes().filter(mesh=>{
      if(!mesh.isEnabled()||!mesh.isVisible||!mesh.getTotalVertices()||!mesh.material||mesh.material.alpha!==1)return false;
      mesh.computeWorldMatrix(true);
      const {minimumWorld:a,maximumWorld:b}=mesh.getBoundingInfo().boundingBox;
      return x>=a.x-4&&x<=b.x+4&&y>=a.y-3&&y<=b.y+3&&z>=a.z-4&&z<=b.z+4;
    });
  }
  // Ordinary street transfers have no closed doors to mask missing geometry.
  // Keep the normal full-scene warmup when possible. Once every solid at
  // the destination is ready, a distant download must not strand the player.
  async function waitForStreet(task,spawn){
    const nearby=arrivalMeshes(spawn);
    if(!nearby.length)throw Error('Missing street arrival geometry');
    await task.wait('scene',async()=>{
      const start=performance.now();
      for(;;){
        task.check();
        scene.incrementRenderId();
        let ready=true;
        for(const mesh of nearby){
          if(!mesh.isDisposed()&&!mesh.isReady(true))ready=false;
        }
        if(ready&&nearby.some(mesh=>!mesh.isDisposed())&&
           (scene.isReady()||performance.now()-start>=2500))return;
        await new Promise(resolve=>setTimeout(resolve,40));
      }
    },'street arrival');
  }
  // One renderer-owned ledger spans gameplay street replacements. Preview,
  // guest, interior and unpartitioned builds keep their original behavior.
  let streetOwnership=null,lastStreetSweep=0;
  const districtAdmissionRevokers=new WeakMap(),districtMountPreparations=new WeakMap();
  // Revoke only the exact outgoing mount; no scheduler disposal or settlement here.
  function revokeStreetAdmission(handle=districtHandle){
    districtAdmissionRevokers.get(handle)?.();
  }
  function sweepStreetOwnership(force=false){
    if(!streetOwnership?.retainedCount())return;
    const now=performance.now();
    if(force||now-lastStreetSweep>=1000){lastStreetSweep=now;streetOwnership.sweep();}
  }
  function buildDistrictWithStreetOwnership(def,options){
    const user=root.VoidAccount?.user,session=options.state,account=user?.uid;
    if(def.area!=='street'||!def.quarter||typeof account!=='string'||!account.trim()||
       !session||typeof session!=='object'||typeof state==='undefined'||state!==session||
       !root.VoidNpcOwnership?.createStreetOwnershipLifecycle)
      return VoidNeoChinatown.build(options);
    streetOwnership ||= root.VoidNpcOwnership.createStreetOwnershipLifecycle({createDestinationRegistry:root.VoidNpcDestination?.createSessionDestinationRegistry});
    const mountedScene=scene,mountedEngine=engine;
    // An observed owner/scene change terminally invalidates this mount's evidence.
    // Returning to the same account or campaign must not revive old admission.
    let scopeRevoked=false;
    const scopeCurrent=()=>{
      if(scopeRevoked)return false;
      try{
        if(root.VoidAccount?.user!==user||user.uid!==account||state!==session||
           scene!==mountedScene||engine!==mountedEngine)scopeRevoked=true;
      }catch{scopeRevoked=true;}
      return !scopeRevoked;
    };
    sweepStreetOwnership(true);
    let pair=null,handle=null;
    try{
      handle=VoidNeoChinatown.build({...options,startStreetPair:o=>{
        if(pair||!scopeCurrent())throw Error('NPC street mount scope changed');
        // Only the actual renderer can bind the source scene to its audit.
        // A missing audit must not break ordinary walking, but cannot stage travel.
        let rendererSceneEvidence=null;
        try{
          if(o.scene===scene&&scene?.getEngine?.()===engine)
            rendererSceneEvidence=root.VoidNpcDestination?.createRendererSceneDisposalEvidence?.({engine,sourceScene:scene})||null;
        }catch{}
        if(!scopeCurrent())throw Error('NPC street mount scope changed');
        pair=streetOwnership.mountPair(account,session,p=>{
          // Registry initialization is a synchronous callback boundary too.
          if(!scopeCurrent())throw Error('NPC street mount scope changed');
          return root.VoidStreetPair.start(p);
        },{...o,rendererSceneEvidence});
        // A factory can change scope while constructing the exact mounted pair.
        // The outer catch retires this attached pair before returning to gameplay.
        if(!scopeCurrent())throw Error('NPC street mount scope changed');
        return pair;
      }});
      // Revoke exact NPC admission before district disposal touches gate geometry.
      // Keep the original disposal and mandatory settlement order unchanged.
      if(pair&&typeof handle?.dispose==='function'){
        const owner=streetOwnership,mounted=pair,dispose=handle.dispose;
        const preparation={def,id:def.id,quarter:def.quarter,parent:options.parent,pair,mount:pair.made,floors:handle.streetFloors,scopeCurrent,revoked:false,issued:false,receipt:null,task:null,committed:false};
        const revoke=()=>{
          preparation.revoked=true;preparation.receipt=null;preparation.committed=false;
          return owner.revokeMountedPair(mounted);
        };
        districtMountPreparations.set(handle,preparation);
        districtAdmissionRevokers.set(handle,revoke);
        handle.dispose=function(){revoke();return dispose.apply(this,arguments);};
      }
      // The builder may run more callbacks after attaching the street pair.
      // Do not publish the returned district handle if its owner has changed.
      if(pair&&(!scopeCurrent()))throw Error('NPC street mount scope changed');
      return handle;
    }catch(error){
      // Retire the returned district first if it exists; its disposal normally
      // retires the pair. Fall back to the exact pair if the builder or cleanup fails.
      if(pair)streetOwnership.revokeMountedPair(pair);
      try{handle?.dispose?.();}catch{}
      try{pair?.dispose?.();}catch{}
      throw error;
    }
  }
  // Bind successful preparation to the exact authenticated renderer mount.
  // This receipt records readiness/commit identity only; it grants no travel
  // generation and does not certify collision, physical ground or traffic.
  function streetPreparationScope(record,handle,def){
    return !!record&&!record.revoked&&districtHandle===handle&&room===def&&record.def===def&&
      def.area==='street'&&typeof record.id==='string'&&!!record.id&&def.id===record.id&&
      !!record.quarter&&def.quarter===record.quarter&&record.scopeCurrent()&&
      !!record.parent&&roomRoot===record.parent&&handle.streetPair===record.pair&&
      handle.quarter===record.quarter&&handle.streetFloors===record.floors&&
      record.pair.made===record.mount&&!!record.mount&&
      record.task?.signal?.aborted===false&&Array.isArray(engine.scenes)&&engine.scenes.includes(scene);
  }
  // Check membership of the exact builder-owned post-merge surfaces. This is
  // not a triangle/height probe, walkability, collision or traffic clearance.
  function streetPreparationFloors(record){
    const floors=record.floors;
    return Array.isArray(floors)&&Object.isFrozen(floors)&&floors.length>0&&
      new Set(floors).size===floors.length&&Array.isArray(scene.meshes)&&
      floors.every(m=>m.getScene()===scene&&m.isDisposed()===false&&
        m.isEnabled()===true&&scene.meshes.includes(m));
  }
  function streetPreparationScene(record){
    return record.parent.isDisposed()===false&&record.parent.getScene()===scene&&
      scene.isDisposed===false&&scene.getEngine()===engine;
  }
  function streetPreparationLive(record,handle,def){
    try{
      return streetPreparationScope(record,handle,def)&&streetPreparationScene(record)&&
        streetPreparationFloors(record)&&record.mount.isGateSourceDisposed()===false&&
        streetPreparationScope(record,handle,def)&&streetPreparationFloors(record)&&
        streetPreparationScene(record)&&streetPreparationScope(record,handle,def);
    }catch{return false;}
  }
  function captureStreetPreparation(handle,def,task){
    const record=districtMountPreparations.get(handle);
    if(!record||record.issued||record.revoked)return null;
    record.issued=true;record.task=task;
    if(!streetPreparationLive(record,handle,def))return null;
    const receipt=Object.freeze({});
    record.receipt=receipt;
    return receipt;
  }
  function commitStreetPreparation(def,receipt){
    const handle=districtHandle,record=districtMountPreparations.get(handle);
    if(!record||!receipt||record.receipt!==receipt)return false;
    // Consume before any callback; a reentrant or stale attempt cannot replay it.
    record.receipt=null;
    if(!streetPreparationLive(record,handle,def))return false;
    record.committed=true;
    return true;
  }
  // Assemble collision dependencies for a future explicit renderer staging.
  // Only the exact committed mount may resolve a fresh destination layout.
  // No player walking layout, point-only fallback or movement grant is used.
  function createStreetPrivateCollisionDependencies(record,handle,def){
    const api=root.VoidNpcDestination,create=api?.createDestinationCollision;
    const city=root.VoidNeoChinatown,layout=city?.layout;
    const Q=root.VoidQuarters,valid=Q?.valid,inQuarter=Q?.inQuarter,solids=Q?.solids;
    const explorer=root.VoidExplorer,point=explorer?.blocked,sweep=explorer?.blockedSegment;
    const from=record?.quarter,mountedScene=scene,mountedEngine=engine,mountedSession=typeof state==='undefined'?null:state;
    const user=root.VoidAccount?.user,account=user?.uid;
    let revoked=false;
    const same=()=>!!record?.committed&&record.quarter===from&&scene===mountedScene&&engine===mountedEngine&&
      state===mountedSession&&root.VoidAccount?.user===user&&user?.uid===account&&
      root.VoidNpcDestination===api&&api?.createDestinationCollision===create&&
      root.VoidNeoChinatown===city&&city?.layout===layout&&root.VoidQuarters===Q&&
      Q?.valid===valid&&Q?.inQuarter===inQuarter&&Q?.solids===solids&&
      root.VoidExplorer===explorer&&explorer?.blocked===point&&explorer?.blockedSegment===sweep;
    const current=()=>{
      if(revoked)return false;
      try{
        if(typeof account!=='string'||!account.trim()||!mountedSession||!from||
          ![create,layout,valid,inQuarter,solids,point,sweep].every(fn=>typeof fn==='function')||
          !same()||!streetPreparationLive(record,handle,def)||!same())revoked=true;
      }catch{revoked=true;}
      return !revoked;
    };
    if(!current())return null;
    // Recheck even after a denial or exception: a callback may invalidate the
    // owner while returning blocked, and later restoration must not revive it.
    const whileCurrent=fn=>{
      if(!current())return false;
      let accepted=false;
      try{accepted=fn()===true;}catch{}
      const stillCurrent=current();
      return stillCurrent&&accepted;
    };
    const layoutFor=q=>{
      if(q===from||!whileCurrent(()=>valid.call(Q,q)===q))return null;
      let result;
      return whileCurrent(()=>{result=layout.call(city,'street',q);return result?.area==='street'&&result.quarter===q;})?result:null;
    };
    const collision=(x,z,location)=>!whileCurrent(()=>point.call(explorer,x,z,location)===false);
    const segment=(a,b,location)=>!whileCurrent(()=>sweep.call(explorer,a,b,location)===false);
    try{
      const blocked=create.call(api,{Q,layoutFor,collision,sweep:segment});
      if(typeof blocked!=='function'||typeof blocked.segment!=='function'||
        typeof blocked.clearanceCurrent!=='function'||!current())return null;
      // The adapter also calls quarter topology providers during its final
      // resolution. Recheck the exact mount after the entire adapter call,
      // including clearance consumption, not just the layout/sweep callbacks.
      const guarded=(x,z,context)=>!whileCurrent(()=>blocked(x,z,context)===false);
      guarded.segment=(a,b,context)=>!whileCurrent(()=>blocked.segment(a,b,context)===false);
      guarded.clearanceCurrent=context=>whileCurrent(()=>blocked.clearanceCurrent(context)===true);
      return Object.freeze({blocked:Object.freeze(guarded)});
    }catch{return null;}
  }
  // Prepare optional static geometry dependencies for a future explicit
  // renderer staging request. Neither callback issues a travel generation.
  function createStreetPrivateGeometryDependencies(record,handle,def){
    const provider=root.VoidIndustrial,build=provider?.buildStaticDestination;
    const freightProvider=root.VoidNeoChinatown,buildFreight=freightProvider?.buildOldTownFreightGround,freightB=root.BABYLON;
    const mountedScene=scene,mountedEngine=engine,mountedSession=typeof state==='undefined'?null:state;
    const user=root.VoidAccount?.user,account=user?.uid,from=record?.quarter;
    const supported=q=>q==='industrial'||q==='industrial-rail';
    const freightLane='freight-entry:foot',freightLink='gate:'+freightLane;
    const freightRoute=s=>s?.from==='industrial'&&s.to==='oldtown'&&s.lane===freightLane&&s.link===freightLink;
    const freightReady=()=>typeof buildFreight==='function'&&!!freightB?.MeshBuilder;
    const freightSelections=new WeakSet(),freightBuilt=new WeakSet();
    let revoked=false;
    const same=()=>!!record?.committed&&record.quarter===from&&
      root.VoidIndustrial===provider&&provider?.buildStaticDestination===build&&
      (from!=='industrial'||(root.VoidNeoChinatown===freightProvider&&freightProvider?.buildOldTownFreightGround===buildFreight&&root.BABYLON===freightB))&&
      scene===mountedScene&&engine===mountedEngine&&state===mountedSession&&
      root.VoidAccount?.user===user&&user?.uid===account;
    const current=()=>{
      if(revoked)return false;
      try{
        if(typeof build!=='function'||typeof account!=='string'||!account.trim()||
           !mountedSession||typeof from!=='string'||!from.trim()||
           !same()||!streetPreparationLive(record,handle,def)||!same())revoked=true;
      }catch{revoked=true;}
      return !revoked;
    };
    if(!current())return null;
    function selectDestinationGeometry(scope){
      try{
        if(!current()||!Object.isFrozen(scope)||scope.sourceScene!==mountedScene||
           scope.account!==account||scope.session!==mountedSession||scope.from!==from||
           typeof scope.to!=='string'||!scope.to.trim()||scope.to===scope.from)return null;
        // Only the authored Industrial -> Old Town freight pedestrian approach
        // has private ground. Other Old Town routes retain gate-only behavior.
        if(from==='industrial'&&scope.to==='oldtown'&&(scope.lane===freightLane||scope.link===freightLink)){
          if(!freightRoute(scope)||!freightReady()||!current())return null;
          freightSelections.add(scope);return true;
        }
        const required=supported(scope.to);
        return current()?required:null;
      }catch{return null;}
    }
    function buildDestinationGeometry(context){
      const privateScene=context?.scene,parent=context?.parent,quarter=context?.quarter,scope=context?.scope;
      const freight=quarter==='oldtown';
      const selectedFreight=()=>freightRoute(scope)&&freightReady()&&freightSelections.has(scope)&&!freightBuilt.has(scope);
      const privateCurrent=()=>Object.isFrozen(context)&&(freight?selectedFreight():supported(quarter))&&
        !!privateScene&&privateScene!==mountedScene&&privateScene.isDisposed===false&&
        privateScene.getEngine?.()===mountedEngine&&Array.isArray(mountedEngine.scenes)&&
        mountedEngine.scenes.includes(mountedScene)&&!mountedEngine.scenes.includes(privateScene)&&
        parent?.getScene?.()===privateScene&&parent?.isDisposed?.()===false&&
        Array.isArray(privateScene.transformNodes)&&privateScene.transformNodes.includes(parent)&&
        mountedEngine.scenes.every(s=>Array.isArray(s.transformNodes)&&!s.transformNodes.includes(parent));
      if(!current()||!privateCurrent()||!current()||!privateCurrent())throw new TypeError('Invalid renderer private geometry scope');
      // Return the exact handle or propagate the builder error (including
      // retryCleanup). The controller owns rollback after allocation begins.
      if(freight){
        freightBuilt.add(scope);
        return buildFreight.call(freightProvider,Object.freeze({...context,B:freightB}));
      }
      return build.call(provider,context);
    }
    return Object.freeze({selectDestinationGeometry,buildDestinationGeometry});
  }
  // Read-only physical ground evidence for a canonical gate arrival in the
  // exact committed street mount. It does not grant movement authority or
  // attest actor ownership, collision clearance, traffic or a completed leg.
  function probeCommittedStreetArrivalGround(scope,point){
    const handle=districtHandle,def=room,record=districtMountPreparations.get(handle);
    const current=s=>s===scope&&record?.committed===true&&s?.to===record.quarter&&
      streetPreparationLive(record,handle,def)&&record.committed===true;
    try{
      if(!current(scope))return null;
      const target=Object.freeze({x:point?.x,z:point?.z});
      if(!Number.isFinite(target.x)||!Number.isFinite(target.z))return null;
      const ground=root.VoidNpcDestination?.createDestinationStreetArrivalGround?.({
        B:B(),Q:root.VoidQuarters,areas:root.VoidNPCAreas,escort:root.VoidNPCEscort,
        scope,streetScene:scene,street:handle,isCurrent:current
      });
      const y=ground?.({scope,point:target});
      return Number.isFinite(y)&&current(scope)?y:null;
    }catch{return null;}
  }
  // Read-only collision evidence at the canonical arrival point, evaluated
  // against the exact live walking layout (including current door state).
  // This is neither route-wide clearance, traffic reservation nor authority.
  function probeCommittedStreetArrivalCollision(scope,point){
    const handle=districtHandle,def=room,record=districtMountPreparations.get(handle);
    const current=()=>typeof walkingLocation!=='undefined'&&walkingLocation===def&&
      record?.committed===true&&scope?.to===record.quarter&&
      streetPreparationLive(record,handle,def)&&record.committed===true&&walkingLocation===def;
    try{
      if(!current())return false;
      const target=Object.freeze({x:point?.x,z:point?.z});
      const height=probeCommittedStreetArrivalGround(scope,target);
      if(!Number.isFinite(height)||!current())return false;
      const bounds=def.bounds,solids=def.solids;
      const shape=s=>s&&typeof s.id==='string'&&
        Array.isArray(s.position)&&s.position.length===3&&s.position.every(Number.isFinite)&&
        Array.isArray(s.size)&&s.size.length===3&&s.size.every(Number.isFinite)&&
        s.size[0]>0&&s.size[2]>0&&(s.open===undefined||typeof s.open==='boolean');
      if(!Array.isArray(bounds)||bounds.length!==2||!bounds.every(v=>Number.isFinite(v)&&v>0)||
         !Array.isArray(solids)||!solids.length||!solids.every(shape))return false;
      const limits=bounds.slice(),snapshot=solids.map(s=>({solid:s,id:s.id,position:s.position.slice(),size:s.size.slice(),open:s.open}));
      const layoutCurrent=()=>def.bounds===bounds&&def.solids===solids&&bounds.length===2&&
        bounds.every((v,i)=>v===limits[i])&&solids.length===snapshot.length&&
        snapshot.every((prior,i)=>{const s=solids[i];return s===prior.solid&&shape(s)&&
          s.id===prior.id&&s.open===prior.open&&s.position.every((v,j)=>v===prior.position[j])&&
          s.size.every((v,j)=>v===prior.size[j]);});
      if(!current()||!layoutCurrent())return false;
      // Use the same collision policy and live solid objects as player walking.
      // Do not substitute a freshly generated layout or ignore a blocking door.
      const explorer=root.VoidExplorer,collision=explorer?.blocked;
      if(typeof collision!=='function'||!current()||!layoutCurrent()||
        root.VoidExplorer!==explorer||explorer.blocked!==collision)return false;
      if(collision.call(explorer,target.x,target.z,def)!==false||!current()||!layoutCurrent()||
        root.VoidExplorer!==explorer||explorer.blocked!==collision)return false;
      // Collision callbacks can invalidate canonical route or physical floor evidence.
      // A replacement provider cannot inherit evidence measured by the old one.
      return probeCommittedStreetArrivalGround(scope,target)===height&&
        current()&&layoutCurrent()&&root.VoidExplorer===explorer&&
        explorer.blocked===collision&&walkingLocation===def;
    }catch{return false;}
  }
  // Read-only swept geometry for a bounded cursor segment on the exact
  // committed walking mount. This is not ground, traffic, route-plan,
  // actor-ownership or movement authorization. Ordinary travel stays off.
  function probeCommittedStreetSegmentCollision(scope,from,point){
    const handle=districtHandle,def=room,record=districtMountPreparations.get(handle);
    try{
      if(!scope||!Object.isFrozen(scope)||!from||!point||
         !Object.isFrozen(from)||!Object.isFrozen(point))return false;
      const Q=root.VoidQuarters,l=Q?.lane(scope.lane),g=l&&Q.gate(l.gate);
      const routeCurrent=()=>!!(l&&g&&root.VoidQuarters===Q&&Q.lane(scope.lane)===l&&
        Q.gate(l.gate)===g&&l.kind==='foot'&&!g.shut&&scope.from!==scope.to&&
        Q.valid(scope.from)&&Q.valid(scope.to)&&scope.link==='gate:'+l.key&&
        Q.endOf(g,scope.from)&&Q.beyond(g,scope.from)?.quarter===scope.to);
      const current=()=>typeof walkingLocation!=='undefined'&&walkingLocation===def&&
        record?.committed===true&&scope.to===record.quarter&&routeCurrent()&&
        streetPreparationLive(record,handle,def)&&record.committed===true&&
        walkingLocation===def&&routeCurrent()&&
        streetPreparationScope(record,handle,def)&&streetPreparationFloors(record)&&
        streetPreparationScope(record,handle,def)&&record.committed===true&&walkingLocation===def;
      const start=Object.freeze({x:from.x,z:from.z}),end=Object.freeze({x:point.x,z:point.z});
      if(![start.x,start.z,end.x,end.z].every(Number.isFinite)||
         Math.hypot(end.x-start.x,end.z-start.z)>.100001||!current())return false;
      const bounds=def.bounds,solids=def.solids;
      const shape=s=>s&&typeof s.id==='string'&&!!s.id&&
        Array.isArray(s.position)&&s.position.length===3&&s.position.every(Number.isFinite)&&
        Array.isArray(s.size)&&s.size.length===3&&s.size.every(Number.isFinite)&&
        s.size[0]>0&&s.size[2]>0&&(s.open===undefined||typeof s.open==='boolean');
      if(!Array.isArray(bounds)||bounds.length!==2||!bounds.every(v=>Number.isFinite(v)&&v>0)||
         !Array.isArray(solids)||!solids.length||!solids.every(shape))return false;
      const limits=bounds.slice(),snapshot=solids.map(s=>({solid:s,id:s.id,position:s.position.slice(),size:s.size.slice(),open:s.open}));
      const layoutCurrent=()=>def.bounds===bounds&&def.solids===solids&&bounds.length===2&&
        bounds.every((v,i)=>v===limits[i])&&solids.length===snapshot.length&&
        snapshot.every((prior,i)=>{const s=solids[i];return s===prior.solid&&shape(s)&&
          s.id===prior.id&&s.open===prior.open&&s.position.every((v,j)=>v===prior.position[j])&&
          s.size.every((v,j)=>v===prior.size[j]);});
      const explorer=root.VoidExplorer,sweep=explorer?.blockedSegment;
      if(typeof sweep!=='function'||!current()||!layoutCurrent())return false;
      return sweep(start,end,def)===false&&current()&&layoutCurrent()&&
        root.VoidExplorer===explorer&&explorer.blockedSegment===sweep&&walkingLocation===def;
    }catch{return false;}
  }
  async function prepareRoom(def, task) {
    if(!task)return VoidPreparation.run(t=>prepareRoom(def,t));
    if(def.kind==='station')return prepareStation(def,task);
    const kestrel=root.VoidKestrel?(VoidKestrel.register(VoidAssets,quality),VoidKestrel.definitions(quality)):{};
    await initialize(task);
    release();
    const b = B();
    roomRoot = new b.TransformNode('room', scene);
    room = def;
    camera.unfreezeProjectionMatrix();
    if(def.vesperBunker&&root.VoidVesper?.buildBunker){
      zoneHandle=root.VoidVesper.buildBunker({scene,parent:roomRoot,quality,def});
      await task.wait('area',()=>scene.whenReadyAsync(),def.id);
      diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;return;
    }
    if(def.kind==='workshop'){
      crowdLocation='vesper';root.VoidCrowd?.begin();const definitions={...(root.VoidCrowd?.models('vesper',quality)||{}),...(root.VoidVesper?.models(quality)||{}),...Object.fromEntries(Object.entries(VoidOpening.hooks).filter(([,d])=>d.src).map(([id,d])=>['opening:'+id,d]))};
      if(VoidAssets.models.ships.starter)definitions['ship:starter']=VoidAssets.models.ships.starter;
      await task.wait('assets',()=>VoidAssets.prepare(scene,definitions,task),'workshop models');
      openingHandle=VoidOpeningScene.build({scene,parent:roomRoot,quality,shadowLight:scene.getLightByName('sun'),characterModel,shipModel,state,camera});
      await task.wait('scene',()=>scene.whenReadyAsync(),'workshop');
      diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;return;
    }
    // Separate areas built by their own modules: the Corporate District (corporate.js, corporate-build.js), and the inside of Milked (milked-build.js). The handle is {tick(time,player), dispose()}.
    if((def.corporate&&root.VoidCorporate?.build)||(def.temple&&root.VoidTemple?.build)||(def.milked&&root.VoidMilked?.build)||(def.apartment&&root.VoidApartments?.build)){
      crowdLocation=def.id;root.VoidCrowd?.begin();
      zoneHandle=(def.corporate?root.VoidCorporate:def.temple?root.VoidTemple:def.apartment?root.VoidApartments:root.VoidMilked).build({scene,parent:roomRoot,quality,def,camera,characterModel,state:typeof state!=='undefined'?state:{}});
      await zoneHandle?.prepare?.(task);   // Milked: its people and their shaders, behind the check-in card (milked-build.js prepare; bounded, never throws)
      if(task.gateSpawn)await waitForGate(task,arrivalMeshes(task.gateSpawn),false);
      else if(def.apartment)await waitForGate(task,arrivalMeshes(def.spawn),false,def.name+' entrance');
      else await task.wait(def.corporate||def.temple?'area':'scene',()=>scene.whenReadyAsync(),def.id);
      diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;return;
    }
    if(def.district&&root.VoidNeoChinatown){
      crowdLocation='neochinatown';root.VoidCrowd?.begin();
      const definitions={...(root.VoidCrowd?.models('neochinatown',quality,def.area||'all',def.quarter||null)||{}),...(root.VoidIndustrial?.quarters[def.quarter]?{}:(VoidNeoChinatown.modelsFor?VoidNeoChinatown.modelsFor(def.area||'all',def.quarter):VoidNeoChinatown.models)||{}),...((typeof state!=='undefined'?state:{})?.story?.flags?.shipAccess!=='none'&&(def.area!=='street'||!def.quarter||def.quarter==='port')?kestrel:{})};
      const podEntry=def.area==='interior'&&typeof state!=='undefined'&&state.story?.flags?.podWakePending;
      const deferred=podEntry?Object.fromEntries(Object.entries(definitions).filter(([id])=>id.startsWith('crowd:')||id==='district:vending-neon')):{};
      for(const id of Object.keys(deferred))delete definitions[id];
      const request=podEntry?id=>{if(deferred[id])VoidAssets.requestModel(id,deferred[id],scene);}:null;
      await task.wait('assets',()=>VoidAssets.prepare(scene,definitions,task),'district models');
      districtHandle=buildDistrictWithStreetOwnership(def,{scene,parent:roomRoot,quality,characterModel,shipModel,request,kiosks:def.kiosks,state:typeof state!=='undefined'?state:{},area:def.area||'all',quarter:def.quarter||null,instance:(id,parent,only)=>VoidAssets.instance(id,parent,only)});landBoarding(def);
      const preparedDistrict=districtHandle;
      await districtHandle.prepare?.();   // NULL and the street's light slots, behind the loading screen (neochinatown.js prepare; bounded, never throws)
      if(task.checkpointExit&&def.area==='street'&&def.quarter==='oldtown'){
        // The player arrives between the closed doors. Distant scenery and NPC textures
        // can finish streaming while the player walks out of the checkpoint.
        const panels=districtHandle.doors.list.flatMap(door=>door.panels);
        await waitForGate(task,panels,true);
      }else if(task.gateLane){
        const doors=districtHandle.gates?.doors.list.filter(door=>door.lane===task.gateLane&&door.can)||[];
        await waitForGate(task,doors.flatMap(door=>door.parts.map(part=>part.mesh)),true);
      }else if(task.gateSpawn)await waitForGate(task,arrivalMeshes(task.gateSpawn),false);
      else if(task.streetArrival)await waitForStreet(task,task.streetArrival);
      else await task.wait('scene',()=>scene.whenReadyAsync(),'neochinatown');
      diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;
      return captureStreetPreparation(preparedDistrict,def,task);
    }
    if(def.planet&&root.VoidPlanets){crowdLocation=def.planet;root.VoidCrowd?.begin();
      const quayModels=root.VoidLowQuay?.models(def.planet,quality)||{};
      const definitions={...(root.VoidCrowd?.models(def.planet,quality)||{}),...quayModels,...kestrel};
      // The food court and both clubs use these actors on every visit. Leave other
      // optional scenery on its existing stream. Avoid two imports of a cast member.
      const arrivalModels=[];
      const cast=Object.entries(quayModels).filter(([key])=>key.startsWith('crowd:')||key==='quay-story:plugplay-nia');
      for(const [key] of cast)delete definitions[key];
      await task.wait('assets',()=>VoidAssets.prepare(scene,definitions,task),'crowd models');
      for(let i=0;i<cast.length;i+=4){
        task.check();
        arrivalModels.push(...await Promise.all(cast.slice(i,i+4).map(([key,model])=>root.VoidPreparation.prepareModel(key,model,scene,task))));
      }
      if(def.planet==='low-quay'){
        await root.VoidKikoBloom?.prepareArrival(scene,task);
        arrivalModels.push(await root.VoidCherryByte?.prepareArrival(scene,task));
        arrivalModels.push(await root.VoidLowQuayClub?.prepareArrival(scene,task));
        // The streamed court cast uses six PBR layouts, including transformed UVs. Prepare a real source
        // of each. A later proximity load takes ownership of the ready source.
        const samples=root.VoidLowQuayCourt.materialSamples,receiver=root.VoidLowQuay.receiver;
        arrivalModels.push(...await Promise.all(samples.map(src=>root.VoidPreparation.prepareModel(src,{src},scene,task))));
        const receiverFile=root.VoidMadeNPCs?.fileOf(receiver.model);
        if(receiverFile)arrivalModels.push(await root.VoidPreparation.prepareModel(receiver.id,{src:receiverFile},scene,task));
        for(const key of Object.keys(definitions))arrivalModels.push(VoidAssets.container(key));
      }
      planetHandle=VoidPlanets.build(def.planet,{scene,parent:roomRoot,quality,characterModel,shipModel,state:typeof state!=='undefined'?state:{}});landBoarding(def);
      await task.wait('scene',()=>scene.whenReadyAsync(),'homeworld');
      if(def.planet==='low-quay')await task.wait('area',()=>prepareQuayMaterials(task,arrivalModels),'Low Quay materials');
      diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;return;
    }
    // VR arcade simulations (vr-core.js): each experience builds its own world here.
    if(def.vr&&root.VoidVR){vrHandle=await root.VoidVR.buildWorld(def,{scene,parent:roomRoot,quality,task,camera,characterModel,assets:VoidAssets});
      await task.wait('scene',()=>scene.whenReadyAsync(),'vr');diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;return;}
    if(def.kind==='village-skirmish'){
      await task.wait('assets',()=>VoidAssets.prepare(scene,def.actorModels,task),'village teams');
      zoneHandle=await task.wait('scene',()=>root.VoidVillageArena.build(b,scene,roomRoot,def.soloYards),'Cinderwash Crossing');
      await task.wait('scene',()=>scene.whenReadyAsync(),'village arena');diagnostics.location=def.name;return;
    }
    if(def.kind==='derelict'){
      if(await root.VoidStationKit?.fetchAll(task)&&quality!=='low')await root.VoidStationKit.fetchProps('interior',task); // wall plating, crates and service gear (station-kit.js); optional
      await task.wait('assets',()=>VoidAssets.prepare(scene,{...kestrel,...def.actorModels},task),'derelict models');
      derelictHandle=VoidDerelictStation.build({scene,parent:roomRoot,quality,shipModel});
      await task.wait('scene',()=>scene.whenReadyAsync(),'derelict station');
      diagnostics.location=def.name;diagnostics.meshCount=scene.meshes.length;return;
    }
    crowdLocation=def.id;root.VoidCrowd?.begin();const definitions = {...def.actorModels,...(root.VoidCrowd?.models(def.id,quality)||{}),...Object.fromEntries((def.models || []).map(m => [m.id, m])),...(root.VoidVantor?.models(def,quality)||{})};
    const hullId=def.ship||'starter';const hullModel=hullId==='ship2'?'starter':hullId;if(VoidAssets.models.ships[hullModel])definitions['ship:'+hullModel]=VoidAssets.models.ships[hullModel];
    await task.wait('assets',()=>VoidAssets.prepare(scene, definitions,task),'room models');
    for (const defn of def.models || []) {
      const node = VoidAssets.instance(defn.id, roomRoot);
      node.position.set(...defn.position);
    }
    const concrete = material('concrete', def.color),
      dark = material('floor', '#222e33');
    box('floor', [def.bounds[0] * 2, .3, def.bounds[1] * 2], [0, -.15, 0], dark, roomRoot);
    for (const side of [-1, 1]) {
      box('side-wall', [.6, 9, def.bounds[1] * 2], [side * def.bounds[0], 4.5, 0], concrete, roomRoot);
      box('end-wall', [def.bounds[0] * 2, 9, .6], [0, 4.5, side * def.bounds[1]], concrete, roomRoot);
    }
    if (def.kind !== 'city') box('ceiling', [def.bounds[0] * 2, .3, def.bounds[1] * 2], [0, 10, 0], concrete, roomRoot);
    for (const s of def.solids)
      if (s.id !== 'ship') box(s.id, s.size, s.position, concrete, roomRoot);
    // Modest repeated industrial detail; shared materials, no shadow-map passes.
    for (let z = -def.bounds[1] + 4; z < def.bounds[1]; z += 8) {
      for (const side of [-1, 1]) {
        box('wall-rib', [.35, 8, .5], [side * (def.bounds[0] - .5), 4, z], material('rib', '#23333b'), roomRoot);
        box('service-panel', [.1, 1.3, 2], [side * (def.bounds[0] - .35), 2, z + 1.8], material('panel', '#566464'), roomRoot);
        if (def.kind !== 'city') box('ceiling-lamp', [2, .1, .4], [side * 7, 9.7, z], material('lamp', '#bdcab5', true), roomRoot);
      }
      if (def.kind !== 'city') box('ceiling-beam', [def.bounds[0] * 2, .5, .4], [0, 9.2, z], material('rib', '#23333b'), roomRoot);
    }
    if (def.kind === 'hangar')
      for (let i = 0; i < 6; i++) box('cargo-crate', [1.6, 1.4, 1.6], [10 + i % 2 * 1.7, .7 + Math.floor(i / 4) * 1.4, -15 + Math.floor(i / 2) % 2 * 1.7], material('crate', '#6a6653'), roomRoot);
    for (let z = -def.bounds[1] + 3; z < def.bounds[1]; z += 8) {
      for (const x of [-def.bounds[0] + 1, def.bounds[0] - 1]) box('strip', [.15, .12, 3], [x, .03, z], material('strip', '#9cbaac', true), roomRoot);
      box('floor-seam', [def.bounds[0] * 2, .012, .035], [0, .02, z], material('seam', '#0b181e'), roomRoot);
    }
    for (const item of def.interactions) {
      if (item.character) {
        const figure = box('npc-' + item.character, [.65, 1.25, .45], [(item.visualPosition||item.position)[0], .95, (item.visualPosition||item.position)[2]], material('coat', '#4d5a58'), roomRoot);
        figure.metadata = {
          placeholder: true,
          character: item.character
        };
        const head = b.MeshBuilder.CreateSphere('npc-head', {
          diameter: .38,
          segments: 8
        }, scene);
        head.position.set((item.visualPosition||item.position)[0], 1.75, (item.visualPosition||item.position)[2]);
        head.material = material('skin', '#ad8d73');
        head.parent = roomRoot;
      } else if (item.action !== 'board') box('terminal', [.65, 1.4, .35], [item.position[0], .7, item.position[2] + .4], material('terminal', '#466966'), roomRoot);
    }
    if (['hangar','city','underground'].includes(def.kind)) {
      const ship = shipModel(def.ship||'starter', 'friendly', roomRoot);
      ship.position.set(-7, 2, def.kind==='hangar'?-5:-24);
      ship.scaling.setAll(2);
      for (const x of [-9, -5]) box('landing-strut', [.25, 1.5, .3], [x, .75, -6], material('rib', '#23333b'), roomRoot);
    }
    if (def.kind === 'city') {
      characterModel('admin',roomRoot,[-2,0,39]);characterModel('iris',roomRoot,[2,0,39]);
      scene.clearColor = new b.Color4(.12, .15, .17, 1);
      for (let i = 0; i < 14; i++) box('distant-skyline', [8, 12 + i % 5 * 4, 9], [-65 + i * 10, 6 + i % 5 * 2, 65], material('skyline', '#354149'), roomRoot);
      box('entrance', [3, 3, .2], [0, 1.5, 31], material('door', '#182e32'), roomRoot);
    } else scene.clearColor = new b.Color4(.015, .022, .028, 1);
    for (const defn of def.signs) sign(defn, roomRoot);
    root.VoidVantor?.dress({scene,parent:roomRoot,def,quality,instance:(id,p)=>VoidAssets.instance(id,p)});
    await task.wait('scene',()=>scene.whenReadyAsync(),'room-'+def.id);
    diagnostics.location = def.name;
    diagnostics.meshCount = scene.meshes.length;
  }

  // Shared first-person Ward silhouette for the campaign and FPS simulations.
  function wardPistol(scene,parent,name){
    const b=B(),node=new b.TransformNode(name,scene),batches=new Map();
    node.parent=parent;
    function finish(label,hex,metallic,roughness){
      const mat=new b.PBRMaterial(name+'-'+label,scene);
      mat.albedoColor=b.Color3.FromHexString(hex);
      mat.metallic=metallic;
      mat.roughness=roughness;
      mat.emissiveColor=mat.albedoColor.scale(.10);
      batches.set(mat,[]);
      return mat;
    }
    const steel=finish('gunmetal','#555b5b',.62,.45),trim=finish('wear','#848889',.68,.48);
    const grip=finish('polymer','#292e2f',.08,.8),inset=finish('inset','#181d20',.25,.62);
    const amber=finish('sight','#b98e5b',.29,.47);
    const finishMaps=[];
    function textureFinish(surface,materials,strength){
      const url=suffix=>new URL('art/ward-'+surface+suffix+'.png',base).href;
      const color=new b.Texture(url(''),scene),normal=new b.Texture(url('-normal'),scene);
      normal.gammaSpace=false;
      normal.level=strength;
      finishMaps.push(color,normal);
      for(const mat of materials){mat.albedoTexture=color;mat.bumpTexture=normal;}
    }
    textureFinish('steel',[steel,trim],.52);
    textureFinish('grip',[grip],.7);
    function place(mesh,position,mat,pitch){
      mesh.position.set(...position);
      mesh.rotation.x=pitch;
      batches.get(mat).push(mesh);
    }
    const box=(label,[width,height,depth],at,mat,pitch=0)=>place(b.MeshBuilder.CreateBox(label,{width,height,depth},scene),at,mat,pitch);
    box('slide',[.064,.054,.27],[0,.011,.003],steel);
    box('slide-top',[.050,.010,.258],[0,.040,.005],steel);
    box('lower-frame',[.061,.024,.24],[0,-.027,-.012],trim);
    box('grip',[.053,.122,.068],[0,-.087,-.085],grip,.21);
    box('floorplate',[.056,.014,.074],[0,-.147,-.099],trim,.21);
    box('guard-sole',[.024,.010,.064],[0,-.077,-.022],steel);
    box('guard-front',[.023,.047,.010],[0,-.055,.011],steel,-.2);
    for(const [label,diameter,depth,z,mat] of [['collar',.035,.013,.140,trim],['recess',.022,.004,.148,inset]]){
      place(b.MeshBuilder.CreateCylinder(label,{diameter,height:depth,tessellation:14},scene),[0,.010,z],mat,Math.PI/2);
    }
    box('front-sight',[.012,.013,.014],[0,.050,.109],amber);
    for(const side of [-1,1]){
      box('rear-sight',[.013,.012,.021],[side*.019,.050,-.104],inset);
      for(let i=0;i<6;i++){
        box('slide-groove',[.0015,.028,.004],[side*.032,.008,-.078-i*.008],inset,.20);
        box('grip-texture',[.002,.004,.037],[side*.027,-.064-i*.010,-.081-i*.002],inset,.21);
      }
    }
    for(const [mat,meshes] of batches){
      const mesh=meshes.length===1?meshes[0]:b.Mesh.MergeMeshes(meshes,true,true);
      mesh.parent=node;
      mesh.material=mat;
      mesh.renderingGroupId=1;
      mesh.isPickable=false;
    }
    node.onDisposeObservable.addOnce(()=>{for(const mat of batches.keys())mat.dispose();for(const map of finishMaps)map.dispose();});
    return node;
  }
  let handGun=null;
  function handWeapon(drawn,aim,reloading){
    if(!camera||!scene)return;
    const headset=root.VoidHeadset?.immersive,view=headset?scene.activeCamera:camera;
    if(openingHandle&&!headset){handGun?.setEnabled(false);return;}
    if(handGun&&(handGun.isDisposed()||handGun.parent!==view)){handGun.dispose();handGun=null;}
    if(!handGun){if(!drawn)return;handGun=wardPistol(scene,view,'hand-ward-pistol');}
    handGun.setEnabled(drawn);handGun.position.set(aim?0:.21,reloading?-.40:aim?-.07:-.23,aim?.5:.55);handGun.rotation.set(reloading?.65:0,0,reloading?.4:0);
  }
  function clearRoom() {
    // Close admission before any shared room cleanup, which may throw or reenter.
    revokeStreetAdmission(districtHandle);
    root.VoidRelayScreens?.release();
    handGun?.dispose();handGun=null;
    roomRoot?.metadata?.art?.dispose?.();
    roomRoot?.metadata?.exterior?.metadata?.dispose?.();
    openingHandle?.dispose();openingHandle=null;root.VoidCrowd?.release();
    derelictHandle?.dispose();derelictHandle=null;zoneHandle?.dispose?.();zoneHandle=null;districtHandle?.dispose();districtHandle=null;sweepStreetOwnership(true);planetHandle?.dispose();planetHandle=null;vrHandle?.dispose?.();vrHandle=null;
    for (const s of signs) {
      s.texture.dispose();
      s.material.dispose();
    }
    signs = [];
    disposeNode(roomRoot);
    roomRoot = null;
    room = null;actors=[];waitingCrowd=[];stationActivity=null;lastActivityTime=null;
  }

  /* Crowd animation throttle (measured: 7-36 crowd animation groups cost 3-7 ms of CPU per frame in the District and the street, on figures that are mostly behind the player or
     out of view). Every 4th frame, a crowd figure that is farther than 4 m AND outside the camera view (2.5 m margin) has its animation paused (crowd.js setActive) and resumes the
     moment it is near or in view. Only animation evaluation stops; positions, activities and clip choices keep running, so nothing is ever out of place. Switchable for A/B tests. */
  let crowdThrottleOn = true;
  function crowdThrottle() {
    const view=root.VoidHeadset?.immersive?scene.activeCamera:camera;
    const planes = B().Frustum.GetPlanes(view.getTransformationMatrix()), cp = view.globalPosition;let paused = 0;
    for (const actor of actors) {
      const c = actor.crowd;if (!c?.setActive || actor.node.isDisposed?.() || !actor.node.isEnabled()) continue;
      const p = actor.node.getAbsolutePosition();let seen = !crowdThrottleOn || (p.x - cp.x) ** 2 + (p.z - cp.z) ** 2 < 16;
      if (!seen) {seen = true;for (const pl of planes) if (pl.normal.x * p.x + pl.normal.y * (p.y + 1) + pl.normal.z * p.z + pl.d < -2.5) {seen = false;break;}}
      c.setActive(seen);if (!seen) paused++;
    }
    diagnostics.crowdPaused = paused;
  }
  function renderRoom(player, width, height, time, allowed = () => true) {
    if (!roomRoot) return null;
    sweepStreetOwnership();
    cockpit?.setEnabled(false);
    const headset=root.VoidHeadset?.immersive;
    if(headset){
      root.VoidHeadset.positionCamera(player);
      openingHandle?.weapon(false,false,false);
      handWeapon(groundState.drawn,groundState.aim,!!groundState.reload);
    }else{
      resize(width, height);
      camera.unfreezeProjectionMatrix();
      camera.fov = openingHandle&&camera.metadata?.openingAim ? .8 : 1.05;
      camera.position.set(player.x, player.y, player.z);
      camera.upVector.set(0, 1, 0);
      camera.rotation.set(player.pitch, player.yaw, 0);
    }
    for (const s of signs) {
      s.mesh.setEnabled(!s.def.when || allowed(s.def.when));
      s.material.alpha = s.def.animation === 'flicker' ? .72 + Math.sin(time * 13) * .07 : s.def.animation === 'pulse' ? .8 + Math.sin(time) * .08 : .9;
      if (s.def.animation === 'rotate') s.mesh.rotation.y = time * .2;
    }
    const roomDt=lastRoomTime===null?0:Math.min(.1,Math.max(0,time-lastRoomTime));lastRoomTime=time;
    if(stationActivity){VoidStationActivities.step(stationActivity,lastActivityTime===null?0:Math.min(.1,Math.max(0,time-lastActivityTime)));lastActivityTime=time;}
    // Doors slide rather than snap. Inner doors open for crew walking through and close behind them, unless the player opened them.
    // The door list is gathered again only when the room or its number of meshes changes (it was gathered from every mesh in the room every frame: about 1,000 in NeoChinatown, none of them doors).
    if(doorCache.root!==roomRoot||doorCache.count!==scene.meshes.length){doorCache.root=roomRoot;doorCache.count=scene.meshes.length;doorCache.list=roomRoot.getChildMeshes().filter(m=>m.metadata?.stationDoor);}
    for(const mesh of doorCache.list){const d=mesh.metadata?.stationDoor;if(!d||mesh.isDisposed())continue;
      if(stationActivity&&d.id!=='crew-pressure-door'){const near=(x,z,m)=>Math.abs(x-d.position[0])<d.size[0]/2+m&&Math.abs(z-d.position[2])<d.size[2]/2+m,crew=stationActivity.actors.some(a=>near(a.x,a.z,1.6));
        if(crew&&!d.open){d.open=true;d.byCrew=true;}else if(!crew&&d.byCrew&&!near(player.x,player.z,1.2)){d.open=false;d.byCrew=false;}}
      const target=d.position[1]+(d.open?3.5:0);mesh.position.y+=(target-mesh.position.y)*(roomDt?Math.min(1,roomDt*5):1);}
    if(roomFrame++%4===0)crowdThrottle();
    for(const actor of actors){if(actor.crowd){const a=actor.activity;if(a){actor.node.position.set(a.x,0,a.z);actor.node.rotation.y=turnToward(actor.node.rotation.y,a.yaw,roomDt*6);actor.cup?.setEnabled(false);crewClip(actor,a,time);}else if(actor.ambient&&!actor.crowd.busy&&!actor.node.metadata?.life)vary(actor,actor.crowd,actor.base?.clip||VoidCrowd.clipFor(actor.node.metadata?.character||''),roomDt);continue;}if(actor.activity){const a=actor.activity,seated=a.state==='sit'||a.state==='drink';actor.node.position.set(a.x,seated?-.35:0,a.z);actor.node.rotation.y=a.yaw;actor.cup?.setEnabled(a.state==='drink'||a.state==='get-drink');for(const mesh of actor.node.getChildMeshes()){if(mesh.name==='arm')mesh.rotation.x=a.state==='walk'?Math.sin(time*5+a.id)*.25:a.state==='talk'?Math.sin(time*2+a.id)*.15:a.state==='drink'?-.9+Math.sin(time)*.15:a.gesture==='device'?-.65:0;if(mesh.name==='leg')mesh.rotation.x=seated?-1.15:a.state==='walk'?Math.sin(time*5+(mesh.position.x<0?Math.PI:0))*.3:0;if(mesh.name==='head')mesh.rotation.y=a.gesture==='look'?Math.sin(time)*.18:0;}continue;}if(openingHandle&&actor.node===openingHandle.mara)continue;
     const contact=actor.node.metadata?.contact;
     if(contact){
      const n=actor.node,p=n.getAbsolutePosition(),active=root.VoidNPCLook?.focused?.(n);
      const target=active?Math.atan2(player.x-p.x,player.z-p.z):contact.rest;
      n.rotation.y=turnToward(n.rotation.y,target-contact.offset,roomDt*(active?3.4:1.8));
      continue;
     }
     if(actor.traffic){actor.node.position.set((actor.lane%2?-1:1)*(25+actor.lane*8),5+actor.lane*2,((time*(5+actor.lane)+actor.lane*37)%140)-55);actor.node.rotation.y=0;}else{actor.node.rotation.y=Math.sin(time*.3+actor.base[0])*.13;if(actor.ambient)actor.node.position.z=actor.base[2]+Math.sin(time*.2+actor.base[0])*1.2;}}
    roomRoot.metadata?.arrays?.forEach((n,i)=>n.rotation.z=.14+Math.sin(time*.015+i*.2)*.08);
    const placed={x:player.x,y:player.y,z:player.z};
    openingHandle?.tick(time);zoneHandle?.tick?.(time,player);districtHandle?.tick(time,player);planetHandle?.tick(time);vrHandle?.tick?.(time);
    // A scene that carries the player this frame (the Low Quay shuttle sets walker from the moving train in its tick) gets the camera moved with them before
    // the frame is drawn: the camera was placed above, so it trailed by one frame's travel, which at speed or on a slow frame left it outside the car.
    if(player.x!==placed.x||player.y!==placed.y||player.z!==placed.z){camera.position.x+=player.x-placed.x;camera.position.y+=player.y-placed.y;camera.position.z+=player.z-placed.z;}
    scene.render();
    diagnostics.frames++;
    return headset?null:surface;
  }

  function qualitySet(value) {
    quality = presets[value] ? value : 'medium';
    lastWidth = 0;
    if (scene && camera) look.apply(scene, camera, quality);
    if (menuHandle?.scene?.activeCamera) look.apply(menuHandle.scene, menuHandle.scene.activeCamera, quality);
  }

  function release() {
    clearRoom();
    clearSpace();
    for (const m of Object.values(materials)) m.dispose(false, true);
    materials = {};
  }
  let menuHandle=null,menuPromise=null,menuTask=null,menuGeneration=0;
  function releaseMenu(){menuGeneration++;menuTask?.cancel();menuHandle?.dispose();menuHandle=null;diagnostics.menuReady=false;}
  function prepareMenu(){if(menuHandle)return Promise.resolve();if(menuPromise)return menuPromise;const generation=menuGeneration;
    menuPromise=VoidPreparation.run(async task=>{menuTask=task;await initialize(task);const next=await VoidMeridian.menu(engine,quality,task);if(generation!==menuGeneration){next.dispose();return;}menuHandle=next;diagnostics.menuReady=true;diagnostics.menuMeshes=next.scene.meshes.length;}).finally(()=>{menuTask=null;menuPromise=null;});return menuPromise;
  }
  function renderMenu(width,height,time,reduced){if(!menuHandle)return null;resize(width,height);menuHandle.render(time,width,height,reduced);return surface;}
  root.VoidBabylon = {prepareMenu,renderMenu,releaseMenu,get menuScene(){return menuHandle?.scene;},
    resizeViewport(width,height){if(engine&&!root.VoidHeadset?.immersive)resize(width,height);},
    initialize,
    handWeapon,
    wardPistol,
    prepareSpace,
    prepareRoom,
    commitStreetPreparation,
    probeCommittedStreetArrivalGround,
    probeCommittedStreetArrivalCollision,
    probeCommittedStreetSegmentCollision,
    revokeStreetAdmission:()=>revokeStreetAdmission(),
    renderFlight,
    renderRoom,
    release,
    crowdThrottle,setCrowdThrottle(on) { crowdThrottleOn = !!on; if (camera && scene) crowdThrottle(); },
    renderSize,
    setQuality: qualitySet,
    presets,
    diagnostics,
    get quality() {
      return quality;
    },
    requestPortShip(def){
      if(!districtHandle?.requestShip?.())return false;
      for(const solid of def.solids)if(solid.shipHull)solid.open=false;
      landBoarding(def);return true;
    },
    get opening(){return openingHandle;},get district(){return districtHandle;},get zone(){return zoneHandle;},
    get roomReady(){return !!roomRoot;},
    get scene() {
      return scene;
    }
  };
})(globalThis);
