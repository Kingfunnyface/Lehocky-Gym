/* ══ LEHOCKY GYM: racing your last time. The water in the timer becomes your last result ══
   It rises at the pace you kept last time and reaches the top when you finished.
   With rounds, your own line climbs beside it. Loaded after gym.js and log.js. */
(function(){
"use strict";
var J=Journal,L=window.Log,$=function(id){return document.getElementById(id);},KEY='lehocky_goals';
var panel=$('timerPanel'),mine=[],pace=null,ghost=null,key='',over=false;
var lineBtn=document.createElement('button');lineBtn.type='button';lineBtn.className='ghost-line';lineBtn.hidden=true;
$('timerSub').insertAdjacentElement('afterend',lineBtn);
var you=document.createElement('div');you.className='you-line';you.hidden=true;you.innerHTML='<span>You</span>';panel.appendChild(you);
var tag=document.createElement('div');tag.className='ghost-tag';tag.textContent='Last time';panel.appendChild(tag);

function goals(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return {};}}
function num(v){return typeof v==='number'&&isFinite(v);}
function clock(s){return L.clock(Math.max(0,Math.round(s)));}
function elapsed(){return timerDir==='down'?timerTotalSecs-timerSecs:timerSecs;}
function resting(){return $('timerFormatBadge').textContent==='Rest';}
function racing(){return !resting()&&(timerFormat==='fortime'||timerFormat==='rft'||timerFormat==='amrap')&&!!document.querySelector('#workoutPanel .ex-row,#workoutPanel .mc-fmt');}
function cardio(){return L.plan==='garage'&&timerFormat==='countdown'&&!resting()&&!!document.querySelector('#workoutPanel .ex-list.cardio');}

// ── Who are we racing? ──
function pick(){
  var sig=L.signature(),own=L.key(),g=goals()[sig],byRounds=timerFormat==='amrap';
  if(g&&g.off)return null;
  if(g&&num(byRounds?g.rounds:g.secs))return {src:'goal',secs:g.secs,rounds:g.rounds,sp:null};
  var list=J.all('result').filter(function(x){return x.key!==own&&x.sig===sig&&num(byRounds?x.rounds:x.secs)&&(byRounds?x.rounds:x.secs)>0;}),x=list[list.length-1];
  return x?{src:'last',secs:x.secs,rounds:x.rounds,sp:x.sp&&x.sp.length?x.sp:null,d:x.d}:null;
}
function pickPace(){                                            // steady cardio: distance so far at last time's speed
  var title=(document.querySelector('.wtitle')||{}).textContent,own=L.key();
  var list=J.all('result').filter(function(x){return x.key!==own&&x.p==='garage'&&x.title===title&&num(x.miles)&&x.miles>0&&num(x.secs)&&x.secs>0;}),x=list[list.length-1];
  return x?{src:'miles',mph:x.miles/x.secs,miles:x.miles,secs:x.secs,d:x.d}:null;
}
function current(){return ghost||pace;}
function rounds(g){return timerFormat==='rft'?timerRftTarget:timerFormat==='amrap'?g.rounds:g.sp?g.sp.length:0;}
// When did the ghost finish round n?
function split(g,n){
  if(n<=0)return 0;
  if(g.each)return g.each*n;
  if(g.sp&&g.sp.length>=n)return g.sp[n-1];
  var R=rounds(g),end=timerFormat==='amrap'?timerTotalSecs:g.secs;
  if(!R)return end;
  if(g.sp&&g.sp.length){var a=g.sp[g.sp.length-1],k=g.sp.length;return n>=R?end:a+(end-a)*(n-k)/(R-k);}
  return end*n/R;
}
function progress(g,t){
  if(timerFormat!=='amrap')return Math.min(1,t/g.secs);
  var n=0;while(n<g.rounds&&split(g,n+1)<=t)n++;
  var a=split(g,n),b=split(g,n+1);
  return Math.min(1,(n+(b>a?(t-a)/(b-a):0))/g.rounds);
}
// 0 to 1 for the water, or null when there is no race on
window.Ghost={level:function(){
  var g=current(),t=elapsed();
  if(!g||g.src==='miles'||!racing()||(t<=0&&!timerRunning))return null;
  return progress(g,t);
}};

// ── What the line under the clock says ──
function name(g){return g.src==='pace'?'your first round':g.src==='goal'?'your target':'last time';}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function nice(d){return J.toDate(d).toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function text(){
  var t=elapsed(),g=current();
  if(cardio()){
    g=ghost;if(!g||g.src!=='miles')return '';
    return timerRunning||t>0?'Last time: '+(g.mph*t).toFixed(2)+' mi by now':'Last time: '+g.miles+' mi in '+clock(g.secs)+', '+nice(g.d);
  }
  if(!racing())return '';
  if(!g)return t>0?'':'Race a time';
  var n=mine.length,R=rounds(g),who=name(g);
  if(t<=0&&!timerRunning)return (g.src==='goal'?'Target: ':'Last time: ')+(timerFormat==='amrap'?g.rounds+' rounds':clock(g.secs))+(g.d?', '+nice(g.d):'');
  if(R&&n){
    var due=split(g,n+1),gap=split(g,n)-mine[n-1];
    if(n<R&&t>due+1)return clock(t-due)+' behind '+who;
    if(Math.abs(gap)<1)return 'Level with '+who;
    return clock(Math.abs(gap))+(gap>0?' ahead of ':' behind ')+who;
  }
  if(R&&t>split(g,1)+1)return clock(t-split(g,1))+' behind '+who;
  if(timerFormat==='amrap')return cap(who)+': round 1 done in '+clock(split(g,1)-t);
  return t<g.secs?cap(who)+': done in '+clock(g.secs-t):clock(t-g.secs)+' behind '+who;
}
function draw(){
  var k=[L.slot(),timerFormat,timerRftTarget,cardio(),racing(),L.key()].join('|');
  if(k!==key){key=k;refresh();}
  var s=text(),g=current(),R=g&&g.src!=='miles'&&racing()?rounds(g):0,on=!!R&&(timerRunning||elapsed()>0);
  if(lineBtn.textContent!==s)lineBtn.textContent=s;
  lineBtn.hidden=!s;
  lineBtn.classList.toggle('behind',/ behind /.test(s));lineBtn.classList.toggle('ahead',/ ahead /.test(s));
  you.hidden=!on;
  if(on)you.style.setProperty('--at',(.1+.9*Math.min(1,mine.length/R)).toFixed(4));
  panel.classList.toggle('haunted',window.Ghost.level()!==null);
}
function refresh(){ghost=cardio()?pickPace():racing()?pick():null;}
setInterval(draw,200);
document.addEventListener('gym:journal',function(){if(!timerRunning&&elapsed()<=0)key='';});

// ── Follow the clock ──
function wrap(name,fn){var base=window[name];window[name]=function(){return fn.call(this,base,arguments);};}
function clear(){mine=[];pace=null;over=false;key='';}
wrap('timerReset',function(base,a){clear();return base.apply(this,a);});
wrap('addRound',function(base,a){
  var t=elapsed();
  if(timerRunning&&racing()&&t>0){
    mine.push(t);
    if(!ghost&&mine.length===1&&timerFormat!=='fortime'&&!(goals()[L.signature()]||{}).off)
      pace={src:'pace',each:t,secs:t*timerRftTarget,rounds:timerFormat==='amrap'?Math.max(1,timerTotalSecs/t):0};
  }
  var was=timerRunning,r=base.apply(this,a);
  if(was&&timerFormat==='rft'&&!timerRunning)finish();
  return r;
});
wrap('timerStop',function(base,a){
  var quiet=ghost&&racing()&&elapsed()>=30,keep=window.speak;
  if(quiet)window.speak=function(){};
  try{return base.apply(this,a);}finally{window.speak=keep;finish();}
});
wrap('timerTick',function(base,a){
  var was=timerRunning,r=base.apply(this,a);
  if(was&&!timerRunning&&timerFormat==='amrap')finish();
  return r;
});
function finish(){
  var t=elapsed();
  if(!racing()||t<30)return;
  var saved=false,res=timerFormat==='amrap'?(mine.length?{rounds:mine.length}:null):{secs:t};
  if(res){
    if(mine.length)res.sp=mine.slice();
    if(timerFormat==='rft')res.rounds=null;
    saved=L.autoResult(res);
  }
  if(saved&&(!ghost||over))gymToast('Saved '+(res.secs?clock(res.secs):res.rounds+(res.rounds===1?' round':' rounds'))+'. Tap the result to change it.');
  if(!ghost||over||!res)return;
  over=timerFormat!=='fortime';
  var d=timerFormat==='amrap'?mine.length-ghost.rounds:ghost.secs-t,by=timerFormat==='amrap'?Math.abs(Math.round(d*10)/10)+(Math.abs(d)===1?' round':' rounds'):clock(Math.abs(d)),who=name(ghost),away=window.Sync&&Sync.tvElsewhere();
  if(d>0)Show.banner({best:true,small:res.secs?clock(res.secs):res.rounds+' rounds',big:by+(timerFormat==='amrap'?' more than ':' faster than ')+who,sound:away?'':'record',say:away||ghost.src==='goal'?null:[timerFormat==='amrap'?'more':'faster']});
  else if(d<0)Show.banner({small:res.secs?clock(res.secs):res.rounds+(res.rounds===1?' round':' rounds'),big:by+(timerFormat==='amrap'?' fewer than ':' slower than ')+who,hold:6500});
  else Show.banner({small:'Same as '+who,big:timerFormat==='amrap'?ghost.rounds+' rounds':clock(t)});
}

// ── Choose what to race ──
lineBtn.addEventListener('click',function(){
  if(!racing())return;
  var sig=L.signature(),all=goals(),g=all[sig]||{},amrap=timerFormat==='amrap',m=g.secs?Math.floor(g.secs/60):'',s=g.secs?g.secs%60:'';
  delete all[sig];var saved=goals();
  var list=J.all('result').filter(function(x){return x.key!==L.key()&&x.sig===sig&&num(amrap?x.rounds:x.secs);}),p=list[list.length-1];
  var box=L.openSheet('Choose a time to race','<div class="sheet-top"><div><h2>Race a time</h2><p class="sheet-goal">'+(p?'Last time you did '+(amrap?p.rounds+' rounds':clock(p.secs))+' on '+nice(p.d)+'. The water rises at that pace.':'You haven’t saved a result for this one yet. Pick a target and the water rises at that pace.')+'</p></div><button type="button" class="sheet-x">Close</button></div>'+
    '<div class="res-grid">'+(amrap?'<label>Rounds to beat<input id="ghR" inputmode="numeric" autocomplete="off" value="'+(g.rounds||'')+'"></label>':'<label>Minutes<input id="ghM" inputmode="numeric" autocomplete="off" value="'+m+'"></label><label>Seconds<input id="ghS" inputmode="numeric" autocomplete="off" value="'+s+'"></label>')+'</div>'+
    '<p class="sheet-err" role="alert"></p><div class="sheet-foot"><button type="button" class="off">Don’t race</button>'+(p?'<button type="button" class="past">Race last time</button>':'')+'<button type="button" class="go">Race this</button></div>');
  function save(v){if(v)saved[sig]=v;else delete saved[sig];try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(e){}L.closeSheet();key='';draw();}
  box.querySelector('.off').addEventListener('click',function(){save({off:1});});
  if(p)box.querySelector('.past').addEventListener('click',function(){save(null);});
  function go(){
    var v,err=box.querySelector('.sheet-err');
    if(amrap){v=Number($('ghR').value);if(!(v>=1&&v<=200)){err.textContent='Enter the rounds to beat, like 8.';return;}save({rounds:Math.round(v)});return;}
    var a=Number($('ghM').value||0),b=Number($('ghS').value||0);v=a*60+b;
    if(!(v>=30&&v<=36000&&b<60&&a>=0&&b>=0)){err.textContent='Enter a time to beat, like 12 minutes 30 seconds.';return;}
    save({secs:Math.round(v)});
  }
  box.querySelector('.go').addEventListener('click',go);
  box.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();go();}});
});
draw();
})();
