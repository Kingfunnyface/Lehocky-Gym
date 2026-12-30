/* ══ LEHOCKY GYM: starting and finishing a workout. The way in, your music and the night screen ══ */
(function(){
"use strict";
var J=Journal,L=window.Log,panel=document.getElementById('workoutPanel'),btn=document.querySelector('.end-workout-btn'),KEY=Who.key('lehocky_started'),DAY=864e5;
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

function enter(){if(trainable()&&!started()&&!done()){mark();document.dispatchEvent(new CustomEvent('gym:start'));}}
function begin(sure){
  if(Show.busy()||!trainable())return;
  // The gym's screen is shared: the first start of the day asks who it is
  if(sure!==true&&window.TV&&TV.on&&Who.many()&&!Who.asked()){Who.choose(function(){begin(true);});return;}
  var away=window.Sync&&Sync.tvElsewhere(),other=away&&Sync.taken();
  if(other){away=false;gymToast(other+' is training on the TV, so this plays here');}
  if(away){mark();document.dispatchEvent(new CustomEvent('gym:start'));Sync.send({do:'begin',p:L.plan,d:state.day,w:Who.me});gymToast('Started on the TV');return;}       // the show is on the big screen
  if(Show.setting('tunnel')!==0){Tunnel.run();return;}
  // Ask for the music now, while the tap still counts as permission to play it
  music.arm();enter();music.play();
}
var finale=window.triggerEndWorkout;
function end(){
  if(document.querySelector('.stage'))return;
  put({over:id()});finale();label();
  var st=document.querySelector('.stage.finish'),day=Moved.total(J.dayStr(new Date()));
  if(st&&day>0){
    var all=Moved.total(),up=Moved.next(all),p=document.createElement('p');p.className='moved';
    p.innerHTML='<b>'+Moved.lb(day)+'</b> moved today.'+(up?' '+Moved.lb(up.lb-all)+' to go until '+J.esc(up.phrase)+'.':'');
    st.insertBefore(p,st.querySelector('.quote'));
  }
  if(window.Sync&&Sync.tvElsewhere())Sync.send({do:'end',w:Who.me});
  document.dispatchEvent(new CustomEvent('gym:end'));
}
window.triggerEndWorkout=end;

// Today's title as the page shows it
function dayTitle(){
  if(L.plan==='hyrox'){var k=(getDayData(state.week,state.day)||[''])[0];return k||(panel.querySelector('.wtitle')||{}).textContent||'';}
  return ((panel.querySelector('.wtitle')||{}).textContent||'').replace(/:.*$/,'');
}
window.Start={begin:begin,end:end,enter:enter,trainable:trainable,
  arm:function(){music.arm();},play:function(){music.play();},hold:function(owed){music.hold(owed);},free:function(){music.free();},      // the tunnel brings its own music, then hands over to the playlist
  label:label,running:started,ready:function(){return btn.classList.contains('start');},quiet:function(){return Date.now()-touched;}};

// ── Your music: the playlist that is already in the timer panel ──
var music=(function(){
  var frame=document.getElementById('spotifyEmbed'),ctl=null,wanted=false,on=false,begun=false,held=false,was=false,m=/playlist\/(\w+)/.exec(frame?frame.src:'');
  if(m){
    window.onSpotifyIframeApiReady=function(api){
      var host=document.createElement('div'),hold=document.createElement('div');hold.className='spot-new';hold.appendChild(host);frame.parentNode.appendChild(hold);
      api.createController(host,{uri:'spotify:playlist:'+m[1],width:'100%',height:80,theme:'dark'},function(c){
        // It can take a second to get going. If that lands inside a tunnel, stop it again
        c.addListener('playback_update',function(e){on=!!(e&&e.data&&!e.data.isPaused);if(on)begun=true;if(on&&held&&document.querySelector('.stage.tunnel'))pause();});
        c.addListener('ready',function(){if(ctl)return;ctl=c;hold.className='';frame.remove();var f=hold.querySelector('iframe');if(f){f.title='Gym playlist on Spotify';f.id='spotifyEmbed';}});
      });
    };
    // Only fetched once the page is up. If Spotify can't be reached the plain player stays
    window.addEventListener('load',function(){var s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;document.body.appendChild(s);});
  }
  function pause(){if(ctl)try{ctl.pause();}catch(e){}}
  function go(){held=was=wanted=false;if(ctl)try{if(begun)ctl.resume();else ctl.play();on=begun=true;}catch(e){}}      // carries on where it stopped
  return {arm:function(){wanted=Show.setting('music')!==0;},play:function(){if(wanted||was)go();held=wanted=false;},
    hold:function(owed){was=was||on||!!owed;held=true;on=false;pause();},                                    // a tunnel is starting: the playlist stops for it
    free:function(){if(was)go();held=wanted=false;}};                                                        // left early, or a rest day: back to how it was
})();

// ── Night screen: after 12 quiet minutes on the big screen ──
var phone=window.matchMedia('(max-width:820px),(max-height:520px) and (max-width:959px)'),touched=Date.now();
window.Start.poke=function(){touched=Date.now();};
['pointerdown','keydown','pointermove'].forEach(function(n){document.addEventListener(n,window.Start.poke,{capture:true,passive:true});});
function info(){
  var hot=(document.getElementById('tempVal')||{}).textContent||'',fam=window.Family&&Family.line(),wd=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  var plan=trainable()?(done()>=100?'Today is done':'Today: '+dayTitle()):'Rest day';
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
  s.innerHTML='<div class="drawer-section-title">This screen</div>'+[['voice','Voice, music and sounds'],['tunnel','The tunnel when I start a workout'],['music','Play my playlist after the tunnel'],['night','Night screen when nobody is training'],['ticker','Quotes scroll along the bottom']].concat(TV.on?[['full','Fill the screen when I start']]:[]).map(function(o){
    return '<label class="switch"><input type="checkbox" data-set="'+o[0]+'"'+(Show.setting(o[0])===0?'':' checked')+'><span>'+o[1]+'</span></label>';}).join('')+
    '<label class="switch"><input type="checkbox" id="isTv"'+(TV.on?' checked':'')+'><span>This is the gym TV</span></label>'+
    (TV.on?'<div class="fit-row"><span>Picture size</span>'+[100,98,96,94,92].map(function(p){return '<button type="button" data-fit="'+p+'" aria-pressed="'+(p===(Show.setting('fit')||100))+'">'+p+'%</button>';}).join('')+'</div>':'')+
    '<a class="drawer-btn" href="connect.html">Connect phone and TV</a><button type="button" class="drawer-btn" id="nightNow">Show the night screen now</button>'+(TV.on?'<p class="draw-note" id="drawNote"></p>':'');
  d.insertBefore(s,d.children[1]);
  // What the tunnel really managed on this TV, in case it ever stutters
  function ran(){var q={},e=document.getElementById('drawNote');if(!e)return;try{q=JSON.parse(localStorage.getItem('lehocky_draw'))||{};}catch(x){}e.textContent=q.f?'Last tunnel: '+q.f+' frames a second'+(q.w?', '+q.w+' wide':', drawn without the graphics chip')+'.':'';}
  ran();new MutationObserver(ran).observe(d,{attributes:true,attributeFilter:['class']});
  s.addEventListener('change',function(e){
    var k=e.target.dataset.set;if(k)Show.setting(k,e.target.checked?1:0);if(k==='ticker'&&window.Ticker)Ticker.show();if(k==='tunnel')Tunnel.label();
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
if(go){history.replaceState(null,'',location.pathname);window.addEventListener('load',function(){if(state.day!==go[1]){state.day=go[1];renderAll();}setTimeout(function(){if(Start.ready())begin(true);},700);});}
})();
