/* ══ LEHOCKY GYM: the crest belongs to the family. Each person lights one part of it by moving that day ══
   Shield, moon and water are equals: same size, same light, and they take turns going first.
   Names are typed on the device and stay there. They are never part of this code. */
(function(){
"use strict";
var J=Journal,KEY='lehocky_family',PARTS=['moon','shield','water','joy','ring'],LABEL={moon:'Moon',shield:'Shield',water:'Water',joy:'Joy',ring:'Ring'};
// Shield, moon and water take turns: each one leads every third day
function order(){var n=Math.floor(J.toDate(today())/864e5+.5)%3,a=PARTS.slice(0,3);return a.slice(n).concat(a.slice(0,n),PARTS.slice(3));}
function read(){
  var f=null;try{f=JSON.parse(localStorage.getItem(KEY));}catch(e){}
  if(!f||typeof f!=='object')f={};
  f.n=f.n&&typeof f.n==='object'?f.n:{};f.d=f.d&&typeof f.d==='object'?f.d:{};return f;
}
function change(fn){
  var f=read();fn(f);
  try{localStorage.setItem(KEY,JSON.stringify(f));}catch(e){return false;}
  document.dispatchEvent(new CustomEvent('gym:family'));return true;
}
function today(){return J.dayStr(new Date());}
// The ring lights by itself when a workout is logged
function trained(d){return J.all('day').some(function(x){return x.d===d&&x.done>0;});}
function lit(d){var o={},f=read().d[d]||{};PARTS.forEach(function(p){if(f[p])o[p]=1;});if(trained(d))o.ring=1;return o;}
// Everyone with a name counts, and the ring always does. With no names yet, all five count
function team(){var n=read().n,t=PARTS.filter(function(p){return p==='ring'||n[p];});return t.length>1?t:PARTS;}
function whole(d){var l=lit(d);return team().every(function(p){return l[p];});}
function toggle(p){
  var d=today(),was=lit(d)[p];
  if(p==='ring'&&trained(d))return false;
  return change(function(f){f.d[d]=f.d[d]||{};if(was)delete f.d[d][p];else f.d[d][p]=1;});
}
function count(){var f=read(),days={};Object.keys(f.d).forEach(function(d){days[d]=1;});return Object.keys(days).filter(whole).length;}
function line(){
  var n=team().filter(function(p){return lit(today())[p];}).length;
  return whole(today())?'everyone has moved today':Object.keys(read().n).length&&n?n+' of '+team().length+' have moved today':'';
}
function paint(svg,l){PARTS.forEach(function(p){svg.classList.toggle('off-'+p,!l[p]);});}
window.Family={parts:PARTS,order:order,label:LABEL,read:read,change:change,lit:lit,team:team,whole:whole,toggle:toggle,count:count,line:line,today:today,paint:paint,trained:trained};

// ── Everyone moved: the whole crest lights, once a day on each screen ──
var timer;
function glow(){[].forEach.call(document.querySelectorAll('.crest.head'),function(s){s.classList.toggle('kin',whole(today()));});}
function check(first){
  glow();
  if(!whole(today())||!window.Show||Show.setting('fam')===today())return;
  if(document.querySelector('.sheet-wrap')){clearTimeout(timer);timer=setTimeout(check,800);return;}
  Show.setting('fam',today());
  if(first===true)return;                                      // it was already complete when this page opened
  Show.whole({parts:order(),big:'Everyone moved today',say:window.Sync&&Sync.tvElsewhere()?null:['family']});
}
function soon(){clearTimeout(timer);timer=setTimeout(check,700);}
document.addEventListener('gym:family',soon);document.addEventListener('gym:journal',soon);
window.addEventListener('storage',function(e){if(e.key===KEY)document.dispatchEvent(new CustomEvent('gym:family'));});
setTimeout(function(){check(true);},0);
})();
