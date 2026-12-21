/* Immersive WebXR for campaign walking. VoidVR still owns the District's in-game VR sessions. */
(function(root) {
  'use strict';

  const xr = navigator.xr;
  if (!root.isSecureContext || !xr?.isSessionSupported) return;
  const sessionType = 'immersive-vr';
  const snapAngle = Math.PI / 6;
  let supported = false, helper, renderTarget, session, opening = false, immersive = false, closing = false;
  let rig, display, previousPose, eyeOffset, previousPlayer, previousButtons = {}, turnReady = false;
  let movement = { x: 0, z: 0 };
  let desktopCamera, desktopSize, previousRenderInBackground, resetSpace, resetListener;

  const button = $('walking-interact').cloneNode(false);
  button.id = 'enter-headset';
  button.type = 'button';
  button.textContent = 'Enter VR';
  button.hidden = true;
  // The interaction overlay can hide while the user is still free to enter XR.
  button.style.zIndex='9';
  document.body.append(button);

  function canWalk() {
    return mode === 'walking' && walker && VoidBabylon.roomReady &&
      VoidInputState.current.name === 'exploration' && !VoidLoading.graphicsLost;
  }

  function resetControls() {
    previousButtons = {};
    turnReady = false;
    movement = { x: 0, z: 0 };
    walkingKeys.clear();
    if (walker) walker.vx = walker.vz = 0;
    VoidInput.axes.moveX = VoidInput.axes.moveZ = 0;
    VoidInput.virtual.clear();
    groundState.aim = false;
  }

  function makeDisplay(scene, camera) {
    const B = root.BABYLON;
    const mesh = B.MeshBuilder.CreatePlane('headset-hud', { width: .98, height: .275 }, scene);
    mesh.parent = camera;
    mesh.position.set(0, -.13, 1.25);
    mesh.isPickable = false;
    mesh.renderingGroupId = 3;
    const texture = new B.DynamicTexture('headset-hud-texture', { width: 768, height: 216 }, scene, false);
    texture.hasAlpha = true;
    const material = new B.StandardMaterial('headset-hud-material', scene);
    material.disableLighting = true;
    material.fogEnabled = false;
    material.emissiveTexture = texture;
    material.opacityTexture = texture;
    material.disableDepthWrite = true;
    material.depthFunction = B.Constants.ALWAYS;
    material.backFaceCulling = false;
    mesh.material = material;
    let previous = '';
    return {
      draw() {
        const prompt = $('walking-interact').disabled ? '' :
          $('walking-interact').textContent.replace(/^\[[^\]]+\]\s*/, '');
        const ammo = $('fps-ammo-hud').hidden ? '' :
          $('ammo-magazine').textContent + ' / ' + $('ammo-reserve').textContent;
        const studio=root.VoidVR?.session?.world?.studio;
        const choice=studio?.headset?.choice,caption=studio&&document.querySelector('#vr-companion-line.show')?.innerText;
        const signature = JSON.stringify([prompt, ammo,choice,caption,!!studio]);
        if (signature === previous) return;
        previous = signature;
        const ctx = texture.getContext();
        ctx.clearRect(0, 0, 768, 216);
        ctx.fillStyle = '#d0ece7';
        ctx.fillRect(381, 3, 6, 6);
        ctx.fillStyle = '#08151be8';
        ctx.fillRect(12, 100, 744, 106);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#d0ece7';
        ctx.font = 'bold 29px monospace';
        if(choice){
          ctx.fillText(choice[0],384,130,700);
          ctx.font='23px monospace';
          ctx.fillText(choice[2]+'/'+choice[3]+' · '+choice[1],384,163,710);
          ctx.fillText('X / B · Browse   L Trigger · Choose',384,194,710);
        }else{
        ctx.fillText(caption || (prompt ? 'L TRIGGER · ' + prompt : ammo ? 'WARD  ' + ammo : 'L STICK · MOVE   R STICK · TURN'), 384, 142, 700);
        ctx.font = '22px monospace';
        ctx.fillText(studio?'L Trigger · Interact   A · Set controls   Y · Exit VR':'A Draw   B Reload   X Jump   R Trigger Fire   Y Exit VR', 384, 182, 710);
        }
        texture.update();
      },
      dispose() {
        mesh.dispose();
        material.dispose();
        texture.dispose();
      }
    };
  }

  function cleanup() {
    const engine = helper.camera.getScene().getEngine();
    immersive = closing = false;
    root.VoidVR?.session?.world?.studio?.headset?.close();
    session = null;
    engine.stopRenderLoop(frame);
    engine.renderEvenInBackground = previousRenderInBackground;
    // Babylon restores the canvas's layout size. The game's offscreen canvas
    // has no layout box, so restore its drawing buffer explicitly.
    engine.setSize(desktopSize.width, desktopSize.height);
    helper.camera.parent = null;
    for (const eye of helper.camera.rigCameras) eye.parent = null;
    helper.camera.getScene().activeCamera = desktopCamera;
    VoidBabylon.handWeapon(false);
    resetSpace?.removeEventListener('reset', resetListener);
    resetSpace = resetListener = null;
    display?.dispose();
    rig?.dispose();
    display = rig = previousPose = previousPlayer = null;
    resetControls();
    last = performance.now();
    VoidInputState.scan();
  }

  async function exit() {
    if (!session || closing) return;
    closing = true;
    resetControls();
    try {
      await session.end();
    } catch (error) {
      closing = false;
      console.warn('[VOID WebXR exit]', error);
    }
  }

  async function enter() {
    if (!canWalk() || !helper || opening || immersive) return;
    opening = true;
    button.disabled = true;
    const scene = VoidBabylon.scene, B = root.BABYLON, engine = scene.getEngine();
    desktopCamera = scene.activeCamera;
    const surface = engine.getRenderingCanvas();
    desktopSize = { width: surface.width, height: surface.height };
    const player = walker;
    try {
      renderTarget ??= helper.sessionManager.getWebXRRenderTarget();
      await helper.enterXRAsync(sessionType, 'local-floor', renderTarget);
      session = helper.sessionManager.session;
      previousRenderInBackground = engine.renderEvenInBackground;
      session.addEventListener('end', cleanup, { once: true });
      rig = new B.TransformNode('headset-origin', scene);
      helper.camera.parent = rig;
      helper.camera.minZ = .05;
      helper.camera.maxZ = desktopCamera.maxZ;
      resetSpace = helper.sessionManager.baseReferenceSpace;
      resetListener = () => { previousPose = null; };
      resetSpace.addEventListener('reset', resetListener);
      display = makeDisplay(scene, helper.camera);
      immersive = true;
      resetControls();
      if (document.pointerLockElement) document.exitPointerLock?.();
      VoidInputState.scan();
      last = performance.now();
      engine.renderEvenInBackground = true;
      engine.runRenderLoop(frame);
      if (walker !== player || !canWalk()) await exit();
    } catch (error) {
      if (session) await exit();
      else {
        if (helper.sessionManager.inXRSession) await helper.sessionManager.exitXRAsync();
        engine.setSize(desktopSize.width, desktopSize.height);
      }
      announce('VR could not start. Check the headset connection and try again.');
      console.warn('[VOID WebXR entry]', error);
    } finally {
      opening = false;
      button.disabled = false;
    }
  }

  function controllers() {
    let left, right;
    for (const source of session.inputSources) {
      if (source.gamepad?.mapping !== 'xr-standard') continue;
      if (source.handedness === 'left') left = source.gamepad;
      if (source.handedness === 'right') right = source.gamepad;
    }
    const held = (pad, index) => !!pad?.buttons[index]?.pressed;
    // Quest Touch uses the xr-standard layout with A/X and B/Y at indices 4 and 5.
    const buttons = {
      interact: held(left, 0), fire: held(right, 0), draw: held(right, 4),
      reload: held(right, 5), jump: held(left, 4), exit: held(left, 5)
    };
    const pressed = action => buttons[action] && previousButtons[action] === false;
    const actions = { interact: pressed('interact'), fire: pressed('fire'),
      draw: pressed('draw'), reload: pressed('reload'), jump: pressed('jump'), exit: pressed('exit') };
    previousButtons = buttons;
    const deadZone = (value, threshold) => Math.abs(value) <= threshold ? 0 :
      Math.sign(value) * (Math.abs(value) - threshold) / (1 - threshold);
    movement.x = deadZone(left?.axes[2] || 0, VoidInput.controller.leftDeadZone) * .55;
    movement.z = -deadZone(left?.axes[3] || 0, VoidInput.controller.leftDeadZone) * .55;
    if(root.VoidVR?.session?.world?.studio?.headset?.choice){movement.x=movement.z=0;return actions;}
    const turn = right?.axes[2] || 0;
    if (Math.abs(turn) < .25) turnReady = true;
    if (turnReady && Math.abs(turn) > .65) {
      turnReady = false;
      rig.rotation.y += Math.sign(turn) * snapAngle;
    }
    return actions;
  }

  function trackHead() {
    const camera = helper.camera, pose = camera.position;
    if (!previousPose || previousPlayer !== walker) {
      previousPose = pose.clone();
      previousPlayer = walker;
      eyeOffset = pose.y;
      rig.rotation.y = walker.yaw - camera.rotationQuaternion.toEulerAngles().y;
    }
    const dx = pose.x - previousPose.x, dz = pose.z - previousPose.z;
    if (Math.hypot(dx, dz) < .35) {
      const cos = Math.cos(rig.rotation.y), sin = Math.sin(rig.rotation.y);
      const x = walker.x + cos * dx + sin * dz, z = walker.z - sin * dx + cos * dz;
      if (!VoidExplorer.blocked(x, walker.z, walkingLocation)) walker.x = x;
      if (!VoidExplorer.blocked(walker.x, z, walkingLocation)) walker.z = z;
    }
    previousPose.copyFrom(pose);
    positionCamera(walker);
    const direction = camera.getForwardRay(1).direction;
    if (Math.hypot(direction.x, direction.z) > .05) walker.yaw = Math.atan2(direction.x, direction.z);
    walker.pitch = -Math.asin(Math.max(-1, Math.min(1, direction.y)));
  }

  function positionCamera(player) {
    const pose = helper.camera.position;
    const cos = Math.cos(rig.rotation.y), sin = Math.sin(rig.rotation.y);
    rig.position.set(player.x - cos * pose.x - sin * pose.z, player.y - eyeOffset,
      player.z + sin * pose.x - cos * pose.z);
    rig.computeWorldMatrix(true);
    helper.camera.getViewMatrix(true);
  }

  function frame() {
    if (!immersive || closing || !helper.sessionManager.inXRFrameLoop) return;
    try {
      if (!canWalk()) {
        exit();
        return;
      }
      if (session.visibilityState !== 'visible' || helper.camera.trackingState === 0) {
        resetControls();
        previousPose = null;
        last = helper.sessionManager.currentTimestamp;
        return;
      }
      const actions = controllers();
      if (actions.exit) {
        exit();
        return;
      }
      trackHead();
      runGameFrame(helper.sessionManager.currentTimestamp, () => {
        if (!canWalk()) return false;
        if(root.VoidVR?.session?.world?.studio?.headset?.handle(actions)){display.draw();return canWalk();}
        if (actions.draw) groundAction('draw');
        if (actions.reload) groundAction('reload');
        if (actions.jump) groundAction('jump');
        if (actions.fire) groundAction('fire');
        if (actions.interact) interactWalking();
        display.draw();
        return canWalk();
      });
      if (!canWalk()) exit();
    } catch (error) {
      announce('VR paused. You can re-enter from the game view.');
      console.warn('[VOID WebXR frame]', error);
      exit();
    }
  }

  root.VoidHeadset = {
    get immersive() { return immersive; },
    get supported() { return supported; },
    movement: () => movement,
    positionCamera,
    exit
  };
  button.addEventListener('click', enter);
  async function detect() {
    try { supported = await xr.isSessionSupported(sessionType); }
    catch { supported = false; }
  }
  xr.addEventListener('devicechange', detect);
  detect();
  // Prepare the helper before showing Enter VR. The click can then request the session
  // without waiting on renderer initialization and losing browser user activation.
  const updateGame = update;
  update = function(dt) {
    updateGame(dt);
    if (supported && !helper && VoidBabylon.roomReady && !opening) {
      opening = true;
      root.BABYLON.WebXRExperienceHelper.CreateAsync(VoidBabylon.scene).then(next => {
        helper = next;
        helper.camera.compensateOnFirstFrame = false;
        helper.camera.layerMask = VoidBabylon.scene.activeCamera.layerMask;
        helper.onInitialXRPoseSetObservable.add(camera => {
          camera.position.set(0, 0, 0);
          camera.rotationQuaternion.set(0, 0, 0, 1);
        });
      }).catch(error => {
        supported = false;
        console.warn('[VOID WebXR setup]', error);
      }).finally(() => { opening = false; });
    }
    const hideButton = !supported || !helper || immersive || !canWalk();
    if (button.hidden !== hideButton) button.hidden = hideButton;
  };
})(globalThis);
