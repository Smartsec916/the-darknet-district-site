/* Run with node tests/headset-browser.cjs. Uses real Babylon rendering and a simulated XR runtime. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

function installXR() {
  class RigidTransform {
    constructor(position = {}, orientation = {}) {
      this.position = { x: 0, y: 0, z: 0, ...position };
      this.orientation = { x: 0, y: 0, z: 0, w: 1, ...orientation };
    }
  }
  class ReferenceSpace extends EventTarget {
    getOffsetReferenceSpace() { return this; }
  }
  class Session extends EventTarget {
    constructor() {
      super();
      this.space = new ReferenceSpace();
      this.renderState = {};
      this.visibilityState = 'visible';
      this.inputSources = ['left', 'right'].map(handedness => ({
        handedness,
        gamepad: { mapping: 'xr-standard', axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 6 }, () => ({ pressed: false })) }
      }));
    }
    async requestReferenceSpace() { return this.space; }
    updateRenderState(update) { Object.assign(this.renderState, update); }
    requestAnimationFrame(callback) {
      return requestAnimationFrame(time => {
        if (this.ended) return;
        callback(time, { getViewerPose: () => {
          const { x, yaw } = window.testXR;
          const orientation = { y: Math.sin(yaw / 2), w: Math.cos(yaw / 2) };
          const transform = new RigidTransform({ x, y: 1.65 }, orientation);
          const projectionMatrix = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.0002, -1, 0, 0, -.2, 0]);
          const views = ['left', 'right'].map((eye, i) => ({
            eye, projectionMatrix, transform: new RigidTransform({ x: x + (i ? .03 : -.03), y: 1.65 }, orientation)
          }));
          return { transform, views };
        } });
      });
    }
    async end() {
      this.ended = true;
      this.removeLayer?.();
      this.dispatchEvent(new Event('end'));
    }
  }
  class Layer {
    constructor(session, gl) {
      this.framebufferWidth = 640;
      this.framebufferHeight = 320;
      this.framebuffer = gl.createFramebuffer();
      const color = gl.createTexture();
      const depth = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, color);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 640, 320, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 640, 320);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      session.removeLayer = () => {
        gl.deleteFramebuffer(this.framebuffer);
        gl.deleteRenderbuffer(depth);
        gl.deleteTexture(color);
      };
    }
    getViewport(view) { return { x: view.eye === 'left' ? 0 : 320, y: 0, width: 320, height: 320 }; }
  }
  const xr = new EventTarget();
  window.testXR = { x: 0, yaw: 0, supported: false, deny: false };
  xr.isSessionSupported = async mode => mode === 'immersive-vr' && testXR.supported;
  xr.requestSession = async () => {
    if (testXR.deny) throw new DOMException('Declined', 'NotAllowedError');
    return (testXR.session = new Session());
  };
  window.XRRigidTransform = RigidTransform;
  window.XRWebGLLayer = Layer;
  Object.defineProperty(navigator, 'xr', { value: xr });
  for (const type of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    Object.defineProperty(type.prototype, 'makeXRCompatible', { value: async () => {} });
  }
  localStorage.setItem('void-runner-graphics-v1', JSON.stringify({ quality: 'low' }));
}

async function main() {
  const root = path.resolve(__dirname, '..');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const server = http.createServer((request, reply) => {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (!file.startsWith(root + path.sep)) return reply.writeHead(404).end();
    fs.readFile(file, (err, content) => {
      if (err) return reply.writeHead(404).end();
      reply.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }).end(content);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    const args = ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
    browser = await chromium.launch({ args }).catch(() => chromium.launch({ args, channel: 'chrome' }));
    const page = await browser.newPage({ viewport: { width: 1000, height: 650 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(90000);
    const errors = [], frameErrors = [], xrWarnings = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', async message => {
      if (/\[VOID WebXR/.test(message.text())) xrWarnings.push(message.text());
      if (message.text().startsWith('[VOID frame]')) {
        frameErrors.push(message.text());
        console.error(await message.args()[1]?.evaluate(data => data.error?.stack));
      }
    });
    await page.route('https://**/*', route => route.abort());
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.addInitScript(installXR);
    await page.addInitScript(()=>localStorage.setItem('void-runner-graphics-v1',JSON.stringify({quality:'low'})));
    await page.goto('http://127.0.0.1:' + server.address().port + '/void-runner.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.VoidStartup?.started, null, { timeout: 90000 });
    console.log('Game started with immersive VR unavailable');
    await page.click('[data-action=menu-new]');
    const confirm = page.locator('[data-action=menu-new-confirm]');
    if (await confirm.count()) await confirm.click();
    await page.waitForSelector('#character-creator.on');
    await page.click('[data-cc=confirm]');
    await page.waitForFunction(() => mode === 'pod-waking' && !!walker, null, {timeout:150000});
    await page.waitForSelector('#pod-wake:not([hidden])');
    assert.equal(await page.locator('#enter-headset').isVisible(), false);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => mode === 'walking' && VoidBabylon.roomReady);
    if(await page.locator('#keymap .km-close').isVisible())await page.locator('#keymap .km-close').click();
    assert.equal(await page.locator('#enter-headset').isVisible(), false);
    console.log('Character confirmed and Sleeping Pod exited');

    await page.evaluate(() => {
      testXR.deny = true;
      testXR.supported = true;
      navigator.xr.dispatchEvent(new Event('devicechange'));
    });
    await page.waitForFunction(()=>VoidHeadset.supported);
    const button = page.locator('#enter-headset');
    await button.click({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('#notice').textContent.includes('VR could not start'));
    assert.equal(await page.evaluate(() => VoidHeadset.immersive), false);
    console.log('Declining headset permission returned to the walking view');
    await page.evaluate(() => { testXR.deny = false; });
    await button.click();
    await page.waitForFunction(() => {
      const camera = VoidBabylon.scene.activeCamera;
      return VoidHeadset.immersive && camera.rigCameras.length === 2 &&
        camera.rigCameras.every(eye => eye.outputRenderTarget) && VoidBabylon.scene.getMeshByName('headset-hud');
    });
    assert.equal(await page.evaluate(() => VoidInputState.current.pointerLock), false);
    const view = () => page.evaluate(() => {
      const camera = VoidBabylon.scene.activeCamera;
      return { yaw: walker.yaw, x: walker.x, z: walker.z, eye: camera.globalPosition.y };
    });
    const initial = await view();
    assert(initial.eye > 1 && initial.eye < 2.5, 'XR eye height: ' + initial.eye);
    await page.evaluate(() => { testXR.yaw = .25; });
    await page.waitForFunction(yaw => Math.abs(walker.yaw - yaw) > .2, initial.yaw);
    const headTurn = await view();
    await page.evaluate(() => { testXR.session.inputSources[1].gamepad.axes[2] = .9; });
    await page.waitForFunction(yaw => Math.abs(walker.yaw - yaw) > .5, headTurn.yaw);
    const snap = await view();
    await page.waitForTimeout(200);
    assert(Math.abs((await view()).yaw - snap.yaw) < .02, 'held right stick snaps once');
    await page.evaluate(() => {
      testXR.session.inputSources[1].gamepad.axes[2] = 0;
      testXR.session.inputSources[0].gamepad.axes[3] = -.9;
    });
    await page.waitForFunction(({ x, z }) => Math.hypot(walker.x - x, walker.z - z) > .12, snap);
    await page.evaluate(() => {
      testXR.session.inputSources[0].gamepad.axes[3] = 0;
      testXR.session.inputSources[0].gamepad.buttons[5].pressed = true;
    });
    await page.waitForFunction(() => !VoidHeadset.immersive && VoidBabylon.scene.activeCamera.name === 'presentation-camera');
    assert.equal(await page.evaluate(() => VoidBabylon.scene.getMeshByName('headset-hud')), null);
    console.log('Stereo targets, head tracking, movement, snap turning and Y exit passed');

    await button.click({ timeout: 30000 });
    await page.waitForFunction(() => VoidHeadset.immersive && VoidBabylon.scene.activeCamera.rigCameras.length === 2);
    await page.evaluate(() => {
      VoidInteractions.register('headset-test-menu', openGameMenu);
      walkingLocation.interactions.unshift({
        action: 'headset-test-menu', label: 'TEST MENU', position: [walker.x, walker.y, walker.z], range: 1
      });
    });
    await page.waitForFunction(() => walkTarget?.action === 'headset-test-menu');
    await page.evaluate(() => { testXR.session.inputSources[0].gamepad.buttons[0].pressed = true; });
    await page.waitForFunction(() => !VoidHeadset.immersive && mode === 'menu');
    assert.deepEqual(errors, []);
    assert.deepEqual(frameErrors, []);
    assert.equal(xrWarnings.length, 1, xrWarnings.join('\n'));
    assert.match(xrWarnings[0], /WebXR entry.*Declined/);
    console.log('Second session returned to the browser on opening the game menu');
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
