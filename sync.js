/* ══ LEHOCKY GYM: phone and TV together. Every device shares one history, and the phone drives the TV ══
   Uses a Firebase Realtime Database over plain web requests. Everything is locked (AES-GCM) on the device
   before it is sent, with a key that only travels in the QR code, so the database holds no readable data. */
(function(){
"use strict";
/* The gym's database address, once there is one: 'my-gym-default-rtdb.firebaseio.com'. It isn't a secret.
   With it filled in, the TV shows its QR code without anyone typing. */
var DB='';
var J=window.Journal,CFG='lehocky_sync',ST='gym_sync_state',ST1='lehocky_sync_state',TRY='lehocky_sync_try',subtle=window.crypto&&crypto.subtle,te=new TextEncoder(),td=new TextDecoder();
function load(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}}
function store(k,v){try{if(v)localStorage.setItem(k,JSON.stringify(v));else localStorage.removeItem(k);return true;}catch(e){return false;}}
/* What this device last knew of every item. The version from before there were profiles kept that list under ST1, and a page
   of it may still open once from the device's copy. It must not find other people's items there: it would take them for
   something deleted. Coming from that version everything is asked for again, because it skipped what it didn't know */
function known1(){var s=load(ST);if(!s&&(s=load(ST1)))s.last=0;return s;}
var cfg=load(CFG),st=known1(),key=null,macKey=null,room='',offset=(cfg&&cfg.off)||0,status=cfg?'connecting':'off',tvSeen=null,streams=[],retry=0,ready=false;
var isTV=function(){return !!(window.TV&&TV.on);},plan=function(){return window.Log&&Log.plan;};
function now(){return Date.now()+offset;}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
// Every connection has its own number, so an answer meant for an earlier one is ignored
var gen=0,epoch=0;
function stillOn(){var g=gen;return function(v){if(g!==gen)throw {stale:true};return v;};}
function setStatus(s){if(status===s)return;status=s;document.dispatchEvent(new CustomEvent('gym:sync'));}

// ── Address and keys ──
function address(text){
  var s=String(text||'').trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
  if(/^(localhost|127\.0\.0\.1):\d+$/.test(s))return /^(localhost|127\.0\.0\.1)$/.test(location.hostname)?s:'';       // the simulator, for tests
  if(/^[a-z0-9][a-z0-9-]{3,60}$/.test(s))s+=(/-default-rtdb$/.test(s)?'':'-default-rtdb')+'.firebaseio.com';
  return /^[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/.test(s)?s:'';
}
function url(path,q){
  var local=/^(localhost|127)/.test(cfg.db),a=[];
  if(local)a.push('ns=gym');if(q)a.push(q);
  return (local?'http://':'https://')+cfg.db+'/'+path+'.json'+(a.length?'?'+a.join('&'):'');
}
function hex(b){return [].map.call(new Uint8Array(b),function(x){return (x<16?'0':'')+x.toString(16);}).join('');}
function b64(b){var s='',u=new Uint8Array(b);for(var i=0;i<u.length;i+=4096)s+=String.fromCharCode.apply(null,u.subarray(i,i+4096));return btoa(s);}
function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
function newSecret(){return b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');}
function sha(s){return subtle.digest('SHA-256',te.encode(s));}
function keys(secret){
  return Promise.all([sha('lehocky room '+secret),sha('lehocky key '+secret),sha('lehocky names '+secret)]).then(function(h){
    return Promise.all([subtle.importKey('raw',h[1],'AES-GCM',false,['encrypt','decrypt']),subtle.importKey('raw',h[2],{name:'HMAC',hash:'SHA-256'},false,['sign']),hex(h[0])]);
  }).then(function(k){if(!cfg||cfg.k!==secret)return;key=k[0];macKey=k[1];room=k[2];});
}
function lock(o){
  var iv=crypto.getRandomValues(new Uint8Array(12));
  return subtle.encrypt({name:'AES-GCM',iv:iv},key,te.encode(JSON.stringify(o))).then(function(c){
    var u=new Uint8Array(12+c.byteLength);u.set(iv);u.set(new Uint8Array(c),12);return b64(u);
  });
}
function open(c,k){
  try{var u=unb64(c);}catch(e){return Promise.resolve(null);}
  return subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},k||key,u.subarray(12)).then(function(b){return JSON.parse(td.decode(b));}).catch(function(){return null;});
}
function idOf(path){return subtle.sign('HMAC',macKey,te.encode(path)).then(function(h){return hex(h).slice(0,40);});}
function call(method,path,body,q){
  var c=window.AbortController&&new AbortController(),t=c&&setTimeout(function(){c.abort();},20000);
  return fetch(url(path,q),{method:method,body:body===undefined?undefined:JSON.stringify(body),signal:c?c.signal:undefined,credentials:'omit',referrerPolicy:'no-referrer'}).then(function(r){
    clearTimeout(t);
    if(r.status===401||r.status===403){var e=new Error('denied');e.denied=true;throw e;}
    if(!r.ok)throw new Error('http '+r.status);
    return r.status===204?null:r.json();
  });
}
var STAMP={'.sv':'timestamp'};

// ── What is shared: each saved thing becomes its own small item ──
var PLANS={lehocky_garage_state:'garage',lehocky_state:'lifting',lehocky_hyrox:'hyrox'},STORES=['lehocky_family','lehocky_people'],stem=Who.stem;
['lehocky_journal','lehocky_garage_state','lehocky_state','lehocky_hyrox','lehocky_bodyweight','lehocky_goals'].forEach(function(s){['ring'].concat(Who.others).forEach(function(id){STORES.push(Who.key(s,id));});});      // one of each for everybody
function planIn(s){return PLANS[stem(s)]?PLANS[stem(s)]+' '+Who.owner(s):'';}                  // whose plan, and which: "garage ring"
var DEEP={lehocky_journal:{e:1,runs:1,from:0,v:0},lehocky_bodyweight:{w:1},lehocky_family:{n:1,d:2},lehocky_people:{}},PLANDEEP={viewedOn:0,done:2,skipped:1,swap:1,log:0,pastLogs:0,day:0,notesOpen:0};
function rule(s,f,o){
  var d=PLANS[stem(s)]?PLANDEEP:DEEP[stem(s)]||{};
  if(PLANS[stem(s)]&&o.programStart&&(f==='week'||f==='weekOverride'))return 0;      // the calendar decides; looking ahead on the phone doesn't move the TV
  return d[f]===undefined?-1:d[f];                                              // 0 leave out, -1 whole, 1 or 2 levels deep
}
function flatten(){
  var out={};
  STORES.forEach(function(s){
    var o=load(s);if(!o||typeof o!=='object')return;
    Object.keys(o).forEach(function(f){
      var d=rule(s,f,o);if(d===0||o[f]===undefined)return;
      (function walk(v,p,d){
        if(d>0&&v&&typeof v==='object'&&!Array.isArray(v)){Object.keys(v).forEach(function(k){walk(v[k],p.concat(k),d-1);});return;}
        out[JSON.stringify(p)]=JSON.stringify(v);
      })(o[f],[s,f],d);
    });
  });
  return out;
}
/* What arrived, if this version knows what it is. Other people's things travel under "q": a screen still running the version
   from before there were profiles would take them for something deleted, and delete them everywhere */
function known(x){
  if(!x)return null;
  var p=typeof x.p==='string'?x.p:x.q;if(typeof p!=='string')return null;
  try{if(STORES.indexOf(JSON.parse(p)[0])<0)return null;}catch(e){return null;}
  x.p=p;return x;
}
function hash(s){for(var a=0xdeadbeef,b=0x41c6ce57,i=0,c;i<s.length;i++){c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677);}return ((a^a>>>16)>>>0).toString(36)+((b^b>>>13)>>>0).toString(36);}
// Put values from another device into this one's storage, and into the page that is open
function apply(list){
  var touched={};
  list.forEach(function(x){
    var p;try{p=JSON.parse(x.p);}catch(e){return;}
    if(!Array.isArray(p)||p.length<2||STORES.indexOf(p[0])<0||p.some(function(k){return typeof k!=='string'||k==='__proto__';}))return;
    var o=touched[p[0]]=touched[p[0]]||load(p[0])||(stem(p[0])==='lehocky_journal'?{v:1,e:{},runs:{},from:{}}:{}),q=o;
    for(var i=1;i<p.length-1;i++)q=q[p[i]]=q[p[i]]&&typeof q[p[i]]==='object'?q[p[i]]:{};
    if(x.v===undefined)delete q[p[p.length-1]];else q[p[p.length-1]]=x.v;
  });
  // Started over elsewhere: the week isn't sent while a start date is set, so it goes back to 1 here too
  list.forEach(function(x){
    var p=JSON.parse(x.p),o=touched[p[0]];
    if(o&&PLANS[stem(p[0])]&&p[1]==='programStart'&&!x.v&&!list.some(function(y){return y.p===JSON.stringify([p[0],'week'])&&y.v;})){delete o.week;delete o.weekOverride;}
  });
  var lost=[];
  Object.keys(touched).forEach(function(s){
    if(s===Who.key('lehocky_journal')){var t=touched[s];if(!J.sync(function(d){d.e=t.e||{};d.runs=t.runs||{};}))lost.push(s);return;}
    if(!store(s,touched[s])){lost.push(s);return;}
    if(s===Who.key('lehocky_bodyweight')&&window.BW){
      // The page keeps its own copy: bring it up to date, or its next save would undo this
      BW.w={};['start','goal','startDate'].forEach(function(f){BW[f]=null;});Object.assign(BW,touched[s]);late=true;
    }
    if(plan()&&planIn(s)===plan()+' '+Who.me){
      Object.keys(FRESH).forEach(function(f){if(f in state&&!(f in touched[s]))state[f]=FRESH[f]&&typeof FRESH[f]==='object'?{}:FRESH[f];});      // a program that was started over
      Object.keys(touched[s]).forEach(function(f){if(f!=='day')state[f]=touched[s][f];});
      if(isTV()&&window.Start&&Start.poke)Start.poke();
      if(state.programStart&&!state.weekOverride)state.week=getWeekFromStart(state.programStart);
      if(document.querySelector('.sheet-wrap'))late=true;else renderAll();
    }
    if(/^lehocky_(family|people|journal~)/.test(s)||s==='lehocky_journal')document.dispatchEvent(new CustomEvent('gym:family'));
  });
  return lost;
}
var FRESH={week:1,round:1,deload:false,weekOverride:false,programStart:null,raceDate:null,done:{},skipped:{},swap:{}};
var late=false;setInterval(function(){if(late&&!document.querySelector('.sheet-wrap,.weight-modal.open')){late=false;if(window.renderAll)renderAll();}},700);

// ── Send what changed here ──
function save(){return store(ST,st);}
// Another tab on this device shares the same records: keep whichever is newer
function catchUp(n){
  if(!n||!n.s)return;
  if(!st){st=n;return;}
  Object.keys(n.s).forEach(function(p){if(!st.s[p]||n.s[p][1]>st.s[p][1]){st.s[p]=n.s[p];if(n.o&&n.o[p])st.o[p]=1;else delete st.o[p];}});
  st.last=Math.max(st.last,n.last||0);
}
window.addEventListener('storage',function(e){
  if(e.key===ST&&e.newValue&&cfg&&!moving)try{catchUp(JSON.parse(e.newValue));}catch(x){}
  if(e.key===CFG&&!moving){
    var n=load(CFG);
    if(cfg&&(!n||n.k!==cfg.k)){stop();gen++;epoch++;busy=false;cfg=null;key=null;ready=false;st=null;tvSeen=null;setStatus('off');pill();}
    if(n&&!cfg){cfg=n;st=known1();setStatus('connecting');connect();}
  }
});
/* Notes what changed here and when, connected or not. The time is what decides between two edits later */
function scan(){
  if(!cfg||!st||moving)return;
  var f=flatten(),n=0;
  // A whole list that vanished was lost by the browser, not cleared by anyone: get it back instead of deleting it everywhere
  STORES.forEach(function(s){
    if(PLANS[stem(s)]||load(s))return;
    var gone=Object.keys(st.s).filter(function(p){return st.s[p][0]!==''&&JSON.parse(p)[0]===s;});if(!gone.length)return;
    gone.forEach(function(p){delete st.s[p];delete st.o[p];});st.last=0;save();if(ready)setTimeout(connect,0);
  });
  Object.keys(f).forEach(function(p){var h=hash(f[p]),s=st.s[p];if(!s||s[0]!==h){st.s[p]=[h,now()];st.o[p]=1;n++;}});
  Object.keys(st.s).forEach(function(p){if(!(p in f)&&st.s[p][0]!==''&&STORES.indexOf(JSON.parse(p)[0])>=0){st.s[p]=['',now()];st.o[p]=1;n++;}});
  if(n)save();
  flush();
}
var busy=false,moving=false,caught=false;
window.addEventListener('pagehide',scan);
function flush(){
  var list=Object.keys(st.o).slice(0,60);
  if(!ready||!caught||busy||moving||!list.length)return Promise.resolve();       // never send before knowing what the others did
  busy=true;
  var f=flatten(),sent={},body={},was=epoch;
  return Promise.all(list.map(function(p){
    var a=st.s[p]?st.s[p][1]:now(),o={a:a},s=JSON.parse(p)[0];o[s==='lehocky_people'||Who.owner(s)!=='ring'?'q':'p']=p;if(p in f)o.v=JSON.parse(f[p]);
    sent[p]=a;
    return Promise.all([idOf(p),lock(o)]).then(function(r){body[r[0]]={t:STAMP,c:r[1]};});
  })).then(function(){return call('PATCH','rooms/'+room+'/items',body,'print=silent');}).then(function(){
    if(was!==epoch)return;
    list.forEach(function(p){if(st.s[p]&&st.s[p][1]===sent[p])delete st.o[p];});
    save();busy=false;setStatus('on');
    if(Object.keys(st.o).length)return flush();
    document.dispatchEvent(new CustomEvent('gym:sync'));
  },function(e){if(was!==epoch)return;busy=false;fail(e);});
}
// ── Take in what changed elsewhere: the newest edit wins ──
function take(items){
  if(!items||typeof items!=='object')return Promise.resolve(0);
  var ids=Object.keys(items).filter(function(i){return items[i]&&items[i].c;});
  var was=epoch;
  return Promise.all(ids.map(function(i){return open(items[i].c).then(function(x){return known(x)?{x:x,t:items[i].t}:null;});})).then(function(all){
    if(was!==epoch||!st)return 0;
    scan();                                                      // what was just done here counts, even if it hasn't been noted yet
    var fresh=[],before={},last=st.last,lost=[];
    all.forEach(function(r){
      if(!r)return;
      if(r.t>st.last)st.last=r.t;
      var s=st.s[r.x.p];if(s&&s[1]>=r.x.a){if(s[1]>r.x.a)st.o[r.x.p]=1;return;}       // older than ours: send ours again, so new devices get the right one
      before[r.x.p]=[s,st.o[r.x.p],r.t];
      st.s[r.x.p]=[r.x.v===undefined?'':hash(JSON.stringify(r.x.v)),r.x.a];delete st.o[r.x.p];fresh.push(r.x);
    });
    if(!all.length)return 0;
    if(!save())lost=STORES;else if(fresh.length)lost=apply(fresh)||[];
    if(lost.length){
      // No room to keep it: act as if it never arrived, so it isn't mistaken for a deletion, and ask for it again next time
      Object.keys(before).forEach(function(p){
        if(lost.indexOf(JSON.parse(p)[0])<0)return;
        var b=before[p];if(b[0])st.s[p]=b[0];else delete st.s[p];if(b[1])st.o[p]=1;held=Math.min(held,b[2]);
      });
      if(!told){told=true;toast("This device is out of storage, so it can't keep what the others send.",true);}
    }
    if(held<Infinity)st.last=Math.max(last<held?last:0,Math.min(st.last,held-1));
    if(held<Infinity)save();
    flush();
    return fresh.length;
  });
}

var held=Infinity,told=false;

// ── Streams ──
function listen(path,q,fn){
  var es=new EventSource(url(path,q));streams.push(es);
  function on(e){var d=null;try{d=JSON.parse(e.data);}catch(x){return;}if(d)fn(d,e.type);}
  es.addEventListener('put',on);es.addEventListener('patch',on);
  es.addEventListener('cancel',function(){fail({denied:true});});
  es.onopen=function(){retry=0;setStatus('on');};
  es.onerror=function(){if(streams.indexOf(es)>=0)again();};
}
function stop(){streams.forEach(function(s){s.close();});streams=[];}
var againTimer=0;
function again(){
  stop();if(!cfg||againTimer)return;
  if(status!=='denied')setStatus('offline');
  againTimer=setTimeout(function(){againTimer=0;connect();},Math.min(60000,2000*Math.pow(2,retry++)));
}
function fail(e){if(e&&e.denied){stop();setStatus('denied');}else if(status!=='denied')again();}
function connect(){
  if(!cfg||!subtle||moving)return;                          // while joining, nothing may arrive on the side: it would land before people are sorted out
  stop();gen++;held=Infinity;caught=false;
  var same=stillOn();catchUp(load(ST));
  (key?Promise.resolve():keys(cfg.k)).then(same).then(hello).then(same).then(function(){
    st=st||{last:0,s:{},o:{}};ready=true;scan();
    return call('GET','rooms/'+room+'/items',undefined,'orderBy=%22t%22&startAt='+(st.last+1));
  }).then(same).then(take).then(same).then(function(){
    caught=true;scan();
    listen('rooms/'+room+'/items','orderBy=%22t%22&startAt='+(st.last+1),function(d,type){
      var p=d.path.split('/').filter(Boolean),m={};
      if(!p.length)m=d.data;else if(p.length===1)m[p[0]]=d.data;else{call('GET','rooms/'+room+'/items/'+p[0]).then(function(v){m[p[0]]=v;return take(m);}).catch(function(){});return;}
      take(m);
    });
    listen('rooms/'+room+'/live','',function(d){
      var p=d.path.split('/').filter(Boolean),m={};
      if(!p.length)m=d.data||{};else if(p.length===1)m[p[0]]=d.data;else return;
      Object.keys(m).forEach(function(k){if(m[k]&&m[k].c)open(m[k].c).then(function(x){if(x)hear(k,x,m[k].t);});});
    });
    lastTV='';setStatus('on');
  }).catch(function(e){if(!e||!e.stale)fail(e);});
}
// Says this device is here, and learns how far off its clock is
function hello(){
  var a=Date.now();
  return lock({n:isTV()?'TV':/iPhone|Android.*Mobile/.test(navigator.userAgent)?'Phone':/iPad|Android/.test(navigator.userAgent)?'Tablet':'Computer',tv:isTV()}).then(function(c){return call('PUT','rooms/'+room+'/dev/'+cfg.id,{t:STAMP,c:c});}).then(function(r){
    if(r&&r.t){offset=Math.round(r.t-(a+Date.now())/2);if(cfg){cfg.off=offset;store(CFG,cfg);}}
  });
}
setInterval(function(){if(ready&&cfg&&!document.hidden&&status==='on')hello().catch(fail);},120000);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&cfg&&key&&status!=='denied'){clearTimeout(againTimer);againTimer=0;retry=0;connect();}});
window.addEventListener('online',function(){if(cfg){clearTimeout(againTimer);againTimer=0;retry=0;connect();}});
var soon;function changed(){clearTimeout(soon);soon=setTimeout(scan,250);}
document.addEventListener('gym:journal',changed);document.addEventListener('gym:family',changed);
if(window.saveState){var baseSave=window.saveState;window.saveState=function(){baseSave.apply(this,arguments);changed();};}
setInterval(function(){if(status==='on')scan();},6000);

// ── The TV tells everyone what is on it. Phones run their own clock from that ──
var lastTV='',lastAt=0,base=null;
function clockOf(x){return x.run?(x.down?Math.max(0,x.secs-(now()-x.at)/1000):x.secs+(now()-x.at)/1000):x.secs;}
function tellTV(){
  if(!ready||status!=='on'||!isTV())return;
  var x={plan:plan()||'',on:1,who:Who.me,name:Who.many()?Who.call(Who.me):''};
  if(plan()){
    var pt=document.querySelector('#workoutPanel .wtitle');
    x.title=pt?pt.textContent:'Rest day';x.week=state.week;x.day=state.day;
    x.run=!!timerRunning;x.down=timerDir==='down';x.badge=document.getElementById('timerFormatBadge').textContent;x.sub=document.getElementById('timerSub').textContent;
    x.rounds=timerFormat==='rft'||timerFormat==='amrap'?(parseInt(document.getElementById('roundsCount').textContent,10)||0):null;
    x.start=Start.ready();x.going=Start.running();x.face=/\d/.test(document.getElementById('timerBig').textContent)?'':document.getElementById('timerBig').textContent;
  }
  x.sound=Show.soundReady();x.show=Show.busy();
  x.busy=!!(plan()&&(timerRunning||x.show&&!!document.querySelector('.stage.tunnel')||Start.running()&&Start.quiet()<15*60000));
  if(x.sub&&/\d/.test(x.sub)&&timerRunning&&/left|next/i.test(x.sub))x.sub='';
  var sig=JSON.stringify(x),secs=plan()?timerSecs:0,off=base&&Math.abs(clockOf(base)-secs)>2.2;
  if(sig===lastTV&&!off&&Date.now()-lastAt<45000)return;
  if(Date.now()-lastAt<250)return;
  lastTV=sig;lastAt=Date.now();x.secs=secs;x.at=now();base=x;
  lock(x).then(function(c){return call('PUT','rooms/'+room+'/live/tv',{t:STAMP,c:c});}).catch(fail);
}
setInterval(tellTV,300);
window.addEventListener('pagehide',function(){if(ready&&isTV()&&navigator.sendBeacon)lastTV='';});
function put(where,x){
  if(!ready)return Promise.reject(new Error('off'));
  x.id=Math.random().toString(36).slice(2);
  return lock(x).then(function(c){return call('PUT','rooms/'+room+'/live/'+where,{t:STAMP,c:c});});
}
function send(x){return put('cmd',x).catch(function(){toast("The TV didn't get that. Check the internet and try again.",true);});}
function toast(t,bad){if(window.gymToast)gymToast(t,bad);}
function tvThere(){return !!tvSeen&&now()-tvSeen.t<110000;}

// Commands already carried out, remembered across pages: switching plans loads a new page, which sees the last command again
var heard=[];try{heard=JSON.parse(sessionStorage.getItem('lehocky_heard'))||[];}catch(e){}
function hear(kind,x,t){
  if(kind==='tv'){tvSeen={t:t,x:x};document.dispatchEvent(new CustomEvent('gym:tv'));pill();return;}
  if(!isTV()||heard.indexOf(x.id)>=0||now()-t>12000)return;
  heard=heard.concat(x.id).slice(-30);try{sessionStorage.setItem('lehocky_heard',JSON.stringify(heard));}catch(e){}
  if(window.Start&&Start.poke)Start.poke();
  if(kind==='flash')flash(x);
  if(kind==='cmd')obey(x);
}
function text(v,n){return typeof v==='string'?v.slice(0,n):'';}
function flash(x){
  var night=document.querySelector('.stage.idle');if(night)Show.stop();
  Show.banner({best:!!x.best,small:(x.best?'New best'+(x.was?', up from '+text(x.was,40):''):text(x.name,60))+(x.who?'. '+text(x.who,24):''),big:(x.best?text(x.name,60)+' ':'')+text(x.text,40),sound:x.best?'record':''});
}
var FILES={lifting:'index.html',hyrox:'hyrox.html',garage:'garage.html'};
function obey(x,again){
  if(x.do==='end'&&x.w&&x.w!==Who.me)return;                    // somebody finished on their phone while another person trains here
  var d=/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(x.d)?x.d:'',show={begin:'#go-',tunnel:'#tunnel-'}[x.do];
  if(x.do==='night'){if(plan()&&!Show.busy())Start.night();return;}
  if(document.querySelector('.stage')){
    if(Show.busy())Show.stop();else document.querySelector('.stage').click();
    if(x.do==='skip')return;
    // The water takes a second to go out. Nothing can start until it has
    if(!again){var n=0,t=setInterval(function(){if(!document.querySelector('.stage')&&!Show.busy()||++n>40){clearInterval(t);obey(x,true);}},100);return;}
  }
  // Somebody else is training now: the TV changes over to them first
  if(x.w&&x.w!==Who.me&&(show&&FILES[x.p]||x.do==='who')){
    if(Who.has(x.w))Who.go(x.w,FILES[x.p]?x.p:undefined,show&&d?show+d:'');
    else if((x.n=(x.n||0)+1)<20)setTimeout(function(){obey(x,true);},500);                    // set up on the phone a moment ago, and still on its way here
    return;
  }
  if(x.w)Who.set(Who.me);
  if(x.do==='who'||x.do==='plan'&&x.p===plan())return;
  if(x.do==='plan'||show&&x.p!==plan()){if(FILES[x.p])location.href=FILES[x.p]+(show&&d?show+d:'');return;}
  if(!plan())return;
  if(show){if(d&&state.day!==d){state.day=d;renderAll();}setTimeout(x.do==='begin'?function(){Start.begin(true);}:Tunnel.run,200);}
  else if(x.do==='end')Start.end();
  else if(x.do==='start'){if(!timerRunning)timerStart();}
  else if(x.do==='pause'){if(timerRunning){if(timerFormat==='fortime')timerStop();else timerPause();}}
  else if(x.do==='reset')timerReset();
  else if(x.do==='round')addRound();
  else if(x.do==='rest'){var b=document.querySelector('[data-rest="'+Number(x.n)+'"]');if(b)b.click();}
  else if(x.do==='day'&&d){state.day=d;if(window.saveState)saveState();renderAll();}
}

// ── Logging on the phone lights up the TV ──
document.addEventListener('gym:set',function(e){if(!isTV()&&tvThere())put('flash',{name:e.detail.name,text:e.detail.text,best:e.detail.best||'',was:e.detail.was||'',who:Who.many()?Who.call(Who.me):''}).catch(function(){});});
document.addEventListener('gym:result',function(e){if(!isTV()&&tvThere())put('flash',{name:e.detail.title,text:e.detail.text,best:e.detail.best?'pr':'',who:Who.many()?Who.call(Who.me):''}).catch(function(){});});

// ── The remote, on the phone ──
var knob=null;
function pill(){
  if(!plan()||isTV())return;
  if(!knob){knob=document.createElement('button');knob.type='button';knob.className='tv-pill';knob.textContent='TV remote';knob.addEventListener('click',remote);document.body.appendChild(knob);}
  knob.hidden=!tvThere();
}
setInterval(pill,5000);
function remote(){
  var box=Log.openSheet('TV remote','<div class="sheet-top"><div><h2>TV remote</h2><p class="sheet-goal" id="rmWhat"></p></div><button type="button" class="sheet-x">Close</button></div>'+
    '<div class="rm-clock"><span id="rmBadge"></span><b id="rmTime"></b><span id="rmSub"></span></div>'+
    '<div class="rm-row"><button type="button" class="go" id="rmGo"></button><button type="button" id="rmRound">Round done</button><button type="button" data-do="reset">Reset</button></div>'+
    '<h3 class="rm-rest">Rest</h3><div class="rm-row rm-rest">'+[60,90,120,180].map(function(n){return '<button type="button" data-n="'+n+'">'+fmtTime(n).replace(/^0/,'')+'</button>';}).join('')+'</div>'+
    '<h3>Day</h3><div class="rm-row rm-days">'+J.DAYS.map(function(d){return '<button type="button" data-d="'+d+'">'+d+'</button>';}).join('')+'</div>'+
    '<div id="rmWho"><h3>Who</h3><div class="rm-row"></div></div><h3>Plan</h3><div class="rm-row">'+[['lifting','Lifting'],['hyrox','HYROX'],['garage','Garage']].map(function(p){return '<button type="button" data-p="'+p[0]+'">'+p[1]+'</button>';}).join('')+'</div>'+
    '<div class="rm-row"><button type="button" id="rmWork"></button><button type="button" id="rmTunnel">The tunnel</button><button type="button" data-do="night">Night screen</button></div><p class="rm-note" id="rmNote"></p>');
  var $=function(id){return box.querySelector('#'+id);};
  function set(el,t){if(el.textContent!==t)el.textContent=t;}
  function draw(){
    if(!box.isConnected){clearInterval(tick);return;}
    var x=tvSeen&&tvSeen.x||{},s=clockOf(x),there=tvThere();
    if(x.run&&!x.down)s=Math.floor(s);else s=Math.ceil(s);
    set($('rmWhat'),!there?'The TV isn\'t answering. Is the gym open on it?':x.plan?(x.name?x.name+'. ':'')+(J.PLANS[x.plan]||'')+', week '+x.week+', '+x.title:'The TV is on another page. Pick a plan below.');
    set($('rmBadge'),x.badge||'');set($('rmTime'),x.face||(x.plan?fmtTime(s||0):'0:00'));set($('rmSub'),x.sub||'');
    set($('rmGo'),x.show?'Skip':x.run?'Pause':'Start');$('rmRound').hidden=x.rounds===null||x.rounds===undefined;
    set($('rmRound'),'Round done'+(x.rounds?' ('+x.rounds+')':''));
    set($('rmWork'),x.start?'Start workout':'End workout');if($('rmTunnel').hidden!==!!x.start)$('rmTunnel').hidden=!!x.start;       // starting goes through the tunnel anyway
    box.querySelectorAll('.rm-rest').forEach(function(e){e.hidden=x.plan==='hyrox';});      // that page has no rest timer
    box.querySelectorAll('[data-d]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.d===x.day);});
    box.querySelectorAll('[data-w]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.w===x.who);});
    box.querySelectorAll('[data-p]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.p===x.plan);});
    set($('rmNote'),there&&!x.sound?'The TV is silent until you press the middle button on its own remote once.':'');
  }
  $('rmWho').hidden=!Who.many();$('rmWho').lastChild.innerHTML=Who.people().map(function(id){return '<button type="button" data-w="'+id+'">'+J.esc(Who.call(id))+'</button>';}).join('');
  var tick=setInterval(draw,200);draw();
  box.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b||b.classList.contains('sheet-x'))return;
    var x=tvSeen&&tvSeen.x||{},d=b.dataset;
    if(navigator.vibrate)navigator.vibrate(12);
    if(d.do)send({do:d.do});else if(d.n)send({do:'rest',n:+d.n});else if(d.d)send({do:'day',d:d.d});else if(d.p)send({do:'plan',p:d.p});else if(d.w)send({do:'who',w:d.w});
    else if(b.id==='rmGo')send({do:x.show?'skip':x.run?'pause':'start'});
    else if(b.id==='rmRound')send({do:'round'});
    else if(b.id==='rmTunnel')send({do:'tunnel',p:x.plan||'lifting',d:x.day});
    else if(b.id==='rmWork')send(x.start?{do:'begin',p:x.plan,d:x.day}:{do:'end'});
  });
}

// ── Joining ──
function begin(db,secret){stop();clearTimeout(againTimer);againTimer=0;gen++;epoch++;busy=false;moving=true;cfg={db:db,k:secret,id:Math.random().toString(36).slice(2,12)};key=null;ready=false;return keys(secret);}
function drop(){stop();clearTimeout(againTimer);againTimer=0;gen++;epoch++;busy=false;moving=false;cfg=null;key=null;ready=false;st=null;tvSeen=null;store(CFG,null);store(ST,null);store(ST1,null);setStatus('off');pill();}
function joined(){if(!store(CFG,cfg)||!save())throw new Error('full');moving=false;ready=true;setStatus('connecting');connect();}
// The connection as it is now, to go back to if a new one doesn't work out
function current(){return cfg&&!moving?{cfg:cfg,st:st,key:key,macKey:macKey,room:room}:null;}
function putBack(o){
  if(!o){drop();return;}
  gen++;epoch++;busy=false;moving=false;ready=false;cfg=o.cfg;st=o.st;key=o.key;macKey=o.macKey;room=o.room;store(CFG,cfg);save();status='';setStatus('connecting');connect();
}
// The first device: claims the database, then sends everything it has
function create(text){
  var db=address(text||DB),old=current();
  if(!db)return Promise.reject(new Error('address'));
  // The code is kept from before the claim: if the answer gets lost on the way, the next try still fits
  var t=load(TRY),secret=t&&t.db===db&&t.k||newSecret();store(TRY,{db:db,k:secret});
  return begin(db,secret).then(function(){return call('PUT','owner',room);}).catch(function(e){
    if(!e.denied)throw e;
    return call('GET','rooms/'+room+'/dev').catch(function(x){if(x.denied)store(TRY,null);throw x;});      // already claimed, maybe by us
  }).then(function(){st={last:0,s:{},o:{}};joined();store(TRY,null);})
  .catch(function(e){putBack(old);throw e.denied?new Error('taken'):e;});
}
/* Every other device. Both histories are kept. Each plan's place (week, check-offs, dates) comes from the gym,
   or from this device if the gym has never used that plan, or if "mine" is chosen and it has been used here */
function planOf(p){var a=JSON.parse(p);return planIn(a[0])||(stem(a[0])==='lehocky_journal'&&a[1]==='runs'?a[2]+' '+Who.owner(a[0]):'');}
function usedPlans(f){
  var u={};
  Object.keys(f).forEach(function(p){var a=JSON.parse(p),v=f[p];if(planIn(a[0])&&v!==undefined&&(a[1]==='done'||/^(programStart|raceDate)$/.test(a[1])&&v!=='null'||a[1]==='week'&&v!=='1'))u[planIn(a[0])]=1;});
  return u;
}
// Who is in the gym that a link leads to, without joining it
function peek(link){
  var m=parse(link),k=null,rm='';if(!m)return Promise.reject(new Error('link'));
  return Promise.all([sha('lehocky room '+m.k),sha('lehocky key '+m.k)]).then(function(h){
    rm=hex(h[0]);return subtle.importKey('raw',h[1],'AES-GCM',false,['decrypt']);
  }).then(function(x){k=x;var was=cfg;cfg={db:m.db};try{return call('GET','rooms/'+rm+'/items');}finally{cfg=was;}}).then(function(items){
    return Promise.all(Object.keys(items||{}).map(function(i){return open(items[i].c,k);}));
  }).then(function(all){
    var map={};
    all.forEach(function(x){
      x=known(x);if(!x||x.v===undefined)return;
      var p=JSON.parse(x.p),o=map[p[0]]=map[p[0]]||{};for(var i=1;i<p.length-1;i++)o=o[p[i]]=o[p[i]]&&typeof o[p[i]]==='object'?o[p[i]]:{};o[p[p.length-1]]=x.v;
    });
    Object.keys(map).forEach(function(s){map[s]=JSON.stringify(map[s]);});
    return map;
  }).catch(function(e){throw e.denied?new Error('refused'):e;});
}
/* swap: {on, off}, moves people here to other parts of the crest. It runs once the gym has answered, in the same breath as the
   joining itself, so a connection that fails leaves this device and its old gym as they were */
function join(link,mine,swap){
  var m=parse(link),old=current(),was=null;if(!m)return Promise.reject(new Error('link'));
  if(old&&old.cfg.k===m.k&&status!=='denied'){connect();return Promise.resolve(0);}
  return begin(m.db,m.k).then(function(){return call('GET','rooms/'+room+'/items');}).then(function(items){
    return Promise.all(Object.keys(items||{}).map(function(i){return open(items[i].c).then(function(x){return known(x)&&{x:x,t:items[i].t};});}));
  }).then(function(all){
    if(window.Moved)Moved.quiet();
    was=J.snapshot();if(swap&&!swap.on())throw new Error('full');
    var got=all.filter(Boolean),here=flatten(),gym={},use=[],clear=[],has={};
    st={last:0,s:{},o:{}};
    got.forEach(function(r){if(r.x.v!==undefined){gym[r.x.p]=JSON.stringify(r.x.v);has[planOf(r.x.p)]=1;}});
    var usedHere=usedPlans(here),usedThere=usedPlans(gym);
    function ownPlan(q){return !!usedHere[q]&&(mine||!usedThere[q]);}
    Object.keys(here).forEach(function(p){var q=planOf(p);if(q&&has[q]&&!ownPlan(q))clear.push({p:p});});
    got.forEach(function(r){
      var x=r.x,j=x.p in here?here[x.p]:null,q=planOf(x.p);if(r.t>st.last)st.last=r.t;
      st.s[x.p]=[x.v===undefined?'':hash(JSON.stringify(x.v)),x.a];
      if(q){if(!ownPlan(q))use.push(x);return;}                  // our own: what the gym has and we don't then goes everywhere as gone
      if(j===null||x.v!==undefined&&!(JSON.parse(x.p)[1]==='e'&&(JSON.parse(j).at||0)>(x.v.at||0)))use.push(x);
    });
    if(apply(clear.concat(use)).length)throw new Error('full');
    joined();
    return got.length;
  }).catch(function(e){if(was){J.restore(was);if(swap)swap.off();}putBack(old);throw e.denied?new Error('refused'):e;});
}
function parse(link){
  var m=/[#&]k=([\w-]{43})(?:&d=([\w.:-]+))?/.exec(String(link||'')),db=m&&address(m[2]||DB);
  return m&&db?{k:m[1],db:db}:null;
}
function link(){return cfg?location.origin+location.pathname.replace(/[^/]*$/,'')+'connect.html#k='+cfg.k+'&d='+cfg.db:'';}
function devices(){
  return call('GET','rooms/'+room+'/dev').then(function(d){
    return Promise.all(Object.keys(d||{}).map(function(i){return open(d[i].c).then(function(x){return x&&{name:x.n,tv:x.tv,me:i===cfg.id,ago:Math.max(0,now()-d[i].t)};});}));
  }).then(function(l){return l.filter(Boolean).sort(function(a,b){return a.ago-b.ago;});});
}
// Empties the database and gives it up, so it can be claimed again. "bye" proves this device knows whose it is
function erase(){var b={owner:null,bye:room};b['rooms/'+room]=null;return call('PATCH','',b).then(drop);}
function leave(){if(cfg&&key)call('DELETE','rooms/'+room+'/dev/'+cfg.id).catch(function(){});drop();}
window.Sync={on:function(){return !!cfg;},status:function(){return status;},address:address,preset:function(){return !!address(DB);},create:create,join:join,peek:peek,same:function(l){var m=parse(l);return !!(cfg&&m&&m.k===cfg.k);},leave:leave,erase:erase,parse:parse,link:link,devices:devices,send:send,
  tvElsewhere:function(){return !!cfg&&!isTV()&&tvThere();},
  // Who is in the middle of a workout on the TV, when that is somebody else
  taken:function(){var x=tvThere()&&!isTV()&&tvSeen.x;return x&&x.busy&&x.who&&x.who!==Who.me?x.name||'Somebody else':'';},works:function(){return !!subtle;},wait:wait,pending:function(){return st?Object.keys(st.o).length:0;}};
// The connect page decides for itself when it was opened with a code
if(cfg)connect();
})();
