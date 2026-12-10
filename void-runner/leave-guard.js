/* LEAVE GUARD (the owner, 10 Dec 2026: "I was crouching and trying to move forward, the window closed"). Crouch was C or Ctrl, forward is W, and Ctrl+W is the
   browser's own "close this tab" shortcut. Ctrl is no longer a crouch key (his decision the same day: "just C"); this stays for the hand that still reaches for it. A web page is not allowed to cancel it (unlike Ctrl+S, Ctrl+D, Ctrl+R, which the walking keys already swallow), so:
   - ON FOOT, WITH CTRL HELD: the browser is asked to confirm before the page goes away ("Leave site? Changes you made may not be saved"). CANCEL keeps the game.
     Only then: the menu's own exits, a reload from a button and closing the tab with the mouse are never questioned.
   - FULLSCREEN (Chrome / Edge): the keys W, T and N are taken for the game (Keyboard Lock), so Ctrl+W, Ctrl+T and Ctrl+N never reach the browser at all.
   Pure rule: shouldWarn (tests/leave-guard.test.cjs). */
(function(root){
 'use strict';
 const ON_FOOT=['walking','skirmish-fps'],LOCK_KEYS=['KeyW','KeyT','KeyN'];
 /* Ask before leaving? mode: the game's mode; ctrl: is Ctrl held right now. */
 const shouldWarn=({mode,ctrl})=>ctrl===true&&ON_FOOT.includes(mode);
 const pure={shouldWarn,ON_FOOT,LOCK_KEYS};
 if(typeof module!=='undefined'&&module.exports){module.exports=pure;return;}
 if(typeof document==='undefined')return;
 // Loaded before every other game script, so these listeners hear each key first (later ones stop events for the rest). Every key and mouse event says whether Ctrl is
 // down, so a key-up missed while another window had the keyboard corrects itself on the next mouse movement.
 let ctrl=false;const stats={warned:0,locked:false};
 const seen=e=>{ctrl=e.type==='keydown'&&(e.code==='ControlLeft'||e.code==='ControlRight')?true:e.type==='keyup'&&(e.code==='ControlLeft'||e.code==='ControlRight')?false:!!e.ctrlKey;};
 for(const t of ['keydown','keyup','mousemove','mousedown'])addEventListener(t,seen,{capture:true,passive:true});
 addEventListener('blur',()=>{ctrl=false;});document.addEventListener('visibilitychange',()=>{if(document.hidden)ctrl=false;});
 addEventListener('beforeunload',e=>{let m=null;try{m=typeof mode==='undefined'?null:mode;}catch{}
  if(!shouldWarn({mode:m,ctrl}))return;ctrl=false;stats.warned++;e.preventDefault();e.returnValue='';});   // the dialog swallows the key-up: start clean
 async function sync(){const k=root.navigator&&root.navigator.keyboard;if(!k||!k.lock)return;try{if(document.fullscreenElement){await k.lock(LOCK_KEYS);stats.locked=true;}else{k.unlock();stats.locked=false;}}catch{stats.locked=false;}}
 document.addEventListener('fullscreenchange',sync);
 root.VoidLeaveGuard={...pure,stats,get ctrlHeld(){return ctrl;}};
})(typeof globalThis!=='undefined'?globalThis:this);
