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
  garage:{file:'garage.html',key:'lehocky_garage_state',name:'Garage',about:'Three days of lifting, three of easy cardio'}};
function read(k){var o=null;try{o=JSON.parse(localStorage.getItem(k));}catch(e){}return o&&typeof o==='object'?o:{};}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){if(window.gymToast)gymToast("Couldn't save. This browser's storage is full or turned off.",true);return false;}}
function names(){var n=read('lehocky_family').n;return n&&typeof n==='object'?n:{};}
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
  var open=!!(history.state&&history.state.gym),gone=false;
  function on(){
    if(gone)return;gone=true;
    var here=location.pathname.split('/').pop()||'index.html',to=plan||p?PLANS[p||planOf(id)].file:here;
    if(here===to){if(hash)history.replaceState(null,'',hash);location.reload();}else location.href=to+(hash||'');
  }
  close();
  if(open){window.addEventListener('popstate',function(){setTimeout(on,0);});setTimeout(on,700);}else on();      // the Back button's own step comes out of the way first
  return true;
}
// A new person starts at week 1. On a rest day at the end of the week that is the Monday to come
function create(id,p){
  var l=read(LIST);if(!l[id])l[id]={at:Date.now()};l[id].p=p;if(!write(LIST,l))return false;
  var k=key(PLANS[p].key,id);
  if(!localStorage.getItem(k)){
    var d=new Date(),mon=Journal.monday(d),wd=d.getDay();if(wd===0||wd===6&&p!=='garage')mon.setDate(mon.getDate()+7);
    if(!write(k,{week:1,done:{},skipped:{},programStart:Journal.dayStr(mon),weekOverride:false}))return false;
  }
  return true;
}

var ICON={moon:'<path d="M20 4.6A12.4 12.4 0 1 0 27.6 20A10 10 0 1 1 20 4.6Z"/>',shield:'<path d="M16 3C12.4 5.6 8.4 7 4.6 7.2V15.6C4.6 22.4 9.8 26.6 16 30C22.2 26.6 27.4 22.4 27.4 15.6V7.2C23.6 7 19.6 5.6 16 3Z"/>',water:'<path class="st" d="M3 11C8 6.6 12 7.4 16 11S24.5 14.8 29 10.6M3 21C8 16.6 12 17.4 16 21S24.5 24.8 29 20.6"/>',joy:'<path d="M16 28C5 20.5 3 15.5 3 11.6C3 7.6 6 5 9.4 5C12.2 5 14.7 6.6 16 9C17.3 6.6 19.8 5 22.6 5C26 5 29 7.6 29 11.6C29 15.5 27 20.5 16 28Z"/>',ring:'<circle class="st" cx="16" cy="16" r="12"/>'};
function icon(p){return '<svg viewBox="0 0 32 32" aria-hidden="true">'+ICON[p]+'</svg>';}

// ── The sheet: pick a person, or set one up ──
var own=null,back=null;
function close(){if(window.Log)Log.closeSheet();else if(own){own.remove();own=null;if(back&&back.isConnected)back.focus({preventScroll:true});}}
function sheet(label,html){
  html='<div class="who">'+html+'</div>';
  if(window.Log)return Log.openSheet(label,html);
  close();back=document.activeElement;own=document.createElement('div');own.className='sheet-wrap';own.style.inset='0';
  own.innerHTML='<div class="sheet" role="dialog" aria-label="'+Journal.esc(label)+'">'+html+'</div>';document.body.appendChild(own);
  own.addEventListener('click',function(e){if(e.target===own||e.target.closest('.sheet-x'))close();});
  own.addEventListener('keydown',function(e){if(e.key==='Escape')close();e.stopPropagation();});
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
function pickPlan(id){
  var box=sheet('Pick a plan',top('Pick a plan for '+Journal.esc(call(id)),'It starts at week 1 with its own history. Any plan can be opened later.')+
    '<div class="who-rows">'+['lifting','hyrox','garage'].map(function(p){return '<button type="button" class="fam-row" data-plan="'+p+'"><b>'+PLANS[p].name+'</b><span>'+PLANS[p].about+'</span></button>';}).join('')+'</div>');
  box.addEventListener('click',function(e){var b=e.target.closest('[data-plan]');if(b&&create(id,b.dataset.plan))leave(id,b.dataset.plan);});
  box.querySelector('[data-plan]').focus({preventScroll:true});
}
function add(){
  var free=OTHERS.filter(function(id){return !name(id)&&!(id===me);}),first=!name('ring');
  var box=sheet('Add someone',top('Add someone','They get a plan, weights and history of their own.'+(first?' Everything saved so far stays yours.':''))+
    '<form class="who-form" novalidate>'+(first?'<label>Your name<input name="mine" maxlength="24" autocomplete="off"></label>':'')+'<label>Their name<input name="theirs" maxlength="24" autocomplete="off"></label>'+
    '<fieldset><legend>Their part of the crest</legend><div>'+free.map(function(id,i){return '<label class="p-'+id+'"><input type="radio" name="part" value="'+id+'"'+(i?'':' checked')+'>'+icon(id)+'<span>'+LABEL[id]+'</span></label>';}).join('')+'</div></fieldset>'+
    '<p class="sheet-err" role="alert"></p><div class="sheet-foot"><button type="submit" class="go">Next: pick a plan</button></div></form>');
  var f=box.querySelector('form');
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var a=first?f.mine.value.trim():'',n=f.theirs.value.trim(),part=f.querySelector('[name=part]:checked').value;
    if(first&&!a||!n){box.querySelector('.sheet-err').textContent=first&&!a?'Type your own name too, so you can tell the two apart.':'Type a name first.';f[first&&!a?'mine':'theirs'].focus();return;}
    if(!Family.change(function(x){x.n[part]=n;if(a)x.n.ring=a;}))return;
    label();pickPlan(part);
  });
  f.querySelector('input').focus({preventScroll:true});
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

window.Who={me:me,key:key,stem:stem,owner:owner,others:OTHERS,name:name,call:call,people:people,many:many,has:setUp,icon:icon,label:LABEL,choose:choose,go:leave,set:set,
  asked:function(){return read(HERE).day===today();},closeSheet:close,plans:PLANS};
})();
