/* ══ LEHOCKY GYM: who's working out ══
   Everyone on the family page can have a plan, weights, records and history of their own. The ring stands for
   whoever used this gym first: that history keeps its old place. Everyone else's sits next to it, marked with
   their part of the crest ("lehocky_state~water"). Each screen remembers who used it last.
   Names are typed on the device and stay there. They are never part of this code. */
(function(){
"use strict";
var HERE='lehocky_who',LIST='lehocky_people',OTHERS=['joy','moon','shield','water'],LABEL={ring:'Ring',joy:'Joy',moon:'Moon',shield:'Shield',water:'Water'};
var PLANS={lifting:{file:'index.html',key:'lehocky_state',name:'Lifting',about:'Four days a week, barbell and dumbbells'},
  hyrox:{file:'hyrox.html',key:'lehocky_hyrox',name:'HYROX',about:'Five days a week of race training'},
  garage:{file:'garage.html',key:'lehocky_garage_state',name:'Garage',about:'Mobility & Recovery, then three lifts and three cardio days a week'}};
function read(k){var o=null;try{o=JSON.parse(localStorage.getItem(k));}catch(e){}return o&&typeof o==='object'?o:{};}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){if(window.gymToast)gymToast("Couldn't save. This browser's storage is full or turned off.",true);return false;}}
function names(){var n=read('lehocky_family').n;return n&&typeof n==='object'?n:{};}
// Writes the names itself: not every page that can add someone has the family page's script
function rename(fn){var f=read('lehocky_family');f.n=f.n&&typeof f.n==='object'?f.n:{};fn(f.n);if(!write('lehocky_family',f))return false;document.dispatchEvent(new CustomEvent('gym:family'));return true;}
function setUp(id){return id==='ring'||OTHERS.indexOf(id)>=0&&!!read(LIST)[id];}
function stored(){var id=read(HERE).id;return setUp(id)?id:'ring';}
// Fixed for as long as the page is open: another tab may switch, but this one keeps saving to the person it shows
var me=stored(),page=document.querySelector('.page'),plan=(/page--(lifting|hyrox|garage)/.exec(page?page.className:'')||[])[1];
function key(k,id){id=id||me;return id==='ring'?k:k+'~'+id;}
function stem(k){return String(k).split('~')[0];}
function owner(k){var t=String(k).split('~');return t.length<2?'ring':t.length===2&&OTHERS.indexOf(t[1])>=0?t[1]:'';}
function name(id){return names()[id]||'';}
function call(id){return name(id)||(id==='ring'?'Main profile':LABEL[id]);}
// Everyone with a plan of their own. Someone whose name was taken off the family page steps out, and their history waits
function people(){return ['ring'].concat(OTHERS.filter(function(id){return setUp(id)&&(name(id)||id===me);}));}
function many(){return people().length>1;}
function today(){return Journal.dayStr(new Date());}
function set(id,p){var h=read(HERE);h.id=id;h.day=today();if(p){h.p=h.p&&typeof h.p==='object'?h.p:{};h.p[id]=p;}return write(HERE,h);}
function planOf(id){var p=(read(HERE).p||{})[id]||(read(LIST)[id]||{}).p;return PLANS[p]?p:'garage';}
if(plan&&(read(HERE).p||{})[me]!==plan)(function(){var h=read(HERE);h.p=h.p&&typeof h.p==='object'?h.p:{};h.p[me]=plan;try{localStorage.setItem(HERE,JSON.stringify(h));}catch(e){}})();

// ── Switching: a plan page opens that person's own plan, History and Family just change over ──
function leave(id,p,hash){
  if(!set(id,p))return false;
  close();
  settled(function(){
    var here=location.pathname.split('/').pop()||'index.html',to=plan||p?PLANS[p||planOf(id)].file:here;
    if(here===to){if(hash)history.replaceState(null,'',hash);location.reload();}else location.href=to+(hash||'');
  });
  return true;
}
// Closing a sheet takes back the Back button's own step a moment later. That would cancel a page change, so it comes first
function settled(fn){
  var gone=false;function on(){if(!gone){gone=true;fn();}}
  if(history.state&&history.state.gym){window.addEventListener('popstate',function(){setTimeout(on,0);});setTimeout(on,700);}else on();
}
// Days with anything logged by the person who had this part before
function logged(id){return about(Journal.snapshot()).days[id]||0;}
// Or anything else worth keeping: weigh-ins, or check-offs in a plan
function used(id){
  return about(Journal.snapshot()).some[id]||Object.keys(PLANS).some(function(p){
    var d=read(key(PLANS[p].key,id)).done||{};return Object.keys(d).some(function(k){return d[k]===true||!!d[k]&&Object.keys(d[k]).some(function(x){return d[k][x];});});
  });
}
/* Clears a part for somebody new. The lists are emptied, not removed: a list that is gone altogether looks like something
   the browser lost, and syncing would bring it back */
function wipe(id){
  Object.keys(PLANS).forEach(function(p){localStorage.removeItem(key(PLANS[p].key,id));});localStorage.removeItem(key('lehocky_started',id));
  return write(key('lehocky_journal',id),{v:1,e:{},runs:{},from:{}})&&write(key('lehocky_bodyweight',id),{})&&write(key('lehocky_goals',id),{});
}
// The stored anchor remains the first lifting Monday. Recovery occupies the preceding week.
function initialGarageWeek(id){
  const day=today();
  return id==='ring' && day>='2026-12-28' && day<='2027-01-10';
}
function garageStart(id){
  if(initialGarageWeek(id))return '2027-01-11';
  const now=new Date(), monday=Journal.monday(now);
  monday.setDate(monday.getDate()+(now.getDay()===0?14:7));
  return Journal.dayStr(monday);
}
function create(id,p,fresh){
  if(fresh&&!wipe(id))return false;
  var l=read(LIST);if(!l[id]||fresh)l[id]={at:Date.now()};l[id].p=p;if(!write(LIST,l))return false;
  var k=key(PLANS[p].key,id);
  if(!localStorage.getItem(k)){
    var d=new Date(),mon=Journal.monday(d),wd=d.getDay();if(wd===0||wd===6&&p!=='garage')mon.setDate(mon.getDate()+7);
    if(!write(k,{week:p==='garage'?0:1,done:{},skipped:{},programStart:p==='garage'?garageStart(id):Journal.dayStr(mon),weekOverride:false}))return false;
  }
  return true;
}

var ICON={moon:'<path d="M20 4.6A12.4 12.4 0 1 0 27.6 20A10 10 0 1 1 20 4.6Z"/>',shield:'<path d="M16 3C12.4 5.6 8.4 7 4.6 7.2V15.6C4.6 22.4 9.8 26.6 16 30C22.2 26.6 27.4 22.4 27.4 15.6V7.2C23.6 7 19.6 5.6 16 3Z"/>',water:'<path class="st" d="M3 11C8 6.6 12 7.4 16 11S24.5 14.8 29 10.6M3 21C8 16.6 12 17.4 16 21S24.5 24.8 29 20.6"/>',joy:'<path d="M16 28C5 20.5 3 15.5 3 11.6C3 7.6 6 5 9.4 5C12.2 5 14.7 6.6 16 9C17.3 6.6 19.8 5 22.6 5C26 5 29 7.6 29 11.6C29 15.5 27 20.5 16 28Z"/>',ring:'<circle class="st" cx="16" cy="16" r="12"/>'};
function icon(p){return '<svg viewBox="0 0 32 32" aria-hidden="true">'+ICON[p]+'</svg>';}

// ── The sheet: pick a person, or set one up ──
var own=null,back=null;
function close(){if(window.Log)Log.closeSheet();else if(own){own.remove();own=null;if(back&&back.isConnected)back.focus({preventScroll:true});}}
function sheet(label,html){
  var again=!!document.querySelector('.sheet-wrap'),at=Date.now(),box=put(label,'<div class="who">'+html+'</div>');
  // One question right after another: the second half of a double press must not answer the next one
  if(again)box.addEventListener('click',function(e){if(Date.now()-at<500&&!e.target.closest('.sheet-x')){e.stopPropagation();e.preventDefault();}},true);
  return box;
}
function put(label,html){
  if(window.Log)return Log.openSheet(label,html);
  close();back=document.activeElement;own=document.createElement('div');own.className='sheet-wrap';own.style.inset='0';
  own.innerHTML='<div class="sheet" role="dialog" aria-label="'+Journal.esc(label)+'">'+html+'</div>';document.body.appendChild(own);
  own.addEventListener('click',function(e){if(e.target===own||e.target.closest('.sheet-x'))close();});
  own.addEventListener('keydown',function(e){Journal.round(own,e);if(e.key==='Escape')close();e.stopPropagation();});
  return own.firstChild;
}
function top(h,p){return '<div class="sheet-top"><div><h2>'+h+'</h2>'+(p?'<p class="sheet-goal">'+p+'</p>':'')+'</div><button type="button" class="sheet-x">Close</button></div>';}
function last(id){
  var d=Object.keys(Journal.trained(id)).sort().pop(),n=d?Math.round((Journal.toDate(today())-Journal.toDate(d))/864e5):0;
  return !d?'nothing logged yet':n<=0?'trained today':n===1?'trained yesterday':'last trained '+Journal.toDate(d).toLocaleDateString('en-US',n<7?{weekday:'long'}:{month:'short',day:'numeric'});
}
function row(id,note){return '<button type="button" class="fam-row p-'+id+'" data-who="'+id+'"'+(setUp(id)?' aria-pressed="'+(id===me)+'"':'')+'>'+icon(id)+'<b>'+Journal.esc(call(id))+'</b><span>'+note+'</span></button>';}
/* same: what to do when the person already on screen is picked. Runs inside the press, so sound is allowed to start */
function choose(same){
  var on=people(),rest=OTHERS.filter(function(id){return on.indexOf(id)<0&&name(id);}),free=OTHERS.filter(function(id){return !name(id)&&on.indexOf(id)<0;});
  if(on.length<2&&!rest.length){add();return;}
  var box=sheet("Who's working out?",top("Who's working out?",'Everyone has their own plan, weights and history.')+
    '<div class="who-rows">'+on.map(function(id){return row(id,PLANS[planOf(id)].name+', '+last(id));}).join('')+rest.map(function(id){return row(id,'Set up a plan');}).join('')+'</div>'+
    (free.length?'<div class="sheet-foot"><button type="button" data-add>Add someone</button></div>':''));
  box.addEventListener('click',function(e){
    var b=e.target.closest('[data-who],[data-add]');if(!b)return;
    if(!b.dataset.who)add();
    else if(!setUp(b.dataset.who))pickPlan(b.dataset.who);
    else if(b.dataset.who===me){set(me);close();if(same)same();}
    else leave(b.dataset.who);
  });
  box.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
function pickPlan(id,fresh,n){
  var box=sheet('Pick a plan',top('Pick a plan for '+Journal.esc(n||call(id)),(fresh&&used(id)?'What was saved on '+LABEL[id]+' before is erased. ':'')+'Each plan keeps its own history. Any plan can be opened later.')+
    '<div class="who-rows">'+['lifting','hyrox','garage'].map(function(p){return '<button type="button" class="fam-row bare" data-plan="'+p+'"><b>'+PLANS[p].name+'</b><span>'+PLANS[p].about+'</span></button>';}).join('')+'</div>');
  box.addEventListener('click',function(e){var b=e.target.closest('[data-plan]');if(b&&(!n||named(id,n))&&create(id,b.dataset.plan,fresh))leave(id,b.dataset.plan);});
  box.querySelector('[data-plan]').focus({preventScroll:true});
}
function named(id,n){return rename(function(x){x[id]=n;});}
// Somebody had this part before, and their history is still here
function before(id,n){
  var d=logged(id),days=d+(d===1?' day':' days')+' logged';
  var box=sheet('Used before',top(LABEL[id]+' has a history',(d?days+' on this part before':'Body weight or check-offs were saved on this part before')+'. Is '+Journal.esc(n)+' the same person?')+
    '<div class="who-rows"><button type="button" class="fam-row bare" data-keep><b>Yes, bring it back</b><span>'+(d?days:'Nothing is lost')+'</span></button>'+
    '<button type="button" class="fam-row bare" data-fresh><b>No, start fresh</b><span>Erases what was saved on '+LABEL[id]+'</span></button></div>');
  box.addEventListener('click',function(e){
    if(e.target.closest('[data-keep]')){if(named(id,n))leave(id,planOf(id));}
    else if(e.target.closest('[data-fresh]'))pickPlan(id,true,n);
  });
  box.querySelector('[data-keep]').focus({preventScroll:true});
}
function parts(ids,on){return '<fieldset><legend>Their part of the crest</legend><div>'+ids.map(function(id){return '<label class="p-'+id+'"><input type="radio" name="part" value="'+id+'"'+(id===on?' checked':'')+'>'+icon(id)+'<span>'+LABEL[id]+'</span></label>';}).join('')+'</div></fieldset>';}
function add(){
  var free=OTHERS.filter(function(id){return !name(id)&&!(id===me);}),first=me==='ring'&&!name('ring');
  var box=sheet('Add someone',top('Add someone','They get a plan, weights and history of their own.'+(first?' Everything saved so far stays yours.':''))+
    '<form class="who-form" novalidate>'+(first?'<label>Your name<input name="mine" maxlength="24" autocomplete="off"></label>':'')+'<label>Their name<input name="theirs" maxlength="24" autocomplete="off"></label>'+
    parts(free,free.filter(function(id){return !setUp(id);})[0]||free[0])+
    '<p class="sheet-err" role="alert"></p><div class="sheet-foot"><button type="submit" class="go">Next: pick a plan</button></div></form>');
  var f=box.querySelector('form');
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var a=first?f.mine.value.trim():'',n=f.theirs.value.trim(),part=f.querySelector('[name=part]:checked').value;
    if(first&&!a||!n){box.querySelector('.sheet-err').textContent=first&&!a?'Type your own name too, so you can tell the two apart.':'Type a name first.';f[first&&!a?'mine':'theirs'].focus();return;}
    var old=setUp(part);
    if(!rename(function(x){if(!old)x[part]=n;if(a)x.ring=a;}))return;
    label();if(old&&used(part))before(part,n);else pickPlan(part,old,old?n:'');
  });
  f.querySelector('input').focus({preventScroll:true});
}

/* ── Two devices, or a device and a backup file, each with people of their own. Before anything is put together: who is who? ──
   A part of the crest only says where records are kept. The same part can be one person here and somebody else there */
function about(map){
  function p(k){var o=null;try{o=JSON.parse(map[k]);}catch(e){}return o&&typeof o==='object'?o:{};}
  var out={names:p('lehocky_family').n||{},on:{},days:{},some:{}},l=p(LIST);
  ['ring'].concat(OTHERS).forEach(function(id){
    var e=p(key('lehocky_journal',id)).e||{},d={};Object.keys(e).forEach(function(k){if(e[k]&&e[k].d)d[e[k].d]=1;});
    out.days[id]=Object.keys(d).length;
    out.some[id]=out.days[id]>0||Object.keys(p(key('lehocky_bodyweight',id)).w||{}).length>0;
    out.on[id]=id==='ring'?out.some[id]:!!l[id];
  });
  return out;
}
function same(a,b){a=String(a||'').trim().toLowerCase();return !!a&&a===String(b||'').trim().toLowerCase();}
// Whose records in "from" could end up with the wrong person in "to". sure: ask about the first person even when nobody has a name
function mixed(from,to,sure){
  var several=OTHERS.some(function(id){return from.on[id]||to.on[id];});
  return ['ring'].concat(OTHERS).filter(function(id){
    var a=from.names[id],b=to.names[id];
    if(!from.on[id]||same(a,b))return false;
    if(id==='ring')return (to.some.ring||OTHERS.some(function(x){return to.on[x];}))&&(!!sure||several||!!a&&!!b);
    return to.on[id]||!!b||['ring'].concat(OTHERS).some(function(x){return same(a,to.names[x]);});
  });
}
// Asks about each of them in turn, then hands over who goes where, and the names of anyone new
function whose(ids,from,to,where,done){
  var moves={},fresh={},left=ids.slice();
  function taken(x,id){return Object.keys(moves).some(function(k){return moves[k]===x;})||x!==id&&from.on[x]&&left.indexOf(x)<0&&!moves[x];}
  function next(){
    if(!left.length){close();done(moves,fresh);return;}
    var id=left[0],n=from.days[id],days=n+(n===1?' day':' days'),as=from.names[id];
    var list=['ring'].concat(OTHERS).filter(function(x){return (to.on[x]||to.names[x])&&!taken(x,id);});
    var free=OTHERS.concat('ring').filter(function(x){return !to.on[x]&&!to.names[x]&&!taken(x,id)&&(x===id||!from.on[x]&&!from.names[x]);});      // the ring too, when nobody uses it
    var box=sheet('Whose workouts are these?',top('Whose workouts are these?',(n?days+' logged ':'Someone set up ')+where+(as?' as '+Journal.esc(as):'')+'. Pick the person, so nobody\'s history gets mixed up.')+
      '<div class="who-rows">'+list.map(function(x){return '<button type="button" class="fam-row p-'+x+'" data-is="'+x+'">'+icon(x)+'<b>'+Journal.esc(to.names[x]||(x==='ring'?'Main profile':LABEL[x]))+'</b><span>'+(to.days[x]?to.days[x]+(to.days[x]===1?' day':' days')+' logged':'No workouts yet')+'</span></button>';}).join('')+'</div>'+
      (free.length?'<div class="sheet-foot"><button type="button" data-new>Someone else</button></div>':'<p class="sheet-goal">Every part of the crest is taken. If it\'s none of these people, close this and nothing changes.</p>'));
    box.addEventListener('click',function(e){
      var b=e.target.closest('[data-is],[data-new]');if(!b)return;
      if(b.dataset.is)put(id,b.dataset.is);else someone(id,free,as);
    });
    var f=box.querySelector('[data-is],[data-new]');if(f)f.focus({preventScroll:true});
  }
  function put(id,x,n){moves[id]=x;if(n)fresh[x]=n;left.shift();next();}
  function someone(id,free,as){
    var box=sheet('Someone else',top('Someone else','They keep their own plan, weights and history.')+'<form class="who-form" novalidate><label>Their name<input name="theirs" maxlength="24" autocomplete="off"></label>'+parts(free,free.indexOf(id)<0?free[0]:id)+
      '<p class="sheet-err" role="alert"></p><div class="sheet-foot"><button type="submit" class="go">Next</button></div></form>'),f=box.querySelector('form');
    f.theirs.value=as||'';
    f.addEventListener('submit',function(e){
      e.preventDefault();var n=f.theirs.value.trim();
      if(!n){box.querySelector('.sheet-err').textContent='Type a name first.';f.theirs.focus();return;}
      put(id,f.querySelector('[name=part]:checked').value,n);
    });
    f.theirs.focus({preventScroll:true});
  }
  next();
}
// After people here moved to other parts, this screen follows its own
function follow(moves){
  var h=read(HERE),p={};h.id=moves[h.id||'ring']||h.id||'ring';
  var l=h.p&&typeof h.p==='object'?h.p:{};
  Object.keys(l).forEach(function(k){if(!moves[k]||moves[k]===k)p[k]=l[k];});Object.keys(l).forEach(function(k){if(moves[k])p[moves[k]]=l[k];});      // whoever moves goes last
  h.p=p;h.day=today();return write(HERE,h);
}

// ── The button in the header ──
var btn=null;
function label(){
  if(!btn)return;var n=name(me)||(many()?call(me):'');
  btn.innerHTML=icon(me)+'<span></span>';btn.lastChild.textContent=n||'Profiles';btn.className='icon-btn who-btn p-'+me;
  btn.setAttribute('aria-label',n?n+' is working out. Switch person':'Profiles: add someone');
}
var nav=document.querySelector('.plan-switch');
if(nav){
  btn=document.createElement('button');btn.type='button';btn.addEventListener('click',function(){choose();});
  nav.insertAdjacentElement('afterend',btn);label();
  document.addEventListener('gym:family',label);
}
// Coming back to a page the browser kept: it may still show the person before
window.addEventListener('pageshow',function(e){if(e.persisted&&stored()!==me)location.reload();});

window.Who={initialGarageWeek,garageStart,me:me,key:key,stem:stem,owner:owner,others:OTHERS,name:name,call:call,people:people,many:many,has:setUp,icon:icon,label:LABEL,choose:choose,go:leave,set:set,about:about,mixed:mixed,whose:whose,follow:follow,settled:settled,
  asked:function(){return read(HERE).day===today();},closeSheet:close,plans:PLANS};
})();
