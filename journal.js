/* ══ LEHOCKY GYM: training journal ══
   One record per person of everything done, shared by Lifting, HYROX and Garage and kept
   only in this browser. Program resets and new rounds never touch it.

   Entry kinds (k):
     sets    one exercise on one day:  name, t (target), kind, s [[weight|band, reps], ...]
     day     what got ticked off:      title, items [[name, amount], ...], done, total
     result  a time or score:          title, sig, secs, rounds, miles, note            */
(function(){
"use strict";
// On slow Wi-Fi the page can come from this device's copy while the scripts are already newer. A page from before there
// were profiles knows one person, so everything carries on as that person's. The others' records are still known about,
// so that syncing leaves them alone, and the new page is fetched right away
if(!window.Who&&!document.querySelector('script[src="who.js"]'))(function(){
  var others=['joy','moon','shield','water'];
  window.Who={me:'ring',others:others,key:function(k,id){return !id||id==='ring'?k:k+'~'+id;},stem:function(k){return String(k).split('~')[0];},
    owner:function(k){var t=String(k).split('~');return t.length<2?'ring':t.length===2&&others.indexOf(t[1])>=0?t[1]:'';},
    people:function(){return ['ring'];},many:function(){return false;},has:function(id){return id==='ring'||!!(parse(localStorage.getItem('lehocky_people'))||{})[id];},call:function(){return '';},asked:function(){return true;},set:function(){return true;}};
  // Only while nobody has touched it: a clock that runs, or an answer half given, is worth more than the newer page
  var once='gym_new '+location.pathname,hash=location.hash,touched=false;
  ['pointerdown','keydown','input'].forEach(function(n){document.addEventListener(n,function(){touched=true;},true);});
  try{if(!sessionStorage.getItem(once))fetch(location.pathname,{cache:'reload'}).then(function(r){return r.text();}).then(function(t){
    if(t.indexOf('src="who.js"')<0||touched||document.querySelector('.stage,.sheet-wrap')||typeof timerRunning!=='undefined'&&timerRunning)return;
    sessionStorage.setItem(once,1);if(hash&&!location.hash)history.replaceState(null,'',location.pathname+hash);      // a code that was scanned comes along
    location.reload();
  }).catch(function(){});}catch(e){}
})();
var BASE='lehocky_journal',KEY=Who.key(BASE),DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
var PLANS={lifting:'Lifting',hyrox:'HYROX',garage:'Garage'};
var data=null;

function pad(n){return String(n).padStart(2,'0');}
function dayStr(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function toDate(s){var p=s.split('-');return new Date(+p[0],p[1]-1,+p[2]);}
function monday(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function parse(raw){try{return JSON.parse(raw);}catch(e){return null;}}

// ── Storage ──
function read(){
  var d=null;
  try{d=parse(localStorage.getItem(KEY));}catch(e){}
  if(!d||typeof d!=='object'||!d.e)d={v:1,e:{},runs:{},from:{}};
  d.runs=d.runs||{};d.from=d.from||{};
  return d;
}
function write(){
  try{localStorage.setItem(KEY,JSON.stringify(data));return true;}
  catch(e){if(window.gymToast)gymToast("Couldn't save. This browser's storage is full or turned off.",true);return false;}
}
// Another tab may have written since: always change the latest copy
function change(fn){data=read();fn(data);var ok=write();document.dispatchEvent(new CustomEvent('gym:journal'));return ok;}

// ── Keys: each time a program starts over it gets a new run, so week 1 never overwrites week 1 ──
function run(plan){
  if(!data.runs[plan])change(function(d){if(!d.runs[plan])d.runs[plan]=newId();});
  return data.runs[plan];
}
function newRun(plan){change(function(d){d.runs[plan]=newId();});}
// "Back Squat — Heavy" and "Back squat" are the same lift
function norm(name){
  return String(name).toLowerCase().replace(/\s+—\s+(heavy|heavier|heaviest|max|max reps|pr attempt|conventional|cluster|drop set|brutal|competition|volume|bodyweight|barbell|30 unbroken)$/,'').trim();
}
function key(plan,kind,slot,name){return [plan,run(plan),slot,kind,name?norm(name):''].join('|');}
function get(k){return data.e[k]||null;}
function put(k,entry){
  return change(function(d){
    var old=d.e[k];
    entry.d=old?old.d:(entry.d||dayStr(new Date()));
    entry.at=Date.now();d.e[k]=entry;
  });
}
function remove(k){return change(function(d){delete d.e[k];});}
function all(kind){
  return Object.keys(data.e).map(function(k){return Object.assign({key:k},data.e[k]);})
    .filter(function(x){return x.d&&(!kind||x.k===kind);})
    .sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:(a.at||0)-(b.at||0);});
}

// The days somebody trained, for anyone in the family. Read again only when it has changed
var trainedBy={};
function trained(id){
  id=id||Who.me;var mine=id===Who.me,src=data,c=trainedBy[id];
  if(!mine){src=null;try{src=localStorage.getItem(Who.key(BASE,id));}catch(e){}}
  if(c&&c.src===src)return c.days;
  var e=(mine?data:parse(src)||{}).e||{},days={};
  Object.keys(e).forEach(function(k){var x=e[k];if(x&&x.k==='day'&&x.done>0&&x.d)days[x.d]=1;});
  trainedBy[id]={src:src,days:days};return days;
}

// ── Lifts ──
// "3×8", "3×8/leg", "3×20s", "4×50 ft", "Heavy 5"  →  sets, amount, unit
function target(t){
  t=String(t);
  var m=t.match(/^(\d+)\s*(?:×|clusters|rounds)\s*(\d+)?(?:\+\d+)?\s*(sec|s|ft|yds|min)?(?![a-z])/)||null,h=t.match(/^Heavy (\d+)/);
  if(h)return {n:3,reps:+h[1],unit:'reps'};
  if(!m){m=t.match(/^(\d+)\s*(?:×|clusters|rounds)/);return {n:m?Math.min(12,+m[1]):/^\d+ min|^Work/.test(t)?1:3,reps:null,unit:'reps'};}
  return {n:Math.min(12,+m[1]),reps:m[2]?+m[2]:null,unit:{s:'sec',sec:'sec',ft:'ft',yds:'yds',min:'min'}[m[3]]||'reps'};
}
function num(v){return typeof v==='number'&&isFinite(v);}
function sameLift(name){var n=norm(name);return all('sets').filter(function(x){return norm(x.name)===n&&x.s&&x.s.length;});}
function last(name,except){
  var own=except&&data.e[except],list=sameLift(name).filter(function(x){return x.key!==except&&(!own||x.d<=own.d);});
  return list[list.length-1]||null;
}
// Epley estimate. Not meaningful above 12 reps, or for holds and carries.
function oneRep(set,unit){return num(set[0])&&num(set[1])&&set[1]>=1&&set[1]<=12&&(unit||'reps')==='reps'?(set[1]===1?set[0]:set[0]*(1+set[1]/30)):0;}
function unitOf(x){return target(x.t||'').unit;}
function best(name,except){
  var b={heavy:null,est:null,most:null};
  sameLift(name).forEach(function(x){
    if(x.key===except)return;
    var u=unitOf(x);
    x.s.forEach(function(s){
      if(num(s[0])&&s[0]>0&&(!b.heavy||s[0]>b.heavy.s[0]||(s[0]===b.heavy.s[0]&&(s[1]||0)>(b.heavy.s[1]||0))))b.heavy={s:s,d:x.d,u:u};
      var o=oneRep(s,u);if(o&&(!b.est||o>b.est.v))b.est={v:o,s:s,d:x.d};
      if(!(num(s[0])&&s[0]>0)&&num(s[1])&&(!b.most||s[1]>b.most.s[1]))b.most={s:s,d:x.d,u:u};
    });
  });
  return b;
}
var SHORT={sec:'s',ft:' ft',yds:' yds',min:' min',reps:''};
function fmtSet(s,unit){
  var u=SHORT[unit||'reps'],r=num(s[1])?s[1]+u:'';
  if(s[0]===null||s[0]===''||s[0]===undefined||s[0]===0)return r?r+(u?'':' reps'):'';
  var w=num(s[0])?s[0]+' lb':s[0];
  return r?w+' × '+r:w;
}
// "225 lb × 8, 8, 7" when the weight holds, otherwise each set in full
function fmtSets(x){
  var u=unitOf(x),s=x.s||[];
  if(!s.length)return '';
  var same=s.every(function(a){return a[0]===s[0][0];}),reps=s.every(function(a){return num(a[1]);});
  if(same&&reps&&s.length>1){
    var w=s[0][0],list=s.map(function(a){return a[1];}).join(', ')+SHORT[u];
    return w?(num(w)?w+' lb':w)+' × '+list:list+(SHORT[u]?'':' reps');
  }
  return s.map(function(a){return fmtSet(a,u);}).join(', ');
}
// The button shown on each exercise row
function logButton(plan,slot,name,t,kind){
  var k=key(plan,'sets',slot,name),x=get(k),prev=x?null:last(name,k),label,cls='log-btn';
  if(x&&x.s.length){label=fmtSets(x);cls+=' has';if(label.length>22)label=x.s.length+' sets, top '+fmtSet(topSet(x),unitOf(x));}
  else if(prev){var p=topSet(prev);label='Last '+(p[0]?(num(p[0])?p[0]+' lb':p[0]):fmtSet(p,unitOf(prev)));}
  else label='Log sets';
  return '<button type="button" class="'+cls+'" data-slot="'+esc(slot)+'" data-name="'+esc(name)+'" data-target="'+esc(t)+'" data-kind="'+esc(kind||'lbs')+'" aria-label="'+esc((x?'Edit sets for ':'Log sets for ')+name+'. '+label)+'">'+esc(label)+'</button>';
}
function topSet(x){
  return x.s.reduce(function(a,b){
    if(num(a[0])&&num(b[0])&&a[0]!==b[0])return b[0]>a[0]?b:a;
    return (b[1]||0)>(a[1]||0)?b:a;
  });
}

// ── Bring in what was saved before the journal existed (once per plan, old data is left alone) ──
function bringIn(){
  var todo={garage:'lehocky_garage_state',lifting:'lehocky_state',hyrox:'lehocky_hyrox'};
  if(Who.me!=='ring')return;                                  // only the first person was here before the journal
  var plans=Object.keys(todo).filter(function(p){return !data.from[p];});
  if(!plans.length)return;
  change(function(d){
    plans.forEach(function(p){
      var st=null;try{st=parse(localStorage.getItem(Who.key(todo[p])));}catch(e){}
      d.from[p]=1;
      if(!st)return;
      var now=new Date(),today=dayStr(now),runId=d.runs[p]=d.runs[p]||newId();
      var start=st.programStart?monday(toDate(st.programStart)):monday(now);
      if(!st.programStart)start.setDate(start.getDate()-7*((st.week||1)-1));
      function when(slot,back){
        var a=slot.split('-'),x=new Date(start);
        x.setDate(x.getDate()+7*(a[0]-1)+DAYS.indexOf(a[1])-84*back);
        var s=dayStr(x);return s>today?today:s;
      }
      function lifts(log,run,back){
        Object.keys(log||{}).forEach(function(slot){Object.keys(log[slot]||{}).forEach(function(name){
          var raw=String(log[slot][name]).trim(),v=parseFloat(raw),n=/^\d+(\.\d+)?( ?lbs?)?$/i.test(raw);
          if(!raw)return;
          var nice=name.charAt(0).toUpperCase()+name.slice(1).replace(/\b(db|kb|ez)\b/g,function(x){return x.toUpperCase();});
          if(/^db |^kb |^ez/.test(name))nice=name.slice(0,2).toUpperCase()+name.slice(2);
          d.e[[p,run,slot,'sets',norm(name)].join('|')]={k:'sets',p:p,slot:slot,name:nice,t:'',kind:n?'lbs':'band',s:[[n?v:raw,null]],d:when(slot,back),at:0};
        });});
      }
      lifts(st.log,runId,0);
      (st.pastLogs||[]).forEach(function(r,i,arr){lifts(r.log,'old'+r.round,arr.length-i);});
      Object.keys(st.done||{}).forEach(function(slot){
        var x=st.done[slot],n=x===true?1:Object.keys(x||{}).filter(function(k){return x[k];}).length;
        var at=[p,runId,slot,'day',''].join('|');
        if(n&&!d.e[at])d.e[at]={k:'day',p:p,slot:slot,title:'',items:[],done:n,total:x===true?1:0,d:when(slot,0),at:0};
      });
    });
  });
}

// Tab goes round inside an open sheet instead of wandering off to the page behind it
function round(box,e){
  if(e.key!=='Tab')return;
  var l=[].filter.call(box.querySelectorAll('button,input,select,a[href],summary'),function(x){return !x.disabled&&x.getClientRects().length&&(x.type!=='radio'||x.checked);}),i=l.indexOf(document.activeElement);
  if(l.length&&(e.shiftKey?i<=0:i<0||i===l.length-1)){e.preventDefault();l[e.shiftKey?l.length-1:0].focus();}
}

// ── Backup ──
var SKIP={lehocky_draw:1,lehocky_opening:1,lehocky_undo:1,lehocky_backup_at:1,lehocky_weather:1,lehocky_device:1,lehocky_sync:1,lehocky_sync_state:1,lehocky_sync_try:1,lehocky_started:1,lehocky_who:1};
function snapshot(){
  var out={};
  for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^lehocky_/.test(k)&&!SKIP[Who.stem(k)])out[k]=localStorage.getItem(k);}
  return out;
}
function backupText(){return JSON.stringify({app:'lehocky-gym',v:1,at:new Date().toISOString(),data:snapshot()});}
var KNOWN=[BASE,'lehocky_garage_state','lehocky_state','lehocky_hyrox','lehocky_bodyweight','lehocky_family','lehocky_goals','lehocky_people'];
function readBackup(text){
  var b=parse(text);
  if(!b||b.app!=='lehocky-gym'||!b.data||typeof b.data!=='object')return null;
  var clean={};
  Object.keys(b.data).forEach(function(k){var v=b.data[k],o=typeof v==='string'&&KNOWN.indexOf(Who.stem(k))>=0&&Who.owner(k)?parse(v):null;if(o&&typeof o==='object'&&!Array.isArray(o))clean[k]=v;});
  var ds={},bad=false;
  Object.keys(clean).forEach(function(at){
    if(Who.stem(at)!==BASE)return;
    var j=parse(clean[at]);
    if(!j.e||typeof j.e!=='object'){bad=true;return;}
    // Keep only entries with the right shape, so a damaged file can't break the pages
    Object.keys(j.e).forEach(function(k){
      var x=j.e[k],ok=x&&typeof x==='object'&&/^\d{4}-\d\d-\d\d$/.test(x.d)&&PLANS[x.p]&&/^(sets|day|result)$/.test(x.k);
      if(ok&&x.k==='sets')ok=Array.isArray(x.s)&&x.s.every(Array.isArray)&&typeof x.name==='string';
      if(ok&&x.k==='day')ok=Array.isArray(x.items)&&x.items.every(Array.isArray);
      if(ok)ds[x.d]=1;else delete j.e[k];
    });
    clean[at]=JSON.stringify(j);
  });
  if(bad||!Object.keys(clean).length)return null;
  return {at:b.at,data:clean,days:Object.keys(ds).length};
}
function keepUndo(){try{localStorage.setItem('lehocky_undo',JSON.stringify(snapshot()));return true;}catch(e){return false;}}
function setAll(map){
  var had=snapshot();
  try{
    Object.keys(had).forEach(function(k){if(!(k in map))localStorage.removeItem(k);});
    Object.keys(map).forEach(function(k){localStorage.setItem(k,map[k]);});
  }catch(e){
    Object.keys(map).forEach(function(k){localStorage.removeItem(k);});
    Object.keys(had).forEach(function(k){localStorage.setItem(k,had[k]);});
    data=read();return false;
  }
  data=read();document.dispatchEvent(new CustomEvent('gym:journal'));return true;
}
// Back to an earlier copy. What is here goes first: with the storage full, both don't fit
function restore(map){Object.keys(snapshot()).forEach(function(k){localStorage.removeItem(k);});return setAll(map);}
// Days with anything logged, by anyone
function loggedDays(){
  var ds={};Who.people().forEach(function(id){
    var e=id===Who.me?data.e:(parse(localStorage.getItem(Who.key(BASE,id)))||{}).e||{};Object.keys(e).forEach(function(k){if(e[k]&&e[k].d)ds[e[k].d]=1;});
  });
  return Object.keys(ds).length;
}
// The same records with people moved to other parts of the crest, {from: to}, and names for anyone new
function remap(map,moves,names){
  var out={},f=parse(map.lehocky_family)||{},l=parse(map.lehocky_people)||{},n={},d={},p={};
  function to(id){return moves[id]||id;}
  // Whoever moves goes last: where they come in, theirs counts, and what else was there stays
  function sort(l,id){return l.filter(function(x){return to(id(x))===id(x);}).concat(l.filter(function(x){return to(id(x))!==id(x);}));}
  function going(o,into){sort(Object.keys(o||{}),function(x){return x;}).forEach(function(id){into[to(id)]=o[id];});return into;}
  sort(Object.keys(map),Who.owner).forEach(function(k){
    var s=Who.stem(k),o=Who.owner(k);
    out[!o||s==='lehocky_family'||s==='lehocky_people'?k:Who.key(s,to(o))]=map[k];
  });
  going(f.n,n);Object.keys(names||{}).forEach(function(id){n[id]=names[id];});
  Object.keys(f.d||{}).forEach(function(x){d[x]=going(f.d[x],{});});
  going(l,p);delete p.ring;
  if(to('ring')!=='ring'){
    var e=(parse(map[BASE])||{}).e||{},last=null;Object.keys(e).forEach(function(k){if(e[k]&&PLANS[e[k].p]&&(!last||e[k].d>last.d))last=e[k];});
    p[to('ring')]={at:Date.now(),p:last?last.p:'garage'};
  }
  out.lehocky_family=JSON.stringify(Object.assign(f,{n:n,d:d}));
  if(Object.keys(p).length)out.lehocky_people=JSON.stringify(p);else delete out.lehocky_people;
  return out;
}
// Everything in the file replaces what is here. Somebody the file has never heard of is left alone
function replaceWith(b){
  if(!keepUndo())return false;
  var map=Object.assign({},b.data),mine=snapshot(),was=parse(mine.lehocky_people)||{},now=parse(map.lehocky_people)||{},fam=parse(map.lehocky_family)||{},old=(parse(mine.lehocky_family)||{}).n||{};
  Who.others.forEach(function(id){
    if(!was[id]||now[id])return;
    now[id]=was[id];Object.keys(mine).forEach(function(k){if(Who.owner(k)===id)map[k]=mine[k];});
    fam.n=fam.n||{};if(!fam.n[id]&&old[id])fam.n[id]=old[id];
  });
  if(Object.keys(now).length){map.lehocky_people=JSON.stringify(now);map.lehocky_family=JSON.stringify(fam);}
  return setAll(map);
}
// Add the file to what is here: journal entries and weigh-ins from both devices are kept
function mergeWith(b){
  if(!keepUndo())return false;
  var map=snapshot();
  Object.keys(b.data).forEach(function(k){
    if(!map[k]){map[k]=b.data[k];return;}
    var mine=parse(map[k])||{},theirs=parse(b.data[k]);
    var s=Who.stem(k);
    if(s===BASE){
      Object.keys(theirs.e).forEach(function(id){var a=mine.e[id];if(!a||(theirs.e[id].at||0)>(a.at||0))mine.e[id]=theirs.e[id];});
    }else if(s==='lehocky_bodyweight'){
      mine.w=Object.assign({},theirs.w,mine.w);
      Object.keys(theirs).forEach(function(f){if(mine[f]===undefined||mine[f]===null)mine[f]=theirs[f];});
    }else if(s==='lehocky_goals'||s==='lehocky_people'){mine=Object.assign({},theirs,mine);}
    else if(s==='lehocky_family'){
      mine.n=Object.assign({},theirs.n,mine.n);mine.d=mine.d||{};
      Object.keys(theirs.d||{}).forEach(function(d){mine.d[d]=Object.assign({},theirs.d[d],mine.d[d]);});
    }else return;                                          // each device keeps its own place in the program
    map[k]=JSON.stringify(mine);
  });
  return setAll(map);
}
function undo(){
  var old=parse(localStorage.getItem('lehocky_undo'));
  if(!old||!setAll(old))return false;
  localStorage.removeItem('lehocky_undo');return true;
}

data=read();
try{bringIn();}catch(e){}
window.addEventListener('storage',function(e){if(e.key===KEY){data=read();document.dispatchEvent(new CustomEvent('gym:journal'));}});
// Ask the browser not to clear this site's data when space runs low
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});

window.Journal={sync:change,runs:function(){return data.runs;},entries:function(){return data.e;},PLANS:PLANS,DAYS:DAYS,esc:esc,round:round,dayStr:dayStr,toDate:toDate,monday:monday,key:key,get:get,put:put,remove:remove,all:all,trained:trained,loggedDays:loggedDays,newRun:newRun,norm:norm,
  target:target,last:last,best:best,oneRep:oneRep,unitOf:unitOf,fmtSet:fmtSet,fmtSets:fmtSets,topSet:topSet,logButton:logButton,
  snapshot:snapshot,remap:remap,adopt:setAll,restore:restore,backupText:backupText,readBackup:readBackup,replaceWith:replaceWith,mergeWith:mergeWith,undo:undo};
})();
