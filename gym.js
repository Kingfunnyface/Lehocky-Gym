/* ══ LEHOCKY GYM: tide timer, opening and finish. Shared by all three plans ══
   Loaded after each page's own script and only uses what that script already exposes. */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var crestSVG=Crest.svg;
var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;

// ── Crest in the header: the ring closes as today's work gets done. Shield, moon and water stay whole ──
var btn=$('crestBtn'),small=Crest.header(btn);
function todayPct(){var p=document.querySelector('#workoutPanel .prog-pct');return p?parseInt(p.textContent,10)||0:0;}
function syncRing(){
  var p=todayPct(),any=!!document.querySelector('#workoutPanel .prog-pct');Crest.ring(small,any?p:100);
  btn.setAttribute('aria-label','Lehocky Gym. '+(document.querySelector('#workoutPanel .prog-pct')?'Today is '+p+'% done. ':'')+'Play the logo animation');
}
new MutationObserver(syncRing).observe($('workoutPanel'),{childList:true,subtree:true});
syncRing();

// ── Opening ──
function playOpening(){
  if(document.querySelector('.stage'))return;
  var st=document.createElement('div'),box=document.createElement('div'),tag=document.createElement('div'),timer,gone=false;
  st.className='stage play';box.className='stage-crest';tag.className='stage-tag';
  tag.innerHTML='<span>Built.</span> <span>Through.</span> <span>Joy.</span>';
  box.appendChild(crestSVG(calm?'':'build'));st.appendChild(box);st.appendChild(tag);document.body.appendChild(st);Crest.shimmer(st,box);
  function leave(){
    if(gone)return;gone=true;clearTimeout(timer);document.removeEventListener('keydown',key,true);
    var a=box.getBoundingClientRect(),b=btn.getBoundingClientRect();
    st.classList.remove('play');box.firstChild.classList.remove('build');st.classList.add('leaving');btn.style.visibility='hidden';
    box.style.transform='translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale('+b.width/a.width+')';
    setTimeout(function(){btn.style.visibility='';st.remove();},calm?0:700);
  }
  function key(e){e.preventDefault();e.stopPropagation();leave();}
  st.addEventListener('click',leave);document.addEventListener('keydown',key,true);
  timer=setTimeout(leave,calm?1200:5400);
}
btn.addEventListener('click',playOpening);
// Once a day on each device, across all three plans. Not when the phone has just sent the TV into a workout
try{
  var day=new Date().toDateString();
  if(!/^#(go|tunnel)-/.test(location.hash)&&localStorage.getItem('lehocky_opening')!==day){localStorage.setItem('lehocky_opening',day);playOpening();}
}catch(e){}

// ── Finish: the ring closes to exactly what got done ──
var lastQuote=-1,finishRAF=0;
window.triggerEndWorkout=function(){
  if(document.querySelector('.stage'))return;
  var pct=todayPct(),rows=document.querySelector('#workoutPanel .prog-lbl'),q;
  do{q=Math.floor(Math.random()*CELEB_QUOTES.length);}while(q===lastQuote);
  lastQuote=q;
  var st=document.createElement('div');
  st.className='stage finish';st.setAttribute('role','dialog');st.setAttribute('aria-modal','true');st.setAttribute('aria-label','Workout finished');
  st.innerHTML='<canvas></canvas><div class="stage-crest"></div><h2>Lehocky strong</h2>'+(rows&&/\d/.test(rows.textContent)?'<p class="tally"></p>':'')+'<p class="quote"></p><button type="button">Close</button>';
  st.querySelector('.quote').textContent=CELEB_QUOTES[q];
  if(st.querySelector('.tally'))st.querySelector('.tally').textContent=rows.textContent;
  var c=crestSVG();st.querySelector('.stage-crest').appendChild(c);document.body.appendChild(st);
  Crest.ring(c,0);if(pct>=100)st.querySelector('.stage-crest').classList.add('full');
  setTimeout(function(){Crest.ring(c,pct);},350);
  if(!calm)spray(st.querySelector('canvas'));
  var back=document.activeElement;
  function close(){cancelAnimationFrame(finishRAF);document.removeEventListener('keydown',key,true);st.remove();if(back&&back.focus)back.focus();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}else if(e.key==='Tab')e.preventDefault();}
  st.addEventListener('click',close);document.addEventListener('keydown',key,true);
  st.querySelector('button').focus({preventScroll:true});
};
// Spray thrown up from the waterline, in the crest's three colours
function spray(cv){
  var W=cv.width=innerWidth,H=cv.height=innerHeight,x=cv.getContext('2d'),t0=performance.now(),last=t0,ps=[],cols=['#f5f0e1','#8fd3b0','#6cc0c4'],fired=false;
  function add(n,pow){for(var i=0;i<n;i++){var a=-Math.PI/2+(Math.random()-.5)*1.9,v=pow*(.35+Math.random()*.65)*H;
    ps.push({x:W/2+(Math.random()-.5)*W*.18,y:H*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:(1.5+Math.random()*4)*H/1080,l:1.4+Math.random()*1.6,a:0,c:cols[Math.floor(Math.random()*cols.length)]});}}
  (function step(now){
    var dt=Math.min(.05,(now-last)/1000);last=now;
    if(!fired&&now-t0>1100){fired=true;add(window.TV&&TV.on?110:220,1.15);}
    x.clearRect(0,0,W,H);
    ps=ps.filter(function(p){return p.a<p.l;});
    ps.forEach(function(p){p.a+=dt;p.vy+=H*.95*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=Math.max(0,1-p.a/p.l);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();});
    if(!fired||ps.length)finishRAF=requestAnimationFrame(step);
  })(t0);
}

// ── Tide: the water level is the time gone ──
var panel=$('timerPanel'),big=$('timerBig'),mini=$('miniTimer'),level=-1,wake=null;
function readTide(){
  var l=0,total=0;
  if(big.textContent==='DONE')l=1;
  else if(timerFormat==='tabata'){total=timerTabataWork?timerTabataWorkSecs:timerTabataRestSecs;l=(total-timerSecs)/total;}
  else if(timerFormat==='rft')l=timerRftRounds/timerRftTarget;
  else if(timerFormat==='fortime')l=timerSecs/1200;
  else if(timerTotalSecs)l=(timerTotalSecs-timerSecs)/timerTotalSecs;
  if(window.Ghost){var gh=Ghost.level();if(gh!==null)l=gh||.0001;}               // a race: the water is the ghost
  // at rest the water sits calm at mid-height; it draws back when the clock starts, then rises
  l=!timerRunning&&l===0?.4:.1+.9*Math.min(1,Math.max(0,l));
  if(l!==level){level=l;panel.style.setProperty('--level',l.toFixed(4));}
  var work=timerRunning&&timerFormat==='tabata'&&timerTabataWork;
  panel.classList.toggle('go',!!timerRunning);panel.classList.toggle('work',work);
  big.classList.toggle('last',!!timerRunning&&timerDir==='down'&&timerSecs<=10);
  mini.classList.toggle('on',!!timerRunning&&!panelInView);mini.classList.toggle('work',work);
  $('miniTime').textContent=big.textContent;
  keepAwake(!!timerRunning);
}
// Phone: a small timer stays on screen while the big one is scrolled away
var panelInView=true;
if(window.IntersectionObserver)new IntersectionObserver(function(e){panelInView=e[0].isIntersecting;readTide();},{threshold:0}).observe(big);
$('miniTime').addEventListener('click',function(){panel.scrollIntoView({behavior:calm?'auto':'smooth'});});
$('miniStop').addEventListener('click',function(){if(timerFormat==='fortime')timerStop();else timerPause();readTide();});
// Keep the screen on while the clock runs, where the browser allows it
function keepAwake(want){
  if(!navigator.wakeLock||document.visibilityState!=='visible')return;
  if(want&&!wake){wake='asking';navigator.wakeLock.request('screen').then(function(w){wake=w;w.addEventListener('release',function(){wake=null;});},function(){wake='refused';});}
  else if(!want&&wake){if(wake.release)wake.release();wake=null;}
}
// ── Timer size: small while you lift, full size when the clock is the workout ──
var page=document.querySelector('.page'),sizeBtn=$('sizeBtn'),choice=null,choiceDay='';
function wantsSmall(){
  var day=state.week+'-'+state.day;
  if(choice!==null&&choiceDay===day)return choice;
  if(page.classList.contains('page--hyrox'))return false;
  var rows=document.querySelectorAll('#workoutPanel .ex-row[data-key]');
  if(!rows.length)return true;                                                  // rest day
  if(document.querySelector('#workoutPanel .ex-list.cardio'))return false;      // zone 2 and intervals
  if(page.classList.contains('page--garage'))return true;
  // Lifting: small through the lifts, then full size for the finisher
  if(timerRunning&&!before)return false;
  return !!document.querySelector('#workoutPanel .ex-row[data-key]:not(.done)');
}
function sizeTimer(){
  var small=wantsSmall();
  if(page.classList.contains('timer-sm')===small&&sizeBtn.textContent)return;
  page.classList.toggle('timer-sm',small);
  sizeBtn.textContent=small?'Bigger timer':'Smaller timer';
  if(page.classList.contains('page--hyrox'))setTimeout(function(){window.dispatchEvent(new Event('resize'));},calm?0:450);
}
sizeBtn.addEventListener('click',function(){choice=!wantsSmall();choiceDay=state.week+'-'+state.day;sizeTimer();});
new MutationObserver(sizeTimer).observe($('workoutPanel'),{childList:true});
setInterval(function(){readTide();sizeTimer();},200);readTide();

sizeTimer();

// ── Rest buttons: straight into a rest countdown, then the day's own timer comes back ──
var before=null;
function restoreTimer(){
  if(!before)return;
  var b=before;before=null;$('cfgFormat').value=b.fmt;$('cfgMins').value=b.mins;updateTimerConfig();
}
var baseReset=window.timerReset;
window.timerReset=function(){if(before&&!restarting){restoreTimer();return;}baseReset.apply(this,arguments);};
var restarting=false,baseConfig=window.updateTimerConfig;
// Choosing another format, or another day, wins over the timer saved before a rest
window.updateTimerConfig=function(){if(!restarting)before=null;baseConfig.apply(this,arguments);};
function startRest(secs){
  restarting=true;
  var b=before||{fmt:$('cfgFormat').value,mins:$('cfgMins').value};
  $('cfgFormat').value='countdown';updateTimerConfig();
  restarting=false;before=b;
  timerSecs=timerTotalSecs=secs;timerRunning=true;
  big.textContent=fmtTime(secs);big.classList.add('running');
  $('timerFormatBadge').textContent='Rest';$('timerSub').textContent='Next set when this hits zero';
  $('btnStart').style.display='none';$('btnPause').style.display='flex';
  beep(440,120);
  var gen=timerGen;
  timerInterval=setInterval(function(){
    timerTick();
    if(!timerRunning){$('timerSub').textContent='Rest over. Next set.';setTimeout(function(){if(before&&gen===timerGen&&!timerRunning)restoreTimer();},5000);}
  },1000);
  readTide();
}
document.querySelectorAll('[data-rest]').forEach(function(b){b.addEventListener('click',function(){startRest(+b.dataset.rest);});});

// ── Always on the right day ──
// A TV left on overnight moves to the new day by itself, but never in the middle of something
var shownDate=new Date().toDateString(),touched=0;
['pointerdown','keydown'].forEach(function(n){document.addEventListener(n,function(){touched=Date.now();},true);});
function newDay(){
  if(new Date().toDateString()===shownDate||timerRunning||Date.now()-touched<20*60000)return;
  if(document.querySelector('.sheet-wrap,.stage:not(.idle),.settings-drawer.open,.weight-modal.open'))return;
  shownDate=new Date().toDateString();
  if(page.classList.contains('page--garage')&&state.programStart)state.weekOverride=false;
  if(state.programStart&&!state.weekOverride)state.week=getWeekFromStart(state.programStart);
  state.day=page.classList.contains('page--garage')?scheduledDay():getToday();choice=null;saveState();renderAll();
  if(window.updateCountdown)updateCountdown();
}
setInterval(newDay,30000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)newDay();});
// Looking at another week: one tap back to the week you're really on
function weekBack(){
  if(!state.programStart||!state.weekOverride||document.querySelector('.week-back'))return;
  var now=getWeekFromStart(state.programStart),host=document.querySelector('#workoutPanel .wmeta,#workoutPanel .rest-screen');
  if(now===state.week||!host)return;
  var b=document.createElement('button');b.type='button';b.className='week-back';b.textContent='Back to week '+now;
  b.addEventListener('click',function(){state.week=now;state.weekOverride=false;saveState();renderAll();});
  host.insertBefore(b,host.classList.contains('wmeta')?host.firstChild:null);
}
new MutationObserver(weekBack).observe($('workoutPanel'),{childList:true});weekBack();

// ── The quote ticker: every quote scrolls past, then it starts over ──
(function(){
  var line=$('quoteLine'),box=$('ticker'),track=$('marqueeTrack');if(!box||!track)return;
  var qs=Array.prototype.map.call(track.querySelectorAll('.marquee-item'),function(x){return x.textContent;});
  if(!qs.length)return;
  // Two copies side by side, so the end runs straight into the start
  var w=0,copy=document.createElement('div');copy.setAttribute('aria-hidden','true');copy.innerHTML=track.innerHTML;
  var first=document.createElement('div');while(track.firstChild)first.appendChild(track.firstChild);track.appendChild(first);track.appendChild(copy);
  var run=null,rate=calm?0:1;
  function start(){
    var n=first.getBoundingClientRect().width;if(!n||Math.abs(n-w)<1)return;
    var at=run?run.currentTime/run.effect.getTiming().duration%1:Math.random();w=n;
    // The same reading speed on every screen: about four letters' width a second
    var ms=n/(parseFloat(getComputedStyle(track).fontSize)*3.4)*1000;
    if(run)run.cancel();
    run=track.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(-'+n+'px,0,0)'}],{duration:ms,iterations:Infinity});
    run.currentTime=at*ms;hold();
  }
  // Stands still while a full screen moment covers it, under the pointer, or when the page is hidden
  function hold(){if(!run)return;if(document.hidden||box.matches(':hover')||document.querySelector('.stage'))run.pause();else run.play();}
  ['mouseenter','mouseleave'].forEach(function(e){box.addEventListener(e,hold);});
  document.addEventListener('visibilitychange',hold);
  new MutationObserver(hold).observe(document.body,{childList:true});
  // Settings can switch it off, and so does a device that asks for less motion: then it is one quote at a time
  var i=Math.floor(Math.random()*qs.length),timer=0;
  function one(){line.style.opacity=0;setTimeout(function(){i=(i+1)%qs.length;line.textContent=qs[i];line.style.opacity=1;},600);}
  function show(){
    var on=rate&&(!window.Show||Show.setting('ticker')!==0);
    box.hidden=!on;line.hidden=on;clearInterval(timer);
    if(on)start();else{if(run){run.cancel();run=null;w=0;}line.textContent=qs[i];timer=setInterval(one,45000);}
  }
  window.Ticker={show:show};
  // The setting lives in show.js, which loads after this file
  document.addEventListener('DOMContentLoaded',show);
  new ResizeObserver(function(){if(!box.hidden)start();}).observe(first);
})();
})();
