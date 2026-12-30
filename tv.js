/* ══ LEHOCKY GYM: Fire TV. Loaded in the head so the page is laid out for a TV from the first frame ══
   Fire TV's browser (Silk) can report a window under 520px tall, which would look like a phone on its
   side. It also keeps most of the remote for its own pointer: Play/Pause is the one button a page may
   get, so that button runs the whole workout. */
(function(){
"use strict";
var ua=navigator.userAgent,root=document.documentElement,dev={};
try{dev=JSON.parse(localStorage.getItem('lehocky_device'))||{};}catch(e){}
var guess=/\bAFT[A-Z0-9]+\b/.test(ua)||(/\bSilk\//.test(ua)&&!navigator.maxTouchPoints)||!!window.keyBridge;
var on=dev.tv===undefined?guess:!!dev.tv;
var TV=window.TV={on:on,guess:guess};
function fit(){root.style.setProperty('--fit',((window.Show?Show.setting('fit'):dev.fit)||100)/100);}
if(on){
  root.classList.add('tv');fit();
  var v=document.querySelector('meta[name=viewport]');if(v)v.setAttribute('content','width=1920');      // same layout as a 1080p TV
}
TV.fit=function(p){Show.setting('fit',p);fit();window.dispatchEvent(new Event('resize'));};

// ── The buttons are on screen before the scripts behind them have arrived. A press in between waits for them ──
var ready=false,early=null;
['click','change'].forEach(function(n){document.addEventListener(n,function(e){
  if(ready||e.target.closest('a[href]'))return;
  early=[e.target,n];e.preventDefault();e.stopImmediatePropagation();
},true);});
document.addEventListener('DOMContentLoaded',function(){
  ready=true;
  if(early)setTimeout(function(){if(early[0].isConnected)early[0].dispatchEvent(new MouseEvent(early[1],{bubbles:true,cancelable:true}));},0);
});

document.addEventListener('DOMContentLoaded',function(){
  // ── Back closes what is open instead of leaving the page ──
  var armed=false,ignore=0,gone=0,OPEN='.sheet-wrap,.stage:not(.play),.settings-drawer.open,.weight-modal.open';
  function top(){return document.querySelector(OPEN);}
  function check(){
    if(top()){if(!armed){armed=true;history.pushState({gym:1},'');}}
    else if(armed){clearTimeout(gone);gone=setTimeout(function(){if(armed&&!top()){armed=false;ignore++;history.back();}},60);}      // unless something else opens right behind it
  }
  function close(back){
    var s=document.querySelector('.stage:not(.play)');
    if(s){if(window.Show&&Show.busy())Show.stop(back);else s.click();}
    else if(document.querySelector('.sheet-wrap'))(window.Log||Who).closeSheet();
    else if(document.querySelector('.weight-modal.open'))closeWeight();
    else if(document.querySelector('.settings-drawer.open'))closeSettings();
  }
  if(window.MutationObserver&&history.pushState){
    history.scrollRestoration='manual';
    var mo=new MutationObserver(check);mo.observe(document.body,{childList:true});
    document.querySelectorAll('.settings-drawer,.weight-modal').forEach(function(e){mo.observe(e,{attributes:true,attributeFilter:['class']});});
    window.addEventListener('popstate',function(){if(ignore){ignore--;return;}if(armed){armed=false;close(true);}});
  }

  // ── Play/Pause runs the workout ──
  var wait=0;
  function plan(){return window.Start&&window.Log;}
  function resting(){return document.getElementById('timerFormatBadge').textContent==='Rest';}
  function rounds(){return timerRunning&&!resting()&&(timerFormat==='rft'||timerFormat==='amrap');}
  function lifting(){return document.querySelector('.page').classList.contains('timer-sm')&&!!document.querySelector('[data-rest]');}
  function once(){
    if(timerRunning){if(resting())timerReset();else if(timerFormat==='fortime')timerStop();else timerPause();}      // for time: stopping is what saves the result
    else if(lifting()&&!(resting()&&timerSecs>0)){var r=Show.setting('rest')||90,b=document.querySelector('[data-rest="'+r+'"]')||document.querySelector('[data-rest]');b.click();}
    else timerStart();
  }
  function next(){
    if(rounds()){addRound();return;}
    var t=document.querySelector('#workoutPanel .ex-row.next .ex-tick')||document.querySelector('#workoutPanel .ex-row[data-key]:not(.done) .ex-tick');
    if(t)t.click();else if(document.getElementById('doneBtn')&&window.toggleWorkoutDone&&!/completed/.test(document.getElementById('doneBtn').className))toggleWorkoutDone();
  }
  TV.press=function(){
    if(document.querySelector('.stage')){close();return;}
    if(!plan()||document.querySelector('.sheet-wrap,.settings-drawer.open,.weight-modal.open'))return;
    if(Start.ready()){Start.begin();return;}
    if(!document.querySelector('#workoutPanel .ex-row'))return;
    if(wait){clearTimeout(wait);wait=0;next();}
    else wait=setTimeout(function(){wait=0;once();},340);
  };
  TV.next=next;
  document.addEventListener('keydown',function(e){
    if(!on)return;
    var k=e.key,c=e.keyCode,play=/^Media(PlayPause|Play|Pause)$/.test(k)||c===179||c===415,fwd=/^Media(TrackNext|FastForward)$/.test(k)||c===176||c===417;
    if(!play&&!fwd)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(window.Start&&Start.poke)Start.poke();
    if(play)TV.press();else if(plan()&&!top())next();
  },true);
  document.querySelectorAll('[data-rest]').forEach(function(b){b.addEventListener('click',function(){if(window.Show)Show.setting('rest',+b.dataset.rest);});});

  // ── Workout text grows until today's list fills the screen ──
  var list=document.getElementById('workoutPanel');
  function fits(){
    return [list].concat([].slice.call(list.querySelectorAll('.sec,.cols,.ex-list,.metcon-box'))).every(function(e){return e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2;})&&
      [].every.call(list.querySelectorAll('.ex-row,.mc-item'),function(e){return e.scrollHeight<=e.clientHeight+3;});
  }
  var size='',big=1.5;
  function grow(){
    if(!list.clientHeight)return;
    var k=[state.week,state.day,list.clientWidth,list.clientHeight].join();
    if(k!==size){size=k;big=1.5;}                             // same day, same room: start from what fitted before
    for(;big>1.001;big-=.05){list.style.setProperty('--tx',big.toFixed(2));if(fits())return;}
    big=1;list.style.setProperty('--tx',1);
  }
  if(on&&plan()&&list){
    var grown=0,soon=function(){cancelAnimationFrame(grown);grown=requestAnimationFrame(grow);};
    new MutationObserver(soon).observe(list,{childList:true});
    if(window.ResizeObserver)new ResizeObserver(soon).observe(list);
    if(document.fonts)document.fonts.ready.then(function(){size='';grow();});
    grow();
    TV.grow=grow;
  }

  // ── Say what the button does right now ──
  var panel=document.getElementById('timerPanel');
  if(on&&plan()&&panel){
    var hint=document.createElement('p');hint.className='tv-hint';panel.appendChild(hint);
    setInterval(function(){
      var t='';
      if(Start.ready())t='starts the workout';
      else if(!document.querySelector('#workoutPanel .ex-row'))t='';
      else if(rounds())t='pauses. Twice marks a round';
      else if(timerRunning)t=resting()?'skips the rest':timerFormat==='fortime'?'stops the clock and saves your time':'pauses the clock';
      else t=(lifting()?'starts a rest':'starts the clock')+(document.querySelector('#workoutPanel .ex-row[data-key]:not(.done)')?'. Twice checks off the next one':'');
      t=t&&'Play/Pause on the remote '+t;
      if(hint.textContent!==t)hint.textContent=t;
    },500);
  }

  // ── Fill the screen and keep it on while a workout is going ──
  var lock=null,film=null;
  TV.full=function(){
    var r=root.requestFullscreen||root.webkitRequestFullscreen;
    if(!r||document.fullscreenElement)return;
    try{var p=r.call(root,{navigationUI:'hide'});if(p&&p.catch)p.catch(function(){});}catch(e){}
  };
  function wanted(){
    if(document.hidden||!window.Start)return false;
    if(document.querySelector('.stage.tunnel'))return true;
    // A workout nobody ended must not keep the screen on all day
    var q=Start.quiet()/60000;
    return Start.running()&&(q<(on?60:20)||window.timerRunning&&q<180)||!!document.querySelector('.stage.idle')&&q<45;
  }
  function reel(){                                          // no wake lock here: a tiny silent film does the same job
    if(film)return;
    film=document.createElement('video');film.src='sound/still.mp4';film.loop=true;film.playsInline=true;film.className='vh';film.setAttribute('aria-hidden','true');
    document.body.appendChild(film);var p=film.play();if(p)p.catch(function(){film.muted=true;film.play().catch(function(){});});
  }
  function awake(){
    var w=wanted();
    if(w&&!lock){
      if(!navigator.wakeLock){if(on)reel();return;}
      lock='asking';navigator.wakeLock.request('screen').then(function(l){lock=l;l.addEventListener('release',function(){lock=null;});},function(){lock=null;if(on)reel();});
    }else if(!w){
      if(lock&&lock.release){lock.release();lock=null;}
      if(film){film.remove();film=null;}
    }
  }
  setInterval(awake,4000);
  document.addEventListener('gym:start',function(){if(on&&Show.setting('full')!==0)TV.full();setTimeout(awake,300);});
  document.addEventListener('gym:tunnel',awake);document.addEventListener('gym:end',awake);
});

// ── Opens fast, and opens with no internet ──
if('serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});
})();
