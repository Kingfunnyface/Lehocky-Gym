/* ══ LEHOCKY GYM: logging sets, times and finished days into the journal ══ */
(function(){
"use strict";
var J=Journal,esc=J.esc,page=document.querySelector('.page'),panel=document.getElementById('workoutPanel');
var PLAN=/page--(\w+)/.exec(page.className)[1];
var phone=window.matchMedia('(max-width:820px),(max-height:520px) and (max-width:959px)');
function num(v){return typeof v==='number'&&isFinite(v);}
function slot(){return state.week+'-'+state.day;}

// ── Short messages ──
var toastTimer;
window.gymToast=function(text,bad){
  var t=document.querySelector('.toast');if(t)t.remove();
  t=document.createElement('div');t.className='toast'+(bad?' bad':'');t.setAttribute('role','status');t.textContent=text;
  document.body.appendChild(t);clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.remove();},bad?7000:4200);
};

// ── The day: whatever is ticked off right now ──
window.logDay=function(){
  var k=J.key(PLAN,'day',slot()),title=(panel.querySelector('.wtitle')||{}).textContent||'',items=[],done,total;
  if(PLAN==='hyrox'){
    done=state.done[slot()]?1:0;total=1;
    if(done)panel.querySelectorAll('.ex-text').forEach(function(e){items.push([e.textContent,'']);});
  }else{
    panel.querySelectorAll('.ex-row.done').forEach(function(r){items.push([r.querySelector('.ex-name').textContent,r.querySelector('.ex-badge').textContent]);});
    if(panel.querySelector('.mc-done-active'))items.push([panel.querySelector('.mc-fmt').textContent,'']);
    done=items.length;total=parseInt(((panel.querySelector('.prog-lbl')||{}).textContent||'').split(' of ')[1],10)||done;
  }
  if(!done){if(J.get(k))J.remove(k);return;}
  J.put(k,{k:'day',p:PLAN,slot:slot(),title:title,items:items,done:done,total:total});
};

// ── Sheet: covers the workout side only, so the clock stays in view on the TV ──
var sheet=null,opener=null;
function openSheet(label,html){
  closeSheet();
  opener=document.activeElement;
  sheet=document.createElement('div');sheet.className='sheet-wrap';
  sheet.innerHTML='<div class="sheet" role="dialog" aria-label="'+esc(label)+'">'+html+'</div>';
  document.body.appendChild(sheet);place();
  sheet.addEventListener('click',function(e){if(e.target===sheet||e.target.closest('.sheet-x'))closeSheet();});
  // keys typed here must not reach the page
  sheet.addEventListener('keydown',function(e){J.round(sheet,e);if(e.key==='Escape')closeSheet();e.stopPropagation();});
  return sheet.firstChild;
}
function place(){
  if(!sheet)return;
  var r=page.getBoundingClientRect(),p=panel.getBoundingClientRect(),q=phone.matches;
  sheet.style.cssText=q?'inset:0':'left:0;top:0;bottom:0;width:'+p.right+'px';
}
window.addEventListener('resize',place);new ResizeObserver(place).observe(panel);
function closeSheet(){
  if(!sheet)return;
  var after=sheet.gone;sheet.remove();sheet=null;if(after)after();
  var again=opener&&opener.dataset&&opener.dataset.name&&[].filter.call(panel.querySelectorAll('.log-btn'),function(b){return b.dataset.name===opener.dataset.name;})[0]||opener;
  if(again&&again.isConnected)again.focus({preventScroll:true});
}
document.addEventListener('keydown',function(e){if(sheet&&e.key==='Escape')closeSheet();});
function niceDate(s){var d=J.toDate(s),o={month:'short',day:'numeric'};if(d.getFullYear()!==new Date().getFullYear())o.year='numeric';return d.toLocaleDateString('en-US',o);}

// ── Sets ──
function openSets(btn){
  var name=btn.dataset.name,t=btn.dataset.target,kind=btn.dataset.kind,sl=btn.dataset.slot,row=btn.closest('.ex-row');
  var goal=J.target(t),k=J.key(PLAN,'sets',sl,name),mine=J.get(k),prev=J.last(name,k),best=J.best(name,k);
  var band=kind==='band',repsOnly=kind==='reps',unit={reps:'reps',sec:'sec',ft:'ft',yds:'yds',min:'min'}[goal.unit];
  var pw=prev?prev.s:[],rows=[];
  for(var i=0;i<Math.max(goal.n,mine?mine.s.length:0);i++){
    var done=mine&&mine.s[i],from=done||(pw[i]||pw[pw.length-1]);
    rows.push({w:from?from[0]:null,r:done?done[1]:goal.reps!==null?goal.reps:(from?from[1]:null),ok:!!done});
  }
  var past='';
  if(prev)past+='<span>Last time, '+niceDate(prev.d)+': <b>'+esc(J.fmtSets(prev))+'</b></span>';
  if(best.heavy)past+='<span>Heaviest: <b>'+esc(J.fmtSet(best.heavy.s,best.heavy.u))+'</b></span>';
  else if(best.most)past+='<span>Best: <b>'+esc(J.fmtSet(best.most.s,best.most.u))+'</b></span>';
  if(best.est)past+='<span>Estimated one-rep max: <b>'+Math.round(best.est.v)+' lb</b></span>';
  if(!past)past='<span>First time logging this one.</span>';
  var box=openSheet('Log sets for '+name,'<div class="sheet-top"><div><h2>'+esc(name)+'</h2><p class="sheet-goal">Today: '+esc(t)+'</p></div><button type="button" class="sheet-x">Close</button></div>'+
    '<div class="sheet-past">'+past+'</div><div class="sets"></div><p class="sheet-err" role="alert"></p>'+
    '<div class="sheet-foot"><button type="button" class="add">Add a set</button><button type="button" class="go">Finish exercise</button></div>');
  var list=box.querySelector('.sets'),err=box.querySelector('.sheet-err');

  function stepper(i,f,label,by,val,ph,suffix){
    return '<div class="step"><button type="button" data-i="'+i+'" data-f="'+f+'" data-by="-'+by+'" aria-label="'+label+' down '+by+'">−'+by+'</button>'+
      '<label><input type="text" inputmode="decimal" autocomplete="off" data-i="'+i+'" data-f="'+f+'" aria-label="Set '+(i+1)+' '+label+'" placeholder="'+ph+'" value="'+esc(val)+'">'+(suffix?'<span class="set-unit">'+suffix+'</span>':'')+'</label>'+
      '<button type="button" data-i="'+i+'" data-f="'+f+'" data-by="'+by+'" aria-label="'+label+' up '+by+'">+'+by+'</button></div>';
  }
  function draw(){
    list.innerHTML=rows.map(function(s,i){
      var w=repsOnly?'':band?'<div class="step"><label><input type="text" autocomplete="off" maxlength="24" data-i="'+i+'" data-f="w" aria-label="Set '+(i+1)+' band color" placeholder="band color" value="'+esc(s.w)+'"></label></div>'
        :stepper(i,'w','weight',5,s.w,'weight','lb');
      return '<div class="set-row'+(s.ok?' logged':'')+(repsOnly?' one':'')+'"><span class="set-n">Set '+(i+1)+'</span>'+w+
        stepper(i,'r',unit,{reps:1,sec:5,ft:10,yds:5,min:1}[unit],s.r,unit,unit)+
        '<button type="button" class="set-ok" data-i="'+i+'" aria-label="'+(s.ok?'Undo set ':'Log set ')+(i+1)+'">'+(s.ok?'✓ Done':'Log')+'</button></div>';
    }).join('');
  }
  // An empty box is fine (bodyweight, or reps not counted); a wrong one is not
  function clean(v,f){
    if(v===null||v===undefined||String(v).trim()==='')return null;
    if(band&&f==='w')return String(v).trim();
    var n=Number(String(v).replace(',','.'));
    return isFinite(n)&&n>=0&&n<=(f==='w'?1500:9999)?Math.round(n*100)/100:NaN;
  }
  // What is saved, as this sheet last knew it. Anything else in there came from another device
  var known=JSON.stringify(mine?mine.s:[]),ours=false;
  function merge(){
    if(ours)return;
    var cur=J.get(k),now=cur?cur.s:[],txt=JSON.stringify(now);if(txt===known)return;
    var gone=JSON.parse(known).map(String),came=[];known=txt;
    now.forEach(function(s){var i=gone.indexOf(String(s));if(i>=0)gone.splice(i,1);else came.push(s);});
    gone.forEach(function(g){var r=rows.filter(function(x){return x.ok&&String([clean(x.w,'w'),clean(x.r,'r')])===g;})[0];if(r)r.ok=false;});
    var f=document.activeElement,here=f&&f.tagName==='INPUT'&&list.contains(f)?rows[+f.dataset.i]:null,part=here&&f.dataset.f;
    came.forEach(function(s){
      // It takes the next free place. What is being typed there moves down one
      var i=rows.findIndex(function(x){return !x.ok;}),spare=rows.length-1;
      rows.splice(i<0?rows.length:i,0,{w:s[0],r:s[1],ok:true});
      if(i>=0&&!rows[spare+1].ok&&rows[spare+1]!==here)rows.pop();
    });
    var at=here?'input[data-i="'+rows.indexOf(here)+'"][data-f="'+part+'"]':'';
    draw();if(at&&list.querySelector(at))list.querySelector(at).focus({preventScroll:true});
  }
  document.addEventListener('gym:journal',merge);sheet.gone=function(){document.removeEventListener('gym:journal',merge);};
  function save(){
    var s=rows.filter(function(x){return x.ok;}).map(function(x){return [clean(x.w,'w'),clean(x.r,'r')];});
    var good=true;ours=true;known=JSON.stringify(s);
    if(s.length)good=J.put(k,{k:'sets',p:PLAN,slot:sl,name:name,t:t,kind:kind,s:s});
    else if(J.get(k))good=J.remove(k);
    ours=false;refresh();return good;
  }
  function refresh(){
    var b=[].filter.call(panel.querySelectorAll('.log-btn'),function(x){return x.dataset.name===name&&x.dataset.slot===sl;})[0];
    if(b)b.outerHTML=J.logButton(PLAN,sl,name,t,kind);
  }
  function check(i){
    var w=clean(rows[i].w,'w'),r=clean(rows[i].r,'r');
    if(num(w)===false&&typeof w==='number'||typeof r==='number'&&!num(r)){err.textContent='Set '+(i+1)+': use a number, like 135.';return false;}
    if(w===null&&r===null){err.textContent='Set '+(i+1)+': add a weight or '+unit+' first.';return false;}
    err.textContent='';return true;
  }
  function record(i){
    // Only a real best counts: there has to be something earlier to beat
    var s=[clean(rows[i].w,'w'),clean(rows[i].r,'r')],text=J.fmtSet(s,goal.unit),others=rows.filter(function(x,n){return x.ok&&n!==i;}).map(function(x){return [clean(x.w,'w'),clean(x.r,'r')];});
    if(num(s[0])&&s[0]>0&&best.heavy){
      if(s[0]>best.heavy.s[0]&&!others.some(function(o){return o[0]>=s[0];}))return 'heaviest';
      var e=J.oneRep(s,goal.unit);
      if(best.est&&e>best.est.v+.5&&!others.some(function(o){return J.oneRep(o,goal.unit)>=e;}))return 'best';
    }else if(!band&&!(s[0]>0)&&!best.heavy&&best.most&&best.most.u===goal.unit&&s[1]>best.most.s[1]&&!others.some(function(o){return o[1]>=s[1];}))return 'best';
    return '';
  }
  function edit(i,f,v){
    rows[i][f]=v;
    if(f==='w')for(var n=i+1;n<rows.length;n++)if(!rows[n].ok){rows[n].w=v;var el=list.querySelector('input[data-i="'+n+'"][data-f="w"]');if(el)el.value=v===null?'':v;}
  }
  list.addEventListener('input',function(e){var d=e.target.dataset;edit(+d.i,d.f,e.target.value);});
  list.addEventListener('change',function(e){
    var i=+e.target.dataset.i;
    if(rows[i].ok){if(check(i))save();else{rows[i].ok=false;save();draw();}}
  });
  list.addEventListener('keydown',function(e){
    if(e.key!=='Enter'||e.target.tagName!=='INPUT')return;
    e.preventDefault();var i=+e.target.dataset.i;
    if(rows[i].ok)e.target.blur();else list.querySelector('.set-ok[data-i="'+i+'"]').click();
  });
  list.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    var i=+b.dataset.i;
    if(b.dataset.by){
      var f=b.dataset.f,now=clean(rows[i][f],f),v=Math.max(0,(num(now)?now:0)+(+b.dataset.by));
      edit(i,f,v);list.querySelector('input[data-i="'+i+'"][data-f="'+f+'"]').value=v;
      if(rows[i].ok)save();
      return;
    }
    if(rows[i].ok){rows[i].ok=false;save();}
    else{
      if(!check(i))return;
      var pr=record(i);rows[i].ok=true;
      if(save())tell('gym:set',{name:name,text:J.fmtSet([clean(rows[i].w,'w'),clean(rows[i].r,'r')],goal.unit),best:pr,was:pr==='heaviest'?J.fmtSet(best.heavy.s,best.heavy.u):''});
    }
    draw();
    var next=rows.findIndex(function(x){return !x.ok;});
    var to=next<0?box.querySelector('.go'):list.querySelector('.set-ok[data-i="'+next+'"]');if(to)to.focus({preventScroll:next>=0?false:true});
  });
  box.querySelector('.add').addEventListener('click',function(){
    var l=rows[rows.length-1]||{w:null,r:goal.reps};
    if(rows.length<20)rows.push({w:l.w,r:l.r,ok:false});draw();
  });
  box.querySelector('.go').addEventListener('click',function(){
    if(!rows.some(function(x){return x.ok;})){err.textContent='No sets logged yet. Tap Log on each set you did.';return;}
    var key=row.dataset.key;
    closeSheet();
    if(!(state.done[sl]&&state.done[sl][key])){
      var live=panel.querySelector('.ex-row[data-key="'+key+'"][data-dkey="'+sl+'"]');
      if(live)live.click();
    }
  });
  draw();
  if(!phone.matches){var first=list.querySelector('.set-row:not(.logged) .set-ok');if(first)first.focus({preventScroll:true});}
}

function tell(what,detail){document.dispatchEvent(new CustomEvent(what,{detail:detail}));}
document.addEventListener('gym:set',function(e){
  var d=e.detail,away=window.Sync&&Sync.tvElsewhere();
  if(!d.best)return;
  Show.banner({best:true,small:'New best'+(d.was?', up from '+d.was:''),big:d.name+' '+d.text,sound:away?'':'record'});
});

// ── Times, rounds and distance ──
function signature(){
  if(PLAN==='hyrox')return [].map.call(panel.querySelectorAll('.ex-text'),function(e){return e.textContent;}).join('; ');
  if(PLAN==='lifting')return panel.querySelector('.mc-fmt').textContent+': '+[].map.call(panel.querySelectorAll('.mc-item'),function(e){return [].map.call(e.children,function(c){return c.textContent;}).join(' ');}).join('; ');
  return [].map.call(panel.querySelectorAll('.ex-list .ex-row'),function(e){return e.querySelector('.ex-name').textContent+' '+e.querySelector('.ex-badge').textContent;}).join('; ');
}
function clock(s){var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x;}
function fmtResult(x){
  var o=[];
  if(num(x.secs))o.push(clock(x.secs));
  if(num(x.rounds))o.push(x.rounds+(x.rounds===1?' round':' rounds'));
  if(num(x.miles))o.push(x.miles+' mi');
  return o.join(', ')||(x.note?'Note saved':'');
}
function openResult(btn){
  var sl=slot(),k=J.key(PLAN,'result',sl),mine=J.get(k),sig=signature(),title=panel.querySelector('.wtitle').textContent,cardio=PLAN==='garage';
  var before=J.all('result').filter(function(x){return x.sig===sig&&x.key!==k;}),prev=before[before.length-1];
  var x=mine||{secs:null,rounds:null,miles:null,note:''};
  if(!mine){                                                // start from what the clock says
    if((timerFormat==='fortime'||timerFormat==='rft')&&timerSecs>0&&timerDir!=='down')x.secs=timerSecs;
    else if(cardio&&timerTotalSecs&&timerSecs<timerTotalSecs)x.secs=timerTotalSecs-Math.max(0,timerSecs);
    var r=parseInt(document.getElementById('roundsCount').textContent,10);if(r>0)x.rounds=r;
  }
  var box=openSheet('Log your result','<div class="sheet-top"><div><h2>'+(cardio?'How did it go?':'Your result')+'</h2><p class="sheet-goal">'+esc(title)+'</p></div><button type="button" class="sheet-x">Close</button></div>'+
    (prev?'<div class="sheet-past"><span>Last time, '+niceDate(prev.d)+': <b>'+esc(fmtResult(prev))+'</b></span></div>':'')+
    '<div class="res-grid"><label>Minutes<input id="resMin" inputmode="numeric" autocomplete="off" value="'+(num(x.secs)?Math.floor(x.secs/60):'')+'"></label>'+
    '<label>Seconds<input id="resSec" inputmode="numeric" autocomplete="off" value="'+(num(x.secs)?x.secs%60:'')+'"></label>'+
    (cardio?'<label>Miles<input id="resMi" inputmode="decimal" autocomplete="off" value="'+(num(x.miles)?x.miles:'')+'"></label>':'<label>Rounds<input id="resRnd" inputmode="decimal" autocomplete="off" value="'+(num(x.rounds)?x.rounds:'')+'"></label>')+
    '<label class="wide">Notes<input id="resNote" maxlength="300" autocomplete="off" placeholder="Weights used, how it felt" value="'+esc(x.note)+'"></label></div>'+
    '<p class="sheet-err" role="alert"></p><div class="sheet-foot">'+(mine?'<button type="button" class="del">Delete result</button>':'')+'<button type="button" class="go">Save result</button></div>');
  function val(id,max){var e=document.getElementById(id);if(!e||!e.value.trim())return null;var n=Number(e.value.replace(',','.'));return isFinite(n)&&n>=0&&n<=max?n:NaN;}
  function save(){
    var m=val('resMin',600),s=val('resSec',59),r=val('resRnd',500),mi=val('resMi',200),note=document.getElementById('resNote').value.trim(),err=box.querySelector('.sheet-err');
    if([m,s,r,mi].some(function(v){return v!==null&&!num(v);})){err.textContent=s!==null&&!num(s)?'Seconds go from 0 to 59.':'Use numbers only.';return;}
    var secs=m===null&&s===null?null:Math.round((m||0)*60+(s||0));
    if(!secs&&r===null&&!mi&&!note){err.textContent='Add a time, '+(cardio?'distance':'rounds')+' or a note first.';return;}
    if(!J.put(k,Object.assign({k:'result',p:PLAN,slot:sl,title:title,sig:sig,secs:secs||null,rounds:r,miles:mi,note:note},x.sp&&x.secs===secs&&x.rounds===r?{sp:x.sp}:{})))return;
    closeSheet();label();
    var faster=secs&&prev&&num(prev.secs)&&secs<Math.min.apply(null,before.map(function(b){return b.secs||1e9;}))&&(!r||r>=(prev.rounds||0))&&!cardio&&!/AMRAP/.test(sig+document.getElementById('timerFormatBadge').textContent);
    var more=r&&prev&&num(prev.rounds)&&r>Math.max.apply(null,before.map(function(b){return b.rounds||0;}))&&/AMRAP/.test(sig+document.getElementById('timerFormatBadge').textContent);
    if(faster||more)Show.banner({best:true,small:faster?'New best time':'New best',big:faster?clock(secs):r+' rounds',sound:'record'});
    else gymToast('Saved to History');
    tell('gym:result',{title:title,text:fmtResult(J.get(k)),best:!!(faster||more)});
  }
  box.querySelector('.go').addEventListener('click',save);
  box.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();save();}});
  if(mine)box.querySelector('.del').addEventListener('click',function(){J.remove(k);closeSheet();label();});
  if(!phone.matches)document.getElementById('resMin').focus();
}
// The clock saves its own time or rounds, with every round split, unless one was typed in
function autoResult(res){
  var k=J.key(PLAN,'result',slot()),old=J.get(k),title=(panel.querySelector('.wtitle')||{}).textContent||'';
  if(PLAN==='garage'||old&&(!old.auto||(res.secs||0)<=(old.secs||0)&&(res.rounds||0)<=(old.rounds||0)))return;
  if(J.put(k,Object.assign({k:'result',p:PLAN,slot:slot(),title:title,sig:signature(),secs:null,rounds:null,miles:null,note:'',auto:1},res))){
    label();tell('gym:result',{title:title,text:fmtResult(J.get(k))});return true;
  }
}
window.Log={plan:PLAN,slot:slot,signature:function(){try{return signature();}catch(e){return '';}},key:function(){return J.key(PLAN,'result',slot());},clock:clock,fmtResult:fmtResult,
  openSheet:openSheet,closeSheet:closeSheet,autoResult:autoResult,label:label};

// The button shows the result once there is one
function label(){
  var b=panel.querySelector('.result-btn');if(!b)return;
  var x=J.get(J.key(PLAN,'result',slot())),t=x?'Result: '+fmtResult(x):PLAN==='garage'?'Log time or distance':'Log time or rounds';
  if(b.textContent!==t){b.textContent=t;b.classList.toggle('has',!!x);}
}
new MutationObserver(label).observe(panel,{childList:true});label();
// A set logged on another device shows up on the buttons here
var again=0;document.addEventListener('gym:journal',function(){
  clearTimeout(again);again=setTimeout(function(){
    label();
    [].forEach.call(panel.querySelectorAll('.log-btn'),function(b){
      var d=b.dataset,h=document.createElement('div'),on=document.activeElement===b;h.innerHTML=J.logButton(PLAN,d.slot,d.name,d.target,d.kind);
      var n=h.firstChild;if(n.textContent===b.textContent&&n.className===b.className)return;
      b.replaceWith(n);if(on)n.focus({preventScroll:true});
    });
  },60);
});

panel.addEventListener('click',function(e){
  var b=e.target.closest('.log-btn'),r=e.target.closest('.result-btn');
  if(b)openSets(b);else if(r)openResult(r);
});
})();
