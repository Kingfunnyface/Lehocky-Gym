/* ══ LEHOCKY GYM: the tunnel. Music, a speech and a countdown, then straight into the workout ══
   Every day has its own speech. Most were written for this gym around one short line from an athlete or a film; a few are
   old speeches, or a service's own creed, from start to finish.
   tunnel.json holds the running order and, for each speech: t its title, l every line and when it is spoken,
   s its length, and by whose words they are. Where only part of it is theirs, n says when: the name is up for just that long. */
(function(){
"use strict";
var K=Show.kit,L=window.Log,calm=K.calm,data=null,KEY='lehocky_tunnel',DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],esc=K.esc;

function load(again){return data&&!again?Promise.resolve(data):fetch('tunnel.json',again?{cache:'reload'}:{}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){data=d;return d;});}

// ── Which speech: by plan, week and day, so no two days in a row are alike. Going again on the same day gives the next one ──
function heard(){var o={};try{o=JSON.parse(localStorage.getItem(KEY))||{};}catch(e){}return o.id===where()?o.n:0;}
function where(){return L.plan+'|'+state.week+'|'+state.day;}
function pick(){
  var rest=!Start.trainable(),list=rest?data.rest:data.train,n=heard(),base=(state.week-1)*7+DAYS.indexOf(state.day)+({hyrox:12,garage:24}[L.plan]||0);
  var id=list[(base+n*(rest?2:17))%list.length],m=rest?['calm',70,52]:data.music[(base+n)%data.music.length];
  return {id:id,talk:data.talks[id],rest:rest,music:'tunnel/m-'+m[0],bpm:m[1],drop:m[2]};
}

// A speech or a song that is already on this device, for when the internet is no help
function saved(rest,song){
  if(!window.caches||rest&&song)return Promise.resolve(null);
  var p=pick(),list=song?data.music:rest?data.rest:data.train,from=Math.max(0,song?list.findIndex(function(m){return 'tunnel/m-'+m[0]===p.music;}):list.indexOf(p.id));
  return list.slice(from).concat(list.slice(0,from)).reduce(function(chain,x){
    return chain.then(function(hit){
      if(hit)return hit;
      return caches.match('sound/tunnel/'+(song?'m-'+x[0]:x)+'.mp3').then(function(r){return !r?null:song?{music:'tunnel/m-'+x[0],bpm:x[1],drop:x[2]}:{id:x,talk:data.talks[x]};});
    });
  },Promise.resolve(null)).catch(function(){return null;});
}

// ── The buttons. Start workout goes through the tunnel; rest days, and a second go, have a button of their own ──
var start=document.querySelector('.end-workout-btn'),row=document.createElement('div'),btn=document.createElement('button');
row.className='go-row';btn.type='button';btn.className='tunnel-btn';
btn.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 45V24a20 20 0 0 1 40 0V45"/><path d="M12 45V26a12 12 0 0 1 24 0V45"/><path d="M19 45V29a5 5 0 0 1 10 0V45"/></svg><span><b>The tunnel</b><i>A speech and a countdown</i></span>';
start.parentNode.insertBefore(row,start);row.appendChild(start);row.appendChild(btn);
function label(){
  var through=start.classList.contains('start')&&!start.hidden&&Show.setting('tunnel')!==0,name=data?pick().talk.t:'',i=btn.querySelector('i');
  if(btn.hidden!==through)btn.hidden=through;
  var sub=start.hidden||!start.offsetParent?name:'Next speech';            // half a row is too narrow for most titles
  if(sub&&i.textContent!==sub)i.textContent=sub;
  if(through&&name){if(start.dataset.speech!==name)start.dataset.speech=name;}else if(start.dataset.speech)delete start.dataset.speech;
}
btn.addEventListener('click',function(){
  if(window.Sync&&Sync.tvElsewhere()){Sync.send({do:'tunnel',p:L.plan,d:state.day});gymToast('Playing on the TV');return;}
  run();
});
new MutationObserver(label).observe(start,{attributes:true,attributeFilter:['class','hidden']});
new MutationObserver(function(){setTimeout(label,0);}).observe(document.getElementById('workoutPanel'),{childList:true});

// ── The tunnel, drawn. Every gate is an arch of moonlight on two shield posts over a line of water ──
function Scene(clock){
  var self=this,GAP=.85,s=0,last=0,streaks=[],i,key='',art=null,G={},CREAM='245,240,225',JADE='143,211,176',WATER='108,192,196';
  this.speed=.6;this.want=.6;this.lit=.5;this.kick=0;this.beat=null;
  for(i=0;i<48;i++)streaks.push([Math.random()*Math.PI*2,.5+Math.random()*1.4,Math.random()]);
  // One gate is painted once, glow and all. After that it only has to be stretched, which a TV stick does easily
  function paint(W,H,fine){
    var tall=W<H,q=fine?1:.6,m=H*.075;
    G={hw:tall?W*.42:W*.33,rise:tall?W*.42:H*.4,sp:tall?-H*.05:-H*.03,fy:tall?H*.26:H*.36,m:m};
    G.w=2*(G.hw+m);G.h=G.rise-G.sp+G.fy+2*m;G.top=G.sp-G.rise-m;
    art=document.createElement('canvas');art.width=Math.ceil(G.w*q);art.height=Math.ceil(G.h*q);
    var x=art.getContext('2d');x.scale(q,q);x.translate(G.w/2,-G.top);x.lineCap='round';
    [[CREAM,function(){x.moveTo(-G.hw,G.sp);x.lineTo(-G.hw,G.fy);x.moveTo(G.hw,G.sp);x.lineTo(G.hw,G.fy);}],
     [JADE,function(){x.ellipse(0,G.sp,G.hw,G.rise,0,Math.PI,0);}],
     [WATER,function(){x.moveTo(-G.hw,G.fy);x.lineTo(G.hw,G.fy);}]].forEach(function(l){
      [[.05,.09],[.03,.16],[.013,1]].forEach(function(p,n){
        x.shadowColor='rgb('+l[0]+')';x.shadowBlur=n<2?0:m*.7*q;x.lineWidth=H*p[0];x.strokeStyle='rgba('+l[0]+','+p[1]+')';x.beginPath();l[1]();x.stroke();
      });
      x.shadowBlur=0;x.lineWidth=H*.0045;x.strokeStyle='rgba(255,255,255,.75)';x.beginPath();l[1]();x.stroke();
    });
  }
  this.draw=function(x,W,H,t,fine){
    if(key!==W+'x'+H+fine){key=W+'x'+H+fine;paint(W,H,fine);}
    var dt=Math.min(.1,Math.max(0,t-last)),cx=W/2,cy=H*.4,n=fine?15:10,g,j,L=self.lit;last=t;
    self.speed+=(self.want-self.speed)*Math.min(1,dt*1.6);if(!calm)s+=self.speed*dt;
    self.kick=Math.max(0,self.kick-dt*2.2);var hit=calm?0:self.kick;
    x.fillStyle='#050d10';x.fillRect(0,0,W,H);
    // the light at the far end
    g=x.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*(.28+.34*L+.08*hit));
    g.addColorStop(0,'rgba('+CREAM+','+Math.min(1,.2+.6*L+.2*hit)+')');g.addColorStop(.16,'rgba('+JADE+','+(.12+.34*L+.12*hit)+')');g.addColorStop(.48,'rgba(63,149,155,'+(.08+.24*L+.1*hit)+')');g.addColorStop(1,'rgba(63,149,155,0)');
    x.fillStyle=g;x.fillRect(0,0,W,H);
    x.globalCompositeOperation='lighter';
    // beams through the haze
    var far=Math.max(W,H),turn=calm?0:t*.11;
    x.fillStyle='rgba('+JADE+','+(.02+.05*L+.05*hit)+')';x.beginPath();
    for(j=0;j<9;j++){var a=turn+j*.698+Math.sin(j*2.3+turn*2)*.16,b=.05+.035*Math.sin(j*1.7);x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a-b)*far,cy+Math.sin(a-b)*far);x.lineTo(cx+Math.cos(a+b)*far,cy+Math.sin(a+b)*far);}
    x.fill();
    var beat=self.beat?self.beat():clock()*1.2,first=Math.floor(s/GAP),wall=[[-1,G.sp],[1,G.sp],[-1,G.fy],[1,G.fy]];
    x.lineCap='butt';
    for(j=n;j>=0;j--){
      var id=first+j+1,z=id*GAP-s+.1,k=1/z,deep=Math.min(1,(n*GAP-z)/3),near=Math.min(1,Math.max(0,(z-.3)/.4));
      if(z<.3||deep<=0)continue;
      // light runs down the tunnel towards you, one gate per beat
      var p=((beat+id*.25)%1+1)%1,on=Math.min(1,(.34+.66*Math.exp(-p*3)+.5*hit)*(.5+.6*L))*deep*near;
      x.globalAlpha=on;x.drawImage(art,cx-G.w/2*k,cy+G.top*k,G.w*k,G.h*k);
      // and lies broken on the wet floor
      if(z<5){x.globalAlpha=on*.3;x.save();x.translate(cx,cy+G.fy*k);x.scale(1,-.55);x.drawImage(art,-G.w/2*k,(G.top-G.fy)*k,G.w*k,G.h*k);x.restore();}
      // strips along the walls, from this gate towards the next
      var z1=z+GAP*.2,z2=z+GAP*.75;
      x.globalAlpha=on*.8;x.lineWidth=H*.006*Math.min(3,k);
      for(i=0;i<3;i++){
        x.strokeStyle='rgb('+[CREAM,WATER,JADE][i]+')';x.beginPath();
        if(i<2)for(var e=0;e<2;e++){var q=wall[i*2+e];x.moveTo(cx+q[0]*G.hw/z1,cy+q[1]/z1);x.lineTo(cx+q[0]*G.hw/z2,cy+q[1]/z2);}
        else [-.78,0,.78].forEach(function(o){var vx=Math.sin(o)*G.hw,vy=G.sp-Math.cos(o)*G.rise;x.moveTo(cx+vx/z1,cy+vy/z1);x.lineTo(cx+vx/z2,cy+vy/z2);});
        x.stroke();
      }
    }
    x.globalAlpha=1;
    var fast=calm?0:Math.max(0,Math.min(1,(self.speed-1.4)/3));
    if(fast>0)for(j=0;j<(fine?48:24);j++){
      var w=streaks[j];w[2]+=dt*(.35+self.speed*.22)*w[1];if(w[2]>1){w[2]=0;w[0]=Math.random()*Math.PI*2;}
      var r0=Math.pow(w[2],2.4)*far*.75,r1=r0*(1.08+.3*fast);
      x.lineWidth=(1+w[2]*5)*H/1080;x.strokeStyle='rgba('+[CREAM,JADE,WATER][j%3]+','+(.75*fast*w[2])+')';
      x.beginPath();x.moveTo(cx+Math.cos(w[0])*r0,cy+Math.sin(w[0])*r0*.8);x.lineTo(cx+Math.cos(w[0])*r1,cy+Math.sin(w[0])*r1*.8);x.stroke();
    }
    x.globalCompositeOperation='source-over';
  };
}

// ── One pass through it ──
var LEAD=4.6,COUNT=10,after=null;              // after: the last tunnel's song, still playing into the workout
function run(){
  if(Show.busy()||document.querySelector('.stage'))return Promise.resolve();
  if(!data)return load().then(run,function(){                                  // no internet and never played before: start without it
    if(Start.trainable()){Start.arm();Start.enter();Start.play();}else gymToast('The speeches need the internet the first time');
  });
  var t=pick(),left=false,hurry=false,tail=0,quiet=function(){},owed=!!after&&after.owed;
  if(after){clearTimeout(after.timer);after.quiet(.4);after=null;}
  Start.hold(owed);                                                                // one kind of music at a time
  try{localStorage.setItem(KEY,JSON.stringify({id:where(),n:heard()+1}));}catch(e){}
  if(!t.rest)Start.arm();
  K.music(true);K.audio();                                                        // both only allowed while the press still counts
  if(window.TV&&TV.on&&Show.setting('full')!==0&&TV.full)TV.full();                // only allowed while the press still counts
  return K.queue(function(){
    var o=K.stage('tunnel','The tunnel: '+t.talk.t+'. Press any key to '+(t.rest?'stop':'skip to the countdown')),n=o.night,end=o.skip,box=o.el.querySelector('.words'),ctx=K.audio(),opened=performance.now(),on=false,t0=0,plan=[],tick=0,go=0,src=null,said=[],file=[],phase='load';
    var mute=!ctx||Show.setting('voice')===0,awake=mute,blocked=0,used=[];
    var clock=function(){return phase==='load'?(performance.now()-opened)/1000:on?ctx.currentTime-t0:(performance.now()-t0)/1000;};
    document.dispatchEvent(new CustomEvent('gym:tunnel'));                        // keeps the screen on
    var scene=new Scene(clock);
    n.scene=scene.draw;n.horizon=.76;if(t.rest){scene.want=scene.speed=.3;scene.lit=.4;}
    box.innerHTML='<div class="tn-crest"></div><div class="tn-shade"></div><div class="tn-num" aria-hidden="true"></div><div class="tn-say"></div><p class="tn-by"></p>';
    var say=box.querySelector('.tn-say'),by=box.querySelector('.tn-by'),num=box.querySelector('.tn-num'),far=box.querySelector('.tn-crest');
    if(window.Crest)far.appendChild(Crest.mark());
    function put(html,cls){say.className='tn-say '+(cls||'');say.innerHTML=html;void say.offsetWidth;say.classList.add('in');}
    function card(){put('<b>'+esc(t.talk.t)+'</b>'+(t.talk.by&&!t.talk.n?'<span>'+esc(t.talk.by)+'</span>':''),'card');}
    function note(s,big){by.className='tn-by'+(big?' ask':'');if(by.textContent!==s)by.textContent=s;}
    card();

    // The first press jumps to the countdown, the next one goes straight in. Back leaves without starting anything
    o.skip=function(leave){
      if(o.over)return;
      if(leave!==true&&blocked>0){blocked=-1;K.audio();K.wake(1800).then(function(y){awake=true;if(y)note('');});}      // this press only lets the sound in
      else if(leave===true||t.rest){left=true;end();}
      else if(phase==='load')hurry=true;
      else if(phase==='talk')jump();
      else end();
    };

    // Sound: the music comes through the wall while he speaks, and the wall comes down during the countdown
    var wall=null,vol=null;
    function song(at,offset,from){
      src=ctx.createBufferSource();src.buffer=file[1];wall=ctx.createBiquadFilter();wall.type='lowpass';wall.Q.value=.6;wall.frequency.value=900;vol=ctx.createGain();
      src.connect(wall);wall.connect(vol);vol.connect(K.loud());vol.gain.value=from;src.start(at,Math.max(0,offset));
    }
    // Moves a level through [time, value] pairs. Always says where it starts: a level planned ahead can't look up what it will be by then
    function glide(p,pts){p.setValueAtTime(pts[0][1],pts[0][0]);pts.slice(1).forEach(function(q){p.exponentialRampToValueAtTime(q[1],q[0]);});}
    function hushAll(sec){
      if(!on)return;var c=ctx.currentTime;
      [[vol,src]].concat(said).forEach(function(p){if(p[0]){p[0].gain.cancelScheduledValues(c);p[0].gain.setValueAtTime(p[0].gain.value,c);p[0].gain.linearRampToValueAtTime(0,c+sec);try{p[1].stop(c+sec+.05);}catch(e){}}});
    }
    quiet=hushAll;
    function sound(buf,at,v){var s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;g.gain.value=v;s.connect(g);g.connect(K.loud());s.start(at);said.push([g,s]);return g;}

    function lines(at){
      t.talk.l.forEach(function(l){plan.push([at+l[0],function(){put('<b>'+esc(l[1])+'</b>','line');}]);});
      plan.push([at-.01,function(){note('');}]);
      if(t.talk.by)(t.talk.n||[[0,t.talk.s]]).forEach(function(n){plan.push([at+n[0],function(){by.textContent=t.talk.by;}],[at+n[1],function(){by.textContent='';}]);});
    }
    function countdown(at,level,tone){                                    // at: when "ten" is said, on the tunnel's own clock
      go=at+COUNT;
      plan.push([at-.25,function(){phase='count';say.innerHTML='';by.textContent='';o.el.classList.add('counting');scene.want=2.2;scene.beat=function(){return clock()-at;};}]);
      for(var i=0;i<COUNT;i++)(function(i){plan.push([at+i,function(){
        num.innerHTML='<b>'+(COUNT-i)+'</b>';scene.lit=.55+.05*i;scene.kick=1;scene.want=2.4+i*.6;
      }]);})(i);
      plan.push([go,out]);
      if(!on)return;
      var a=t0+at,b=t0+go;
      if(file[2]){
        var ten=sound(file[2],a,.56).gain;ten.setValueAtTime(1,b-.03);
        if(file[1]){ten.setValueAtTime(1,b+.4);ten.linearRampToValueAtTime(.25,b+.8);}       // "go", then the song takes over
      }
      if(!file[1])return;
      glide(wall.frequency,[[a-.2,tone],[a,1300],[b-.7,12000]]);
      glide(vol.gain,[[a-.2,level],[a,.42],[b-.7,.52],[b-.42,.02]]);
      vol.gain.setValueAtTime(.02,b-.03);vol.gain.linearRampToValueAtTime(1,b);
      wall.frequency.setValueAtTime(20000,b-.03);
    }
    function jump(){
      var c=clock(),at=c+.5;plan=[];phase='count';
      if(on){hushAll(.25);said=[];if(file[1])song(ctx.currentTime+.05,t.drop-COUNT-.45,.34);}
      countdown(at,.34,900);
    }
    // Go: the light takes the screen, the crest lands, the workout starts
    function crest(){
      box.innerHTML=window.Crest?'<div class="n-crest"></div>':'';if(window.Crest)box.querySelector('.n-crest').appendChild(Crest.svg('solid'));
    }
    function pound(){                                                                  // every beat, or every other one when the song is faster than two and a half a second
      var step=60/t.bpm*(t.bpm>145?2:1);o.el.style.setProperty('--beat',step+'s');o.el.classList.add('pound');
      scene.beat=function(){return (clock()-go)/step;};
      for(var q=step;q<2.6;q+=step)plan.push([go+q,function(){scene.kick=.85;}]);
    }
    function out(){
      phase='go';o.el.classList.remove('counting');crest();scene.lit=1;scene.want=5.5;if(!calm){n.flash=.85;o.el.classList.add('boom');if(on&&file[1])pound();}
      Start.enter();tail=on&&file[1]?file[1].duration-t.drop:0;
      plan.push([go+2.7,function(){end();}]);
    }
    function speak(){
      var lost=!mute&&!file[0]&&!file[1],len=t.talk.s,head=Math.max(lost?3.5:1.2,LEAD-(performance.now()-opened)/1000),stop=head+len;
      phase='talk';ctx=K.audio();on=K.live()&&!!(file[0]||file[1]);
      if(on)note('');else note(mute?'Sound is turned off in Settings':lost?"The sound didn't load. Check the Wi-Fi":'This device is keeping the sound off',true);
      t0=on?ctx.currentTime+.06:performance.now();
      far.style.transitionDuration=(stop+4)+'s';o.el.classList.add('moving');
      scene.beat=on&&file[1]?function(){var c=clock();return (c-(t.rest?stop+1.2:go||stop+15)+0)*t.bpm/60/(t.bpm>120?2:1);}:null;
      if(!t.rest&&!hurry){
        var ten=stop+.9;go=ten+COUNT;
        if(on&&file[1]){song(t0,t.drop-go,.0001);var h=t0+head;glide(wall.frequency,[[t0,3000],[h-.7,3000],[h,520],[t0+stop,1700]]);glide(vol.gain,[[t0,.0001],[t0+.5,.68],[h-.7,.68],[h,.44],[t0+stop,.44]]);
          if(file[3])sound(file[3],t0,.6);}
        if(on&&file[0])sound(file[0],t0+head,.66);
        lines(head);
        plan.push([head+len*.5,function(){scene.lit=.62;scene.want=.9;}]);plan.push([head+len*.85,function(){scene.lit=.72;scene.want=1.2;}]);
        countdown(ten,.44,1700);
      }else if(t.rest){
        if(on&&file[1]){song(t0,t.drop-stop-1.2,.0001);wall.frequency.value=9000;glide(vol.gain,[[t0,.0001],[t0+1.6,.8],[t0+Math.max(1.7,head-.5),.8],[t0+Math.max(2,head+.1),.5],[t0+stop,.5],[t0+stop+1.6,.95]]);}
        if(on&&file[0])sound(file[0],t0+head,.8);
        lines(head);
        plan.push([stop+1.2,function(){phase='go';o.el.classList.add('calm-crest');crest();scene.lit=1;}]);
        plan.push([stop+7,function(){if(on&&vol){var c=ctx.currentTime,q=vol.gain.value;vol.gain.cancelScheduledValues(c);glide(vol.gain,[[c,Math.max(.0001,q)],[c+3.5,.0001]]);}end();}]);
      }else{
        if(on&&file[1])song(t0,t.drop-COUNT-.7,.34);
        countdown(.7,.34,900);
      }
    }
    // Every sound comes in on its own, so a slow or missing one never silences the rest
    function take(i,name,p){
      used.push(name);
      return K.clip(name).then(function(b){
        if(!b||file[i]||phase!=='load')return !!(b||file[i]);               // too late, or another one got here first
        file[i]=b;
        if(p&&i)['music','bpm','drop'].forEach(function(k){t[k]=p[k];});
        else if(p&&p.id!==t.id){t.id=p.id;t.talk=p.talk;card();}
        return true;
      });
    }
    function find(i){                                                      // not there: the list on this device may be an old one, so get today's. Failing that, one that is saved here
      function get(p){return p?take(i,i?p.music:'tunnel/'+p.id,p):false;}
      return get(t).then(function(y){return y||load(true).then(pick).then(get,function(){return false;});}).then(function(y){return y||saved(t.rest,i).then(get);});
    }
    function gather(){
      var left=t.rest?2:4,asked=false,done=function(){left--;};
      if(mute)return K.wait(700);
      find(0).then(done,done);find(1).then(done,done);
      if(!t.rest){take(2,'tunnel/count').then(done,done);take(3,'impact').then(done,done);}
      K.wake(1800).then(function(y){awake=y;if(!y)blocked=performance.now();});
      return new Promise(function(ok){(function look(){
        var s=(performance.now()-opened)/1000;
        if(o.over)return ok();
        if(blocked>0){
          note((window.TV&&TV.on?'Press OK':matchMedia('(pointer:coarse)').matches?'Tap':'Click')+' for sound',true);
          if(performance.now()-blocked>12000){blocked=-1;awake=true;}             // nobody there: go on without it
        }else if(awake&&s>.7&&(left<=0||s>30||hurry&&(file[1]&&file[2]||s>8)))return ok();
        else if(s>2.5&&!hurry)note('Loading the sound');
        if(s>10&&!asked&&!file[0]){asked=true;saved(t.rest,0).then(function(p){if(p)take(0,'tunnel/'+p.id,p);});}      // slow Wi-Fi: play one that is here
        setTimeout(look,80);
      })();});
    }
    gather().then(function(){
      if(o.over)return;
      speak();
      var was=-1,still=0;
      tick=setInterval(function(){
        if(o.over)return;
        var c=clock();
        // The device took the sound away halfway: carry on by the ordinary clock
        if(on){if(c===was){if(++still===20)K.audio();if(still>60){hushAll(.1);on=false;t0=performance.now()-c*1000;}}else still=0;was=c;}
        plan.filter(function(p){return p[0]<=c;}).sort(function(a,b){return a[0]-b[0];}).forEach(function(p){if(o.over)return;var i=plan.indexOf(p);if(i<0)return;plan.splice(i,1);p[1]();});
      },25);
    });
    return o.done.then(function(){
      clearInterval(tick);
      if(!t.rest&&!left&&phase!=='go'){Start.enter();hushAll(.5);}          // pressed during the countdown: in you go
      else if(left)hushAll(.6);
      if(tail)tail=Math.max(0,tail-(clock()-go));
      return K.tideOut(o,left);
    }).then(function(){used.forEach(K.forget);});
  }).then(function(){
    label();
    var on=!t.rest&&!left;
    after={owed:on&&Show.setting('music')!==0,quiet:quiet,timer:setTimeout(function(){after=null;K.music(false);if(on)Start.play();else Start.free();},tail*1000)};
  });
}

load().then(function(){
  label();
  // The TV fetches the next one early, so it starts the moment the button is pressed
  if(window.TV&&TV.on&&Show.setting('voice')!==0)setTimeout(function(){var t=pick();['tunnel/'+t.id,t.music,'tunnel/count'].forEach(function(f){fetch('sound/'+f+'.mp3').catch(function(){});});},4000);
}).catch(function(){});
window.Tunnel={run:run,label:label,pick:function(){return data&&pick();}};
// Sent here by the phone
var sent=/^#tunnel-(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.exec(location.hash);
if(sent){history.replaceState(null,'',location.pathname);window.addEventListener('load',function(){if(state.day!==sent[1]){state.day=sent[1];renderAll();}setTimeout(run,700);});}
})();
