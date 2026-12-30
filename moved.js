/* ══ LEHOCKY GYM: every pound moved, and what it adds up to ══
   Weight × reps from the journal. Reps marked per side, per leg or "each" count twice.
   Dumbbells count as the number that was logged. Holds and carries are left out. */
(function(){
"use strict";
var J=window.Journal,hushed=false,TOP=Who.key('top');      // which one was passed last, for each person
/* key, words after "You've moved", short name, pounds */
var THINGS=[
  ['piano','a concert grand piano','Concert grand piano',990],
  ['truck','a pickup truck','Pickup truck',5000],
  ['elephant','an African elephant','African elephant',13000],
  ['trex','a T. rex','T. rex',19500],
  ['bus','a full school bus','Full school bus',28000],
  ['semi','a loaded semi truck','Loaded semi truck',80000],
  ['tank','a battle tank','Battle tank',147000],
  ['whale','a blue whale','Blue whale',300000],
  ['liberty','the Statue of Liberty','Statue of Liberty',450000],
  ['jet','a loaded 747','Loaded 747',875000],
  ['loco','the biggest steam engine ever','Big Boy steam engine',1200000],
  ['shuttle','the Space Shuttle at liftoff','Space Shuttle at liftoff',4500000],
  ['saturn','a Saturn V moon rocket','Saturn V moon rocket',6200000],
  ['eiffel','the Eiffel Tower','Eiffel Tower',22000000]
].map(function(t){return {key:t[0],phrase:t[1],name:t[2],lb:t[3]};});
function num(v){return typeof v==='number'&&isFinite(v);}
function pounds(x){
  if(J.unitOf(x)!=='reps')return 0;
  var sides=/\/\s*(side|leg|arm|hand)|\beach\b(?! angle)/i.test(x.t||'')?2:1;
  return (x.s||[]).reduce(function(a,s){return a+(num(s[0])&&num(s[1])?s[0]*s[1]*sides:0);},0);
}
function total(day){return J.all('sets').reduce(function(a,x){return a+(!day||x.d===day?pounds(x):0);},0);}
function passed(lb){return THINGS.filter(function(t){return lb>=t.lb;}).length;}
function next(lb){return THINGS[passed(lb)]||null;}
// The day each thing was passed
function wall(){
  var sum=0,i=0,out=[];
  J.all('sets').forEach(function(x){sum+=pounds(x);while(THINGS[i]&&sum>=THINGS[i].lb){out.push(x.d);i++;}});
  return {total:sum,dates:out};
}
function lb(n){return Math.round(n).toLocaleString('en-US')+' lb';}
// A whole history is about to arrive: nothing new was lifted, so nothing is announced. Everybody's last one is forgotten as well
// and counted afresh, because the page may be gone before it could take note
function quiet(){hushed=true;if(window.Show)['ring'].concat(Who.others).forEach(function(id){Show.setting(Who.key('top',id),null);});}
window.Moved={quiet:quiet,things:THINGS,pounds:pounds,total:total,next:next,wall:wall,lb:lb};

// ── Passing one stops the show ──
if(!window.Show)return;
var before=total(),top=Show.setting(TOP);
if(top===undefined||top===null||!before){top=passed(before);Show.setting(TOP,top);}
var timer;
function check(){
  clearTimeout(timer);
  if(document.querySelector('.sheet-wrap')){timer=setTimeout(check,600);return;}   // let the set be logged first
  var now=total(),n=passed(now);
  if(!now)Show.setting(TOP,0);
  top=Show.setting(TOP);if(top===undefined||top===null){top=n;Show.setting(TOP,n);}      // another tab took in a whole history: count from here
  if(hushed){hushed=false;top=n;Show.setting(TOP,n);}         // a whole history just arrived: nothing new was lifted
  if(n>top){
    Show.setting(TOP,n);
    var t=THINGS[n-1],up=THINGS[n],away=window.Sync&&Sync.tvElsewhere();
    Show.takeover({art:t.key,big:"You've moved "+t.phrase,count:[Math.min(before,t.lb),now],note:up?'Next: '+up.name.replace(/^[A-Z](?=[a-z])/,function(c){return c.toLowerCase();}).replace(/^t\. rex/,'T. rex').replace(/^(african|space|saturn|statue|eiffel|big)/,function(c){return c.charAt(0).toUpperCase()+c.slice(1);})+', '+lb(up.lb-now)+' to go':'There is nothing left on the list.',say:away?null:['m-'+t.key]});
  }
  before=now;
}
document.addEventListener('gym:journal',function(){clearTimeout(timer);timer=setTimeout(check,900);});
setTimeout(check,2500);
})();
