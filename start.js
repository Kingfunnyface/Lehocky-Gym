/* ══ LEHOCKY GYM: starting and finishing a workout. The walk-in, your music and the night screen ══ */
(function(){
"use strict";
var J=Journal,L=window.Log,panel=document.getElementById('workoutPanel'),btn=document.querySelector('.end-workout-btn'),KEY='lehocky_started',DAY=864e5;
function get(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return {};}}
function put(v){try{if(v)localStorage.setItem(KEY,JSON.stringify(v));else localStorage.removeItem(KEY);}catch(e){}}
function id(){return J.dayStr(new Date())+'|'+L.plan+'|'+L.slot();}
function trainable(){return !!panel.querySelector('.ex-row');}
function done(){var p=panel.querySelector('.prog-pct');return p?parseInt(p.textContent,10)||0:0;}
function started(){return get().id===id();}
function mark(){put({id:id(),at:Date.now()});label();}

// ── One big button: Start workout, then End workout ──
btn.removeAttribute('onclick');
function label(){
  var go=trainable()&&!started()&&!done(),t=go?'Start workout':'End workout';
  if(btn.textContent!==t)btn.textContent=t;
  btn.classList.toggle('start',go);btn.hidden=!trainable();
}
btn.addEventListener('click',function(){if(btn.classList.contains('start'))begin();else end();});
new MutationObserver(label).observe(panel,{childList:true});
document.addEventListener('gym:journal',function(){setTimeout(label,0);});
// Starting the clock or checking something off also starts the workout, unless it was already ended
setInterval(function(){if(timerRunning&&trainable()&&!started()&&get().over!==id())mark();},1000);
var before=0;
panel.addEventListener('click',function(){before=done();},true);
panel.addEventListener('click',function(){setTimeout(function(){if(!started()&&done()>before)mark();},0);});

function begin(){
  if(Show.busy()||!trainable())return;
  mark();
  var quiet=Show.setting('walkin')===0,away=window.Sync&&Sync.tvElsewhere();
  document.dispatchEvent(new CustomEvent('gym:start'));
  if(away){Sync.send({do:'begin',p:L.plan,d:state.day});gymToast('Started on the TV');return;}       // the show is on the big screen
  // Ask for the music now, while the tap still counts as permission to play it
  music.arm();
  (quiet?Promise.resolve():Show.intro(scenes())).then(function(){music.play();});
}
var finale=window.triggerEndWorkout;
function end(){
  if(document.querySelector('.stage'))return;
  put({over:id()});finale();label();
  var st=document.querySelector('.stage.finish'),day=Moved.total(J.dayStr(new Date()));
  if(st&&day>0){
    var all=Moved.total(),up=Moved.next(all),p=document.createElement('p');p.className='moved';
    p.innerHTML='<b>'+Moved.lb(day)+'</b> moved today.'+(up?' '+Moved.lb(up.lb-all)+' to go until '+J.esc(up.phrase)+'.':'');
    st.insertBefore(p,st.querySelector('button'));
  }
  if(window.Sync&&Sync.tvElsewhere())Sync.send({do:'end'});
  document.dispatchEvent(new CustomEvent('gym:end'));
}
window.triggerEndWorkout=end;

// ── What the announcer says, from today's plan and your own log ──
function pm(){var h=new Date().getHours();return h>=17||h<4;}
function dayScene(){
  var w=state.week,d=state.day,t=(panel.querySelector('.wtitle')||{}).textContent||'';
  if(L.plan==='garage')return {Mon:['Squat day','d-squat'],Wed:['Deadlift day','d-hinge'],Fri:['Single leg and power','d-single']}[d]||(/^Interval/.test(t)?['Interval day','d-interval']:['Zone 2','d-zone2']);
  if(L.plan==='lifting')return {Mon:['Upper body strength','d-upper'],Tue:['Lower body strength','d-lower'],Thu:['Upper conditioning','d-uppercond'],Fri:['Lower body burner','d-lowercond']}[d]||[t,''];
  var k=(getDayData(w,d)||[''])[0].replace('HYROX ','');
  return {Foundation:['Foundation day','d-foundation'],Aerobic:['Aerobic day','d-aerobic'],Power:['Power day','d-power'],Engine:['Engine day','d-engine'],Complete:['Full race work','d-complete'],'Long Run':['Long run','d-longrun'],'Race Day':['Race day','d-race'],'RACE DAY':['Race day','d-race']}[k]||[k||t,''];
}
function when(d){return J.toDate(d).toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function lastScene(){
  var b=[].filter.call(panel.querySelectorAll('.log-btn'),function(x){return x.dataset.kind==='lbs';}),x,name;
  for(var i=0;i<b.length&&!x;i++){x=J.last(b[i].dataset.name,J.key(L.plan,'sets',b[i].dataset.slot,b[i].dataset.name));name=b[i].dataset.name;}
  if(x){
    var s=J.topSet(x),u=J.unitOf(x),w='n'+s[0],r='f'+s[1];
    return {big:J.fmtSet(s,u),small:name.replace(/\s+—.*$/,'')+' on '+when(x.d),
      say:u==='reps'&&Show.has(w)&&(s[1]===null||Show.has(r))?['last',w].concat(s[1]===null?[]:[r]):['board'],spoken:Show.has(w)};
  }
  var sig=L.signature(),own=L.key(),res=J.all('result').filter(function(y){return y.key!==own&&(y.sig===sig||L.plan==='garage'&&y.title===(panel.querySelector('.wtitle')||{}).textContent)&&(y.secs||y.rounds||y.miles);}).pop();
  if(!res)return null;
  var m=res.secs?Math.floor(res.secs/60):0,c=res.secs?res.secs%60:0;
  if(res.miles)return {big:res.miles+' miles',small:'Last time, '+when(res.d),say:['board'],ghost:1};
  if(res.secs)return {big:L.clock(res.secs),small:'Last time, '+when(res.d),say:m>0&&m<=60?['last','n'+m,'minutes'].concat(c?['n'+c,'seconds']:[]):['board'],ghost:m>0&&m<=60};
  return {big:res.rounds+' rounds',small:'Last time, '+when(res.d),say:['board'],ghost:1};
}
function closer(last){
  var w=state.week,meta=(panel.querySelector('.wmeta')||{}).textContent||'',names=[].map.call(panel.querySelectorAll('.ex-name'),function(e){return e.textContent;}).join(' '),
    detail=(panel.querySelector('.ex-row.next .ex-detail,.ex-row:nth-child(2) .ex-detail')||{}).textContent||'',k=pm()?'pm':'am',day=pm()?'Tonight':'Today',
    type=L.plan==='hyrox'?(getDayData(w,state.day)||[''])[0]:'';
  if(/Deload/.test(meta)||/Taper|Recovery/.test(type))return {big:'Walk out fresh',say:['easy']};
  if(/PR Attempt/.test(names)||/Test week/.test(meta)||/race day/i.test(type))return {big:'This is it',say:['test']};
  if(L.plan==='garage'&&panel.querySelector('.ex-list.cardio'))return {big:'Go to work',say:['cardio']};
  if(!last)return {big:'Set the mark',say:['first']};
  if(last.ghost)return {big:"Don't let it pass",say:['ghost']};
  if(last.say[0]==='board')return {big:'Beat it',say:[]};
  if(/more than|heavier/i.test([].map.call(panel.querySelectorAll('.ex-detail'),function(e){return e.textContent;}).slice(0,3).join(' ')))return {big:day+', heavier',say:['heavier-'+k]};
  return {big:day+', beat it',say:['beat-'+k]};
}
function scenes(){
  var d=dayScene(),last=lastScene(),out=[{big:'Week '+state.week,say:state.week<=24?['w'+state.week]:[]},{big:d[0],say:d[1]?[d[1]]:[]}];
  if(last)out.push(last);
  out.push(closer(last));
  return out;
}
window.Start={begin:begin,end:end,scenes:scenes,label:label,running:started,ready:function(){return btn.classList.contains('start');},quiet:function(){return Date.now()-touched;}};

// ── Your music: the playlist that is already in the timer panel ──
var music=(function(){
  var frame=document.getElementById('spotifyEmbed'),ctl=null,wanted=false,m=/playlist\/(\w+)/.exec(frame?frame.src:'');
  if(m){
    window.onSpotifyIframeApiReady=function(api){
      var host=document.createElement('div'),hold=document.createElement('div');hold.className='spot-new';hold.appendChild(host);frame.parentNode.appendChild(hold);
      api.createController(host,{uri:'spotify:playlist:'+m[1],width:'100%',height:80,theme:'dark'},function(c){
        c.addListener('ready',function(){if(ctl)return;ctl=c;hold.className='';frame.remove();var f=hold.querySelector('iframe');if(f){f.title='Gym playlist on Spotify';f.id='spotifyEmbed';}});
      });
    };
    // Only fetched once the page is up. If Spotify can't be reached the plain player stays
    window.addEventListener('load',function(){var s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;document.body.appendChild(s);});
  }
  return {arm:function(){wanted=Show.setting('music')!==0;},play:function(){if(wanted&&ctl)try{ctl.play();}catch(e){}wanted=false;}};
})();

// ── Night screen: after 12 quiet minutes on the big screen ──
var phone=window.matchMedia('(max-width:820px),(max-height:520px) and (max-width:959px)'),touched=Date.now();
window.Start.poke=function(){touched=Date.now();};
['pointerdown','keydown','pointermove'].forEach(function(n){document.addEventListener(n,window.Start.poke,{capture:true,passive:true});});
function info(){
  var t=(panel.querySelector('.wtitle')||{}).textContent,hot=(document.getElementById('tempVal')||{}).textContent||'',fam=window.Family&&Family.line(),wd=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  var plan=trainable()?(done()>=100?'Today is done':'Today: '+(L.plan==='hyrox'?dayScene()[0]:t)):'Rest day';
  return {line:plan,sub:[wd,/\d/.test(hot)?hot:'',fam].filter(Boolean).join(', ')};
}
function nightly(){
  if(phone.matches||Show.setting('night')===0||Show.busy()||timerRunning||document.hidden)return;
  if(Date.now()-touched<(TV.on?4:12)*60000)return;                  // Fire TV's own screen saver comes at 5
  var s=get();if(started()&&Date.now()-s.at<3*36e5&&Date.now()-touched<45*60000)return;       // resting between sets, not gone
  if(document.querySelector('.sheet-wrap,.settings-drawer.open,.weight-modal.open,.stage'))return;
  Show.idle(info);
}
setInterval(nightly,20000);
window.Start.night=function(){return Show.idle(info);};

// ── Settings that belong to this screen only ──
(function(){
  var d=document.getElementById('settingsDrawer');if(!d)return;
  var s=document.createElement('div');s.className='drawer-section';
  s.innerHTML='<div class="drawer-section-title">This screen</div>'+[['voice','Announcer voice and sounds'],['walkin','Walk-in when you start a workout'],['music','Play my playlist after the walk-in'],['night','Night screen when nobody is training']].concat(TV.on?[['full','Fill the screen when I start']]:[]).map(function(o){
    return '<label class="switch"><input type="checkbox" data-set="'+o[0]+'"'+(Show.setting(o[0])===0?'':' checked')+'><span>'+o[1]+'</span></label>';}).join('')+
    '<label class="switch"><input type="checkbox" id="isTv"'+(TV.on?' checked':'')+'><span>This is the gym TV</span></label>'+
    (TV.on?'<div class="fit-row"><span>Picture size</span>'+[100,98,96,94,92].map(function(p){return '<button type="button" data-fit="'+p+'" aria-pressed="'+(p===(Show.setting('fit')||100))+'">'+p+'%</button>';}).join('')+'</div>':'')+
    '<a class="drawer-btn" href="connect.html">Connect phone and TV</a><button type="button" class="drawer-btn" id="nightNow">Show the night screen now</button>';
  d.insertBefore(s,d.children[1]);
  s.addEventListener('change',function(e){
    var k=e.target.dataset.set;if(k)Show.setting(k,e.target.checked?1:0);
    if(e.target.id==='isTv'){Show.setting('tv',e.target.checked?1:0);location.reload();}
  });
  s.addEventListener('click',function(e){
    var b=e.target.closest('[data-fit]');if(!b)return;TV.fit(+b.dataset.fit);
    s.querySelectorAll('[data-fit]').forEach(function(x){x.setAttribute('aria-pressed',x===b);});
  });
  document.getElementById('nightNow').addEventListener('click',function(){closeSettings();window.Start.night();});
})();
label();
// Sent here by the phone: move to that day and walk in
var go=/^#go-(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.exec(location.hash);
if(go){history.replaceState(null,'',location.pathname);window.addEventListener('load',function(){if(state.day!==go[1]){state.day=go[1];renderAll();}setTimeout(function(){if(Start.ready())begin();},700);});}
})();
