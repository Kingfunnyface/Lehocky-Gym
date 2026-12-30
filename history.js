/* ══ LEHOCKY GYM: history. A small crest for every day, progress on every lift, and backups ══ */
(function(){
"use strict";
var J=Journal,esc=J.esc,$=function(id){return document.getElementById(id);};
function num(v){return typeof v==='number'&&isFinite(v);}
function nice(s,o){return J.toDate(s).toLocaleDateString('en-US',o||{month:'short',day:'numeric',year:J.toDate(s).getFullYear()===new Date().getFullYear()?undefined:'numeric'});}
function plural(n,w){return n+' '+w+(n===1?'':'s');}
var toastTimer;
window.gymToast=function(text,bad){
  var t=document.querySelector('.toast');if(t)t.remove();
  t=document.createElement('div');t.className='toast'+(bad?' bad':'');t.setAttribute('role','status');t.textContent=text;
  document.body.appendChild(t);clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.remove();},bad?7000:4200);
};
function weighIns(){try{return (JSON.parse(localStorage.getItem(Who.key('lehocky_bodyweight')))||{}).w||{};}catch(e){return {};}}
function clock(s){var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x;}

// ── Days ──
var today=J.dayStr(new Date()),byDay={},picked=null,weeks=8;
function pct(list){                                         // how much got done: the best workout that day
  var p=null;
  list.forEach(function(x){if(x.k==='day')p=Math.max(p||0,x.total?x.done/x.total:Math.min(1,x.done/6));});
  return p;
}
// Shield, moon and water for each day: the water stands as high as the work that got done
var SHIELD='M20 2.5C15 6 9.5 7.8 4 8V20C4 30.5 11 37 20 42C29 37 36 30.5 36 20V8C30.5 7.8 25 6 20 2.5Z',shapes=0;
function badge(p){
  var id='sh'+(++shapes),y=(p===null?0:42-Math.max(.14,Math.min(1,p))*25).toFixed(1);
  return '<svg viewBox="0 0 40 44" aria-hidden="true"><path class="sh" d="'+SHIELD+'"/>'+(p===null?'':
    '<clipPath id="'+id+'"><path d="'+SHIELD+'"/></clipPath><path class="wa" clip-path="url(#'+id+')" d="M2 '+y+'q4.5 -3 9 0t9 0t9 0t9 0V44H2Z"/>'+
    '<path class="mo" d="M22.5 9.3A8.2 8.2 0 1 0 28 19.4A6.7 6.7 0 1 1 22.5 9.3Z"/><path class="sh rim" d="'+SHIELD+'"/>')+'</svg>';
}
function gather(){byDay={};J.all().forEach(function(x){(byDay[x.d]=byDay[x.d]||[]).push(x);});}
function drawCal(){
  var now=new Date(),mon=J.monday(now),h='',w=weighIns(),days=J.all('day');
  function since(n){var d=new Date();d.setDate(d.getDate()-n);var s=J.dayStr(d);return days.filter(function(x){return x.d>s;}).length;}
  var thisWeek=days.filter(function(x){return x.d>=J.dayStr(mon);}).length;
  h+='<h2>Your training</h2><p class="hist-sum"><b>'+plural(thisWeek,'workout')+'</b> this week, <b>'+since(30)+'</b> in the last 30 days, <b>'+days.length+'</b> in all.</p><div class="cal"><span></span>'+
    J.DAYS.map(function(d){return '<span class="wd">'+d+'</span>';}).join('');
  for(var i=0;i<weeks;i++){
    var m=new Date(mon);m.setDate(m.getDate()-7*i);
    h+='<span>'+nice(J.dayStr(m),{month:'short',day:'numeric'})+'</span>';
    for(var k=0;k<7;k++){
      var d=new Date(m);d.setDate(d.getDate()+k);
      var s=J.dayStr(d),list=byDay[s]||[],p=pct(list),any=list.length||w[s];
      h+='<button type="button" data-d="'+s+'" class="'+(s>today?'future':p===null&&any?'rec':p!==null?'has':'')+(s===today?' today':'')+'" aria-pressed="'+(s===picked)+'"'+(any?'':' disabled')+' aria-label="'+nice(s,{weekday:'long',month:'long',day:'numeric'})+(p!==null?', '+Math.round(p*100)+'% done':any?', logged':', nothing logged')+'">'+badge(p)+'</button>';
    }
  }
  h+='</div>';
  var first=Object.keys(byDay).sort()[0],oldest=new Date(mon);oldest.setDate(oldest.getDate()-7*(weeks-1));
  if(first&&first<J.dayStr(oldest))h+='<button type="button" class="plain-btn cal-more">Show earlier weeks</button>';
  $('calCol').innerHTML=h;
}
function drawDay(){
  var c=$('dayCol'),list=byDay[picked]||[],w=weighIns()[picked];
  if(!picked){c.innerHTML='<h2>Nothing logged yet</h2><p class="hist-sum">Check off an exercise or log a set on any plan and the day shows up here. The water in each shield rises with how much of the workout you finished.</p>';return;}
  var h='<h2>'+nice(picked,{weekday:'long',month:'long',day:'numeric'})+'</h2>';
  var groups={};list.forEach(function(x){var g=x.p+'|'+x.key.split('|')[1]+'|'+x.slot;(groups[g]=groups[g]||[]).push(x);});
  Object.keys(groups).forEach(function(g){
    var a=groups[g],day=a.filter(function(x){return x.k==='day';})[0],sets=a.filter(function(x){return x.k==='sets';}),res=a.filter(function(x){return x.k==='result';})[0];
    var title=(day&&day.title)||(res&&res.title)||J.PLANS[a[0].p]+' workout',seen={};
    h+='<div class="day-part"><header><b>'+esc(title)+'</b><span>'+J.PLANS[a[0].p]+', week '+esc(String(a[0].slot).split('-')[0])+(day&&day.total>1?', '+Number(day.done)+' of '+Number(day.total)+' done':'')+'</span></header>';
    if(res){
      var o=[];if(num(res.secs))o.push(clock(res.secs));if(num(res.rounds))o.push(plural(res.rounds,'round'));if(num(res.miles))o.push(res.miles+' mi');
      if(o.length)h+='<div class="entry res"><span>Result</span><span>'+o.join(', ')+'</span></div>';
      if(res.note)h+='<p class="entry-note">'+esc(res.note)+'</p>';
    }
    sets.forEach(function(x){seen[J.norm(x.name)]=1;h+='<div class="entry"><span>'+esc(x.name)+'</span><span>'+esc(J.fmtSets(x))+'</span></div>';});
    if(day)day.items.forEach(function(it){if(!seen[J.norm(it[0])])h+='<div class="entry"><span>'+esc(it[0])+'</span><span>'+esc(it[1])+'</span></div>';});
    if(day&&!day.items.length&&!sets.length)h+='<p class="entry-note">Checked off before History existed, so the details weren\'t saved.</p>';
    h+='<button type="button" class="text-btn" data-del="'+esc(g)+'">Delete this workout from History</button></div>';
  });
  if(w)h+='<div class="day-part"><div class="entry"><span>Body weight</span><span>'+esc(w)+' lb</span></div></div>';
  c.innerHTML=h;
}
$('calCol').addEventListener('click',function(e){
  if(e.target.closest('.cal-more')){weeks+=12;drawCal();return;}
  var b=e.target.closest('button[data-d]');if(!b)return;
  picked=b.dataset.d;drawCal();drawDay();
  var again=$('calCol').querySelector('[data-d="'+picked+'"]');if(again)again.focus({preventScroll:true});
  if(innerWidth<=820)$('dayCol').scrollIntoView({behavior:'smooth',block:'start'});
});
$('dayCol').addEventListener('click',function(e){
  var b=e.target.closest('[data-del]');if(!b||!confirm('Delete this workout and its sets from History?'))return;
  (byDay[picked]||[]).forEach(function(x){if(x.p+'|'+x.key.split('|')[1]+'|'+x.slot===b.dataset.del)J.remove(x.key);});
  refresh();
});

// ── Lifts ──
var lift=null;
function liftGroups(){
  var g={};J.all('sets').forEach(function(x){if(x.s.length){var n=J.norm(x.name);(g[n]=g[n]||{name:x.name.replace(/\s+—.*$/,''),list:[]}).list.push(x);}});
  return Object.keys(g).map(function(n){return Object.assign({id:n},g[n]);}).sort(function(a,b){return b.list.length-a.list.length||(a.name<b.name?-1:1);});
}
function topLine(name){
  var b=J.best(name);
  return b.heavy?J.fmtSet(b.heavy.s,b.heavy.u):b.most?J.fmtSet(b.most.s,b.most.u):'';
}
function drawLifts(){
  var g=liftGroups(),c=$('liftCol');
  if(!g.length){c.innerHTML='<h2>No sets logged yet</h2><p class="hist-sum">Tap "Log sets" next to any exercise on Lifting or Garage. Your bests and progress show up here.</p>';$('liftDetail').innerHTML='';return;}
  if(!g.some(function(x){return x.id===lift;}))lift=g[0].id;
  c.innerHTML='<h2>Lifts</h2><p class="hist-sum">Your best on each, most-trained first.</p>'+g.map(function(x){
    return '<button type="button" data-l="'+esc(x.id)+'" aria-pressed="'+(x.id===lift)+'"><b>'+esc(x.name)+'</b><i>'+plural(x.list.length,'day')+', last '+nice(x.list[x.list.length-1].d)+'</i><em>'+esc(topLine(x.name))+'</em></button>';
  }).join('');
  drawLift(g.filter(function(x){return x.id===lift;})[0]);
}
function drawLift(g){
  var c=$('liftDetail'),b=J.best(g.name),h='<h2>'+esc(g.name)+'</h2><div class="recs">';
  if(b.heavy)h+='<div><b>'+esc(J.fmtSet(b.heavy.s,b.heavy.u))+'</b>Heaviest, '+nice(b.heavy.d)+'</div>';
  if(b.est)h+='<div><b>'+Math.round(b.est.v)+' lb</b>Estimated one-rep max</div>';
  if(b.most&&!b.heavy)h+='<div><b>'+esc(J.fmtSet(b.most.s,b.most.u))+'</b>Best, '+nice(b.most.d)+'</div>';
  h+='</div>';
  // One line: the heaviest set each day, or the most reps when there is no weight
  var byW=!!b.heavy,pts=[];
  g.list.forEach(function(x){
    var v=null;x.s.forEach(function(s){var y=byW?s[0]:s[1];if(num(y)&&y>0&&(v===null||y>v))v=y;});
    if(v!==null){var l=pts[pts.length-1];if(l&&l.d===x.d){if(v>l.v){l.v=v;l.x=x;}}else pts.push({d:x.d,v:v,x:x});}
  });
  if(pts.length>1)h+='<h3>'+(byW?'Heaviest set each day (lb)':'Best set each day')+'</h3><div class="chart"></div><p class="lift-tip" aria-live="polite"></p>';
  else if(pts.length)h+='<p class="sub">Log it on one more day and a progress chart appears here.</p>';
  h+='<h3>Every session</h3>'+g.list.slice().reverse().map(function(x){return '<div class="entry"><span>'+nice(x.d)+'</span><span>'+esc(J.fmtSets(x))+'</span></div>';}).join('');
  c.innerHTML=h;
  if(pts.length>1)chart(c.querySelector('.chart'),c.querySelector('.lift-tip'),pts);
}
function chart(host,tip,pts){
  var W=760,H=innerWidth<=820?420:300,L=innerWidth<=820?66:52,R=26,T=30,B=innerWidth<=820?44:32;
  var t=pts.map(function(p){return J.toDate(p.d).getTime();}),v=pts.map(function(p){return p.v;}),lo=Math.min.apply(null,v),hi=Math.max.apply(null,v);
  var step=[1,2,5,10,20,25,50,100,200].filter(function(s){return (hi-lo||1)/s<=4;})[0]||500,y0=Math.max(0,Math.floor(lo/step)*step-(lo%step?0:step)),y1=Math.ceil(hi/step)*step;if(y1===y0)y1+=step;
  function X(i){return L+(t[i]-t[0])/(t[t.length-1]-t[0])*(W-L-R);}
  function Y(q){return T+(y1-q)/(y1-y0)*(H-T-B);}
  var s='<svg class="lift-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Went from '+v[0]+' to '+v[v.length-1]+' across '+pts.length+' days. Best '+hi+'.">';
  for(var q=y0;q<=y1+.001;q+=step)s+='<line class="g" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(q)+'" y2="'+Y(q)+'"/><text x="'+(L-10)+'" y="'+(Y(q)+5)+'" text-anchor="end">'+q+'</text>';
  s+='<text x="'+L+'" y="'+(H-6)+'">'+nice(pts[0].d)+'</text><text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end">'+nice(pts[pts.length-1].d)+'</text>';
  s+='<line class="cross" x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'" visibility="hidden"/><polyline class="ln" points="'+pts.map(function(p,i){return X(i).toFixed(1)+','+Y(p.v).toFixed(1);}).join(' ')+'"/>';
  var bi=v.indexOf(hi);
  pts.forEach(function(p,i){if(i===bi||pts.length<=30)s+='<circle class="dot'+(i===bi?' top':'')+'" cx="'+X(i)+'" cy="'+Y(p.v)+'" r="'+(i===bi?7:4.5)+'"/>';});
  s+='<text class="toplbl" x="'+Math.min(W-R-20,Math.max(L+20,X(bi)))+'" y="'+(Y(hi)-13)+'" text-anchor="middle">'+hi+'</text></svg>';
  host.innerHTML=s;
  var svg=host.firstChild,cross=svg.querySelector('.cross');
  function show(i){cross.setAttribute('x1',X(i));cross.setAttribute('x2',X(i));cross.setAttribute('visibility','visible');tip.textContent=nice(pts[i].d)+': '+J.fmtSets(pts[i].x);}
  svg.addEventListener('pointermove',function(e){
    var r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,n=0;
    pts.forEach(function(p,i){if(Math.abs(X(i)-x)<Math.abs(X(n)-x))n=i;});show(n);
  });
  show(pts.length-1);cross.setAttribute('visibility','hidden');
}
$('liftCol').addEventListener('click',function(e){
  var b=e.target.closest('[data-l]');if(!b)return;
  lift=b.dataset.l;var y=$('liftCol').scrollTop;drawLifts();$('liftCol').scrollTop=y;
  [].forEach.call($('liftCol').querySelectorAll('[data-l]'),function(x){if(x.dataset.l===lift)x.focus({preventScroll:true});});
  if(innerWidth<=820)$('liftDetail').scrollIntoView({behavior:'smooth',block:'start'});
});

// ── Backup ──
var pending=null;
function lastBackup(){try{return localStorage.getItem('lehocky_backup_at');}catch(e){return null;}}
function drawBackup(){
  var at=lastBackup(),undo=null,days=J.loggedDays();try{undo=localStorage.getItem('lehocky_undo');}catch(e){}
  var ago=at?Math.round((J.toDate(today)-J.toDate(at))/864e5):null;
  $('backup').innerHTML='<div class="hist-col"><h2>Save a backup</h2>'+
    '<p>One file with '+(Who.many()?"everyone's":'your')+' history, weigh-ins and place in each plan. Clearing this browser erases everything, so save one every couple of weeks. It includes body weight, so keep the file somewhere private.</p>'+
    '<p class="status">'+(at?'Last backup: '+(ago<=0?'today':ago===1?'yesterday':ago+' days ago'):'No backup saved from this device yet')+'. '+plural(days,'day')+' logged here.</p>'+
    '<div class="back-btns"><button type="button" class="plain-btn main" id="saveBtn">Save backup file</button></div></div>'+
    '<div class="hist-col"><h2>Load a backup</h2><p>Use this on a new device, or to bring your phone\'s workouts onto the TV. You choose whether to add the file to what\'s here or replace it.</p>'+
    '<div class="back-btns"><label class="plain-btn file-btn">Choose backup file<input class="vh" type="file" id="fileIn" accept=".json,application/json,text/plain"></label>'+
    (undo?'<button type="button" class="plain-btn" id="undoBtn">Undo the last load</button>':'')+'</div><div id="choice" aria-live="polite"></div></div>';
  $('saveBtn').onclick=save;$('fileIn').onchange=pick;if(undo)$('undoBtn').onclick=function(){if(confirm('Put this device back to how it was before the last load? Anything logged since then is lost.')){hush();gymToast(J.undo()?'Put back':"Couldn't undo that",false);refresh();}};
}
function marked(){try{localStorage.setItem('lehocky_backup_at',today);}catch(e){}drawBackup();}
function save(){
  var name='lehocky-gym-'+today+'.json',text=J.backupText(),file=null;
  try{file=new File([text],name,{type:'application/json'});}catch(e){}
  // Phones: the share sheet can put it in Files or Drive. Everywhere else: a normal download.
  if(file&&matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
    navigator.share({files:[file],title:name}).then(marked,function(e){if(e.name!=='AbortError')download(text,name);});
  }else download(text,name);
}
function download(text,name){
  var a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},10000);
  marked();gymToast('Backup saved to your downloads');
}
function pick(e){
  var f=e.target.files[0];if(!f)return;
  e.target.value='';
  f.text().then(function(text){
    pending=f.size<2e7?J.readBackup(text):null;
    if(!pending){$('choice').innerHTML='<div class="choice"><b>That isn\'t a Lehocky Gym backup</b><p>Pick a file named like lehocky-gym-2027-01-11.json. Nothing here was changed.</p></div>';return;}
    var when=/^\d{4}-\d\d-\d\d/.test(pending.at||'')?nice(J.dayStr(new Date(pending.at))):'an unknown date';
    $('choice').innerHTML='<div class="choice"><h3 style="margin-top:0">Backup from '+esc(when)+', '+plural(pending.days,'day')+' logged</h3>'+
      '<p>Adding keeps everything from both. Replacing swaps out the '+plural(J.loggedDays(),'day')+' on this device.</p>'+
      '<div class="back-btns"><button type="button" class="plain-btn main" id="addBtn">Add to this device</button><button type="button" class="plain-btn warn" id="repBtn">Replace this device</button></div></div>';
    $('addBtn').onclick=function(){
      var asks=!!Who.about,from=asks&&Who.about(pending.data),to=asks&&Who.about(J.snapshot()),ids=asks?Who.mixed(from,to):[];      // an older copy of this page can't ask
      function on(moves,names){if(moves)pending.data=J.remap(pending.data,moves,names);hush();finish(J.mergeWith(pending),'Backup added');}
      if(ids.length)Who.whose(ids,from,to,'in this file',on);else on();
    };
    $('repBtn').onclick=function(){if(confirm(window.Sync&&Sync.on()?'Replace everything with the backup? Your other connected devices change too.':'Replace everything on this device with the backup?')){hush();finish(J.replaceWith(pending),'Backup loaded');}};
  });
}
function hush(){if(window.Moved)Moved.quiet();}
function finish(ok,msg){if(ok){pending=null;refresh();gymToast(msg);}else gymToast("Couldn't load it. Nothing here was changed.",true);}

// ── Tabs ──
var TABS=['days','lifts','moved','backup'];
// ── The wall: everything lifted so far, standing at the water's edge ──
function drawWall(){
  var w=Moved.wall(),n=Moved.next(w.total),i=Moved.things.indexOf(n);if(i<0)i=Moved.things.length;
  var prev=i?Moved.things[i-1].lb:0,p=n?(w.total-prev)/(n.lb-prev):1,year=0,y=today.slice(0,4);
  J.all('sets').forEach(function(x){if(x.d.slice(0,4)===y)year+=Moved.pounds(x);});
  $('moved').innerHTML='<div class="wall-top"><h2>'+Moved.lb(w.total)+' moved</h2><p class="hist-sum">'+(w.total?(Math.round(year)!==Math.round(w.total)?'<b>'+Moved.lb(year)+'</b> of it this year. ':'')+(n?'<b>'+Moved.lb(n.lb-w.total)+'</b> to go until '+esc(n.phrase)+'.':'Every one of them. Nothing left to pass.'):'Log your sets and every pound counts: weight times reps. Pass one of these and it joins the wall.')+'</p></div><ol class="wall-row">'+
    Moved.things.map(function(t,k){
      var got=k<i;
      return '<li class="'+(got?'got':k===i?'next':'later')+'" style="--p:'+(k===i?Math.max(.04,p).toFixed(3):0)+'"><div class="w-art"><img alt="" src="art/'+t.key+'.svg">'+(k===i?'<img alt="" class="w-fill" src="art/'+t.key+'.svg">':'')+'</div><b>'+esc(t.name)+'</b><span>'+(got?nice(w.dates[k]):Moved.lb(t.lb))+'</span></li>';
    }).join('')+'</ol>';
}
function show(id,focus){
  TABS.forEach(function(t){var on=t===id;$(t).hidden=!on;$('tab-'+t).setAttribute('aria-selected',on);$('tab-'+t).tabIndex=on?0:-1;if(on&&focus)$('tab-'+t).focus();});
  if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
}
TABS.forEach(function(t,i){
  $('tab-'+t).addEventListener('click',function(){show(t);});
  $('tab-'+t).addEventListener('keydown',function(e){var d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d)show(TABS[(i+d+TABS.length)%TABS.length],true);});
});
window.addEventListener('hashchange',function(){var h=location.hash.slice(1);if(TABS.indexOf(h)>=0)show(h);});

function refresh(){
  gather();
  var w=weighIns(),all=Object.keys(byDay).concat(Object.keys(w)).sort();
  if(!picked||(!byDay[picked]&&!w[picked]))picked=all[all.length-1]||null;
  drawCal();drawDay();drawLifts();drawWall();drawBackup();
}
var later;document.addEventListener('gym:journal',function(){clearTimeout(later);later=setTimeout(function(){if(!pending)refresh();},400);});   // a set just came in from another device
Crest.header($('crestBtn'));
refresh();
// history.js runs before sync.js, so this waits for the page
function kept(){$('keptWhere').textContent=window.Sync&&Sync.on()?'Everything here is on your connected devices. The online copy is locked, and only they can read it.':'Everything here stays on this device.';}
document.addEventListener('DOMContentLoaded',kept);document.addEventListener('gym:sync',kept);
var h=location.hash.slice(1);show(TABS.indexOf(h)>=0?h:'days');
window.addEventListener('load',function(){setTimeout(function(){if(/^(moved|calCol)$/.test(document.activeElement.id))document.activeElement.blur();scrollTo(0,0);},0);});
})();
