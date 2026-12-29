/* ══ LEHOCKY GYM: the show. Announcer, walk-in, takeovers and the night screen ══
   Everything is built from the crest: shield, moon and water, always together and at
   the same size. The tide carries you in and out of the workout. */
(function(){
"use strict";
var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function setting(k,v){
  var o={};try{o=JSON.parse(localStorage.getItem('lehocky_device'))||{};}catch(e){}
  if(v===undefined)return o[k];
  o[k]=v;try{localStorage.setItem('lehocky_device',JSON.stringify(o));}catch(e){}
}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}

// ── Sound: short recorded clips, joined into sentences ──
var ctx=null,cache={},speaking=null;
function audio(){
  if(!ctx)try{ctx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}
  if(ctx.state==='suspended')ctx.resume().catch(function(){});
  return ctx;
}
// Voice, music and hits play at once. This evens them out so the loudest moment doesn't crackle on a TV
var bus=null;
function out(){
  if(!bus){
    bus=ctx.createDynamicsCompressor();bus.threshold.value=-12;bus.knee.value=6;bus.ratio.value=14;bus.attack.value=.002;bus.release.value=.18;
    var g=ctx.createGain();g.gain.value=.82;bus.connect(g);g.connect(ctx.destination);
  }
  return bus;
}
// Browsers keep sound off until someone touches the page once
['pointerdown','keydown'].forEach(function(n){document.addEventListener(n,audio,{capture:true,passive:true});});
function live(){return !!ctx&&ctx.state==='running'&&setting('voice')!==0;}
function clip(name){
  if(!cache[name])cache[name]=fetch('sound/'+name+'.mp3').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();})
    .then(function(b){return new Promise(function(ok,no){ctx.decodeAudioData(b,ok,no);});}).catch(function(){delete cache[name];return null;});
  return cache[name];
}
function play(buf,at,vol,offset){
  var s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;g.gain.value=vol;
  s.connect(g);g.connect(out());s.start(at||0,offset||0);
  return {src:s,gain:g};
}
function effect(name,vol){
  if(!live())return Promise.resolve();
  return clip(name).then(function(b){if(b&&live())play(b,0,vol||.8);});
}
var BEAT={duration:.32,beat:1};                              // '-' in a sentence is a short pause
function voices(names){return Promise.all(names.map(function(n){return n==='-'?BEAT:clip('voice/'+n);}));}
// Say a few clips in a row. Resolves when the last one ends; returns at once when sound is off
var GAP=.05;
function length(bufs){return bufs.reduce(function(a,b){return a+(b?b.duration+GAP:0);},0);}
function sayBuffers(bufs){
  if(!live())return Promise.resolve(false);
  var t=ctx.currentTime+.03,mine=[];
  hush();bufs.forEach(function(b){if(b){if(!b.beat)mine.push(play(b,t,1));t+=b.duration+GAP;}});
  speaking=mine;
  return wait((t-ctx.currentTime)*1000).then(function(){return true;});
}
function say(names){return live()?voices(names).then(sayBuffers):Promise.resolve(false);}
function hush(){(speaking||[]).forEach(function(p){try{p.src.stop();}catch(e){}});speaking=null;}
var HAS={};(function(){var i;for(i=1;i<=60;i++)HAS['n'+i]=1;for(i=65;i<=500;i+=5)HAS['n'+i]=1;for(i=1;i<=20;i++)HAS['f'+i]=1;for(i=1;i<=24;i++)HAS['w'+i]=1;})();

// ── Night water, drawn on a canvas ──
function Night(cv){
  var W,H,x=cv.getContext('2d'),t0=performance.now(),raf=0,last=0,stars=[],self=this;
  this.horizon=.66;this.light={x:.5,w:.2,glow:.3};this.rings=[];this.tide=null;this.flash=0;this.onframe=null;
  var most=window.TV&&TV.on?1120:1600,fine=true,took=[];
  function size(){var k=Math.min(1,most/innerWidth);W=cv.width=Math.round(innerWidth*k);H=cv.height=Math.round(innerHeight*k);}
  size();window.addEventListener('resize',size);
  for(var i=0;i<110;i++)stars.push([Math.random(),Math.random()*.58,Math.random()*1.3+.4,Math.random()*6]);
  function wave(px,t){return Math.sin(px*5+t*1.3)*.5+Math.sin(px*11-t*1.9)*.3+Math.sin(px*23+t*2.7)*.2;}
  function draw(t){
    var h=self.horizon*H,l=self.light,i;
    x.clearRect(0,0,W,H);
    if(!self.open){
      var s=x.createLinearGradient(0,0,0,h);s.addColorStop(0,'#050d10');s.addColorStop(1,'#10262c');x.fillStyle=s;x.fillRect(0,0,W,h+1);
      stars.forEach(function(a){x.globalAlpha=.25+.35*Math.abs(Math.sin(t*.6+a[3]));x.fillStyle='#f5f0e1';x.fillRect(a[0]*W,a[1]*H,a[2],a[2]);});x.globalAlpha=1;
      // a quiet glow where the sky meets the water
      s=x.createRadialGradient(l.x*W,h,0,l.x*W,h,H*.75);s.addColorStop(0,'rgba(118,184,190,'+(.3*l.glow)+')');s.addColorStop(.4,'rgba(118,184,190,'+(.1*l.glow)+')');s.addColorStop(1,'rgba(118,184,190,0)');x.fillStyle=s;x.fillRect(0,0,W,h);
      s=x.createLinearGradient(0,h,0,H);s.addColorStop(0,'#17434a');s.addColorStop(.5,'#0d2a30');s.addColorStop(1,'#071215');x.fillStyle=s;x.fillRect(0,h,W,H-h);
      var n=fine&&!self.slow?34:18;
      for(i=0;i<n;i++){
        var f=i/(n-1),y=h+Math.pow(f,1.7)*(H-h),k=.25+f;
        // long quiet swell
        x.strokeStyle='rgba(108,192,196,'+(.05+.07*(1-f))+')';x.lineWidth=1+f*2;x.beginPath();
        for(var q=0;q<=24;q++){var px=q/24,yy=y+wave(px+f*3,t*.7)*k*4;if(q)x.lineTo(px*W,yy);else x.moveTo(0,yy);}x.stroke();
        // broken light: cream, jade and blue-green in turn
        var w=l.w*H*(.35+f*1.5)*(.55+.45*Math.sin(t*1.7+i*2.1)),ox=Math.sin(t*1.1+i*1.7)*l.w*H*(.1+f*.35);
        x.fillStyle='rgba('+['245,240,225,','143,211,176,','108,192,196,'][i%3]+((.1+.42*l.glow)*(1-f*.72))+')';
        x.beginPath();x.ellipse(l.x*W+ox,y,Math.max(0,w),1+f*4.5,0,0,7);x.fill();
      }
      self.rings=self.rings.filter(function(r){return t-r<2.6;});
      self.rings.forEach(function(r){var a=Math.max(0,(t-r)/2.6);x.strokeStyle='rgba(245,240,225,'+(.5*(1-a)*(1-a))+')';x.lineWidth=3*(1-a)+.5;x.beginPath();x.ellipse(W/2,h+H*.03,a*W*.75,a*H*.16,0,0,Math.PI);x.stroke();});
      if(self.flash>0){x.fillStyle='rgba(234,247,230,'+self.flash+')';x.fillRect(0,0,W,H);self.flash=Math.max(0,self.flash-.035);}
    }
    if(self.tide!==null){                                     // 0 is the bottom of the screen, 1 covers it
      if(self.words)self.words.style.clipPath='inset(-20% -20% '+Math.min(100,self.tide*112).toFixed(1)+'% -20%)';     // the water takes the words
      var top=H-self.tide*H*1.12,a=H*.03;
      [[1.5,'rgba(63,149,155,.55)',1.7],[0,'#1f5a62',1]].forEach(function(l){
        x.beginPath();x.moveTo(0,H);for(var q=0;q<=48;q++){var px=q/48;x.lineTo(px*W,top-l[0]*a+wave(px*.8+l[0],t*2.4)*a*l[2]);}x.lineTo(W,H);x.closePath();
        if(!l[0]){var g=x.createLinearGradient(0,top,0,top+H);g.addColorStop(0,'#2b727a');g.addColorStop(.12,l[1]);g.addColorStop(1,'#0f343b');x.fillStyle=g;}else x.fillStyle=l[1];
        x.fill();
        if(!l[0]){x.strokeStyle='rgba(245,240,225,.75)';x.lineWidth=H*.004;x.beginPath();for(q=0;q<=48;q++){px=q/48;var yy=top+wave(px*.8,t*2.4)*a;if(q)x.lineTo(px*W,yy);else x.moveTo(0,yy);}x.stroke();}
      });
    }
  }
  function loop(now){raf=requestAnimationFrame(loop);if(now-last<(self.slow?100:30))return;
    // Too slow for this device: draw smaller, then simpler
    if(!self.slow&&last){took.push(now-last);if(took.length>9){var av=took.reduce(function(a,b){return a+b;},0)/took.length;took=[];if(av>58&&most>560){most=Math.max(560,most*.66);fine=false;size();}}}
    last=now;var t=(now-t0)/1000;if(self.onframe)self.onframe(t);draw(t);}
  this.ring=function(){this.rings.push((performance.now()-t0)/1000);};
  this.stop=function(){cancelAnimationFrame(raf);window.removeEventListener('resize',size);};
  // Move numbers over time: to(light,{glow:1},800)
  this.to=function(obj,goal,ms,ease){
    var from={},s=performance.now();Object.keys(goal).forEach(function(k){from[k]=obj[k];});
    return new Promise(function(done){(function step(){
      var p=Math.min(1,(performance.now()-s)/ms),e=ease?ease(p):1-Math.pow(1-p,3);
      Object.keys(goal).forEach(function(k){obj[k]=from[k]+(goal[k]-from[k])*e;});
      if(p<1)requestAnimationFrame(step);else done();
    })();});
  };
  raf=requestAnimationFrame(loop);
}
var inOut=function(p){return p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;};

// ── Stage: one full-screen thing at a time ──
var line=Promise.resolve(),current=null;
function queue(fn){line=line.then(fn,fn);return line;}
function stage(cls,label){
  var st=document.createElement('div');st.className='stage night '+cls;st.setAttribute('role','dialog');st.setAttribute('aria-modal','true');st.setAttribute('aria-label',label);st.tabIndex=-1;
  st.innerHTML='<canvas class="night-cv"></canvas><div class="words"></div>';
  document.body.appendChild(st);
  var back=document.activeElement,n=new Night(st.querySelector('canvas'));n.words=st.querySelector('.words');var o={el:st,night:n,over:false};
  o.done=new Promise(function(r){o.skip=function(){if(!o.over){o.over=true;r();}};});
  function key(e){if(e.key==='Tab'){e.preventDefault();return;}if(/^(Shift|Control|Alt|Meta|AudioVolume.*)$/.test(e.key))return;e.preventDefault();e.stopPropagation();o.skip();}
  document.addEventListener('keydown',key,true);st.addEventListener('click',o.skip);
  o.pause=function(ms){return Promise.race([wait(ms),o.done]);};
  o.remove=function(){document.removeEventListener('keydown',key,true);n.stop();st.remove();current=null;if(back&&back.isConnected)back.focus({preventScroll:true});};
  current=o;st.focus({preventScroll:true});
  return o;
}
var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
// Words stand on the horizon and are mirrored in the water
function words(o,big,small){
  var box=o.el.querySelector('.words'),len=big.length,html=(small?'<span class="w-small">'+esc(small)+'</span>':'')+'<b>'+esc(big)+'</b>';
  box.style.setProperty('--len',Math.max(6,len));
  box.innerHTML='<div class="w-up">'+html+'</div><div class="w-down" aria-hidden="true"><b>'+esc(big)+'</b></div>';
  box.classList.remove('hit');void box.offsetWidth;box.classList.add('hit');
}
// The tide comes up over the screen, then drains away and leaves the page behind
function tideOut(o,quick){
  var n=o.night;
  if(calm){o.remove();return Promise.resolve();}
  n.tide=1-n.horizon;
  return n.to(n,{tide:1.06},quick?420:760,inOut).then(function(){
    n.open=true;o.el.classList.add('open');o.el.querySelector('.words').innerHTML='';
    return n.to(n,{tide:-.06},quick?520:1000,inOut);
  }).then(o.remove);
}

// The mark: shield, moon and water. Water runs in, the shield comes down on it, the moon settles
function putMark(o,cls){
  var d=document.createElement('div');d.className='n-mark '+(cls||'');
  if(window.Crest)d.appendChild(Crest.mark(calm?'':'build'));
  o.el.insertBefore(d,o.el.querySelector('.words'));return d;
}

// ── The walk-in: what today is, what you did last time, then the crest ──
/* scenes: [{big, small, say:[clip names]}]  */
function intro(scenes){
  return queue(function(){
    var o=stage('walkin','Walk-in'),n=o.night,l=n.light,bed=null,bufs=[],total=0,mk=putMark(o),lead=calm?300:1900,hold=1500;
    audio();l.glow=.1;n.to(l,{glow:.45},calm?1:1800);
    if(!calm)setTimeout(function(){n.ring();},1450);            // the shield lands
    var ready=live()||ctx?Promise.race([Promise.all([clip('bed'),clip('impact')].concat(scenes.map(function(s){return voices(s.say);}))),wait(2500).then(function(){return null;})]):Promise.resolve(null);
    return ready.then(function(r){
      if(o.over)return;
      var on=r&&live();
      if(on)bufs=r.slice(2);
      scenes.forEach(function(s,i){s.ms=on?Math.max(1700,length(bufs[i])*1000+500):2100;total+=s.ms/1000;});
      total+=lead/1000;
      // The music peaks 17.4 s in: start it so that the peak lands on the crest
      if(on&&r[0]){bed=play(r[0],0,.0001,Math.max(0,17.4-total));bed.gain.gain.exponentialRampToValueAtTime(.62,ctx.currentTime+.8);}
      return o.pause(lead).then(function(){
        return scenes.reduce(function(p,s,i){
          return p.then(function(){
            if(o.over)return;
            words(o,s.big,s.small);n.ring();
            n.to(l,{glow:.45+.35*(i+1)/scenes.length},900);
            if(on)sayBuffers(bufs[i]);
            return o.pause(s.ms);
          });
        },Promise.resolve());
      }).then(function(){
        var t=on&&ctx.currentTime,end=o.over?.35:2.6;
        if(bed){bed.gain.gain.cancelScheduledValues(t);bed.gain.gain.setValueAtTime(Math.max(.0001,bed.gain.gain.value),t);bed.gain.gain.exponentialRampToValueAtTime(.0001,t+end);setTimeout(function(){try{bed.src.stop();}catch(e){}},end*1000+200);}
        if(o.over){hush();return;}
        if(on&&r[1])play(r[1],0,.95);
        mk.remove();o.el.querySelector('.words').innerHTML=window.Crest?'<div class="n-crest"></div>':'';
        if(window.Crest)o.el.querySelector('.n-crest').appendChild(Crest.svg('solid'));
        if(!calm)n.flash=.6;l.glow=1;n.ring();o.el.classList.add('boom');
        return o.pause(hold);
      });
    }).then(function(){return tideOut(o,o.over);});
  });
}

// ── Takeover: something worth stopping for ──
/* t: {art, big, note, count:[from,to], unit, say:[..], sound, hold} */
function takeover(t){
  return queue(function(){
    var o=stage('takeover','Milestone'),n=o.night,l=n.light,box=o.el.querySelector('.words');
    audio();l.glow=.1;l.w=.3;n.to(l,{glow:.8},calm?1:1500);putMark(o,'small');
    box.innerHTML='<div class="t-art"><img alt="" src="art/'+t.art+'.svg"></div>'+
      '<div class="t-copy"><p class="t-count"></p><h2 style="--len:'+Math.max(12,t.big.length)+'">'+esc(t.big)+'</h2>'+(t.note?'<p>'+esc(t.note)+'</p>':'')+'</div>';
    var c=box.querySelector('.t-count'),from=t.count?t.count[0]:0,to=t.count?t.count[1]:0,s=performance.now()+500;
    if(t.count)(function roll(){
      var p=calm?1:Math.max(0,Math.min(1,(performance.now()-s)/1900)),v=from+(to-from)*(1-Math.pow(1-p,3));
      c.textContent=Math.round(v).toLocaleString('en-US')+' '+(t.unit||'lb');
      if(p<1&&!o.over)requestAnimationFrame(roll);
    })();
    effect(t.sound||'impact',.9);
    return o.pause(calm?300:950).then(function(){
      if(!o.over){n.ring();if(!calm)splash(o.el,n.horizon);}
      if(!o.over&&t.say)say(t.say);
      return o.pause(t.hold||9000);
    }).then(function(){if(o.over)hush();return tideOut(o,true);});
  });
}

// ── Everyone moved: the whole crest, centred, with each part lighting in turn for the same length of time ──
/* t: {parts:[..], big, say:[..]} */
function whole(t){
  return queue(function(){
    var o=stage('whole-show',t.big),n=o.night,box=o.el.querySelector('.words'),c=Crest.svg('solid'),step=calm?0:650;
    audio();n.horizon=.8;n.light.w=.3;n.light.glow=.15;
    box.innerHTML='<div class="k-crest"></div><div class="k-copy"><h2>'+esc(t.big)+'</h2><p>Built. Through. <span class="k-joy">Joy.</span></p></div>';
    box.querySelector('.k-crest').appendChild(c);
    if(!calm)t.parts.forEach(function(p){o.el.classList.add('off-'+p);});
    return o.pause(calm?100:700).then(function(){
      return t.parts.reduce(function(chain,p,i){
        return chain.then(function(){
          if(o.over)return;
          o.el.classList.remove('off-'+p);o.el.classList.add('hit-'+p);n.ring();
          n.to(n.light,{glow:.15+.75*(i+1)/t.parts.length},500);
          return o.pause(step);
        });
      },Promise.resolve());
    }).then(function(){
      if(!o.over){
        effect('impact',.9);n.ring();o.el.classList.add('all');
        if(!calm){n.flash=.35;splash(o.el,n.horizon);}
        if(t.say)wait(500).then(function(){if(!o.over)say(t.say);});
      }
      return o.pause(9000);
    }).then(function(){if(o.over)hush();return tideOut(o,true);});
  });
}
// Spray thrown up from the waterline
function splash(el,at){
  var cv=document.createElement('canvas'),W=cv.width=innerWidth,H=cv.height=innerHeight,x=cv.getContext('2d'),last=performance.now(),cols=['#f5f0e1','#8fd3b0','#6cc0c4'],ps=[];
  cv.className='spray';cv.setAttribute('aria-hidden','true');el.appendChild(cv);
  for(var i=0;i<(window.TV&&TV.on?120:240);i++){var a=-Math.PI/2+(Math.random()-.5)*2,v=(.35+Math.random()*.75)*H*1.1;ps.push({x:W/2+(Math.random()-.5)*W*.4,y:H*at,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:(1.4+Math.random()*4)*H/1080,l:1.3+Math.random()*1.5,a:0,c:cols[i%3]});}
  (function step(now){
    var dt=Math.min(.05,(now-last)/1000);last=now;x.clearRect(0,0,W,H);ps=ps.filter(function(p){return p.a<p.l;});
    ps.forEach(function(p){p.a+=dt;p.vy+=H*.95*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=Math.max(0,1-p.a/p.l);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();});
    if(ps.length&&cv.isConnected)requestAnimationFrame(step);else cv.remove();
  })(last);
}

// ── Banner: a wave across the bottom that never blocks the workout ──
var bannerTimer;
function banner(b){
  var old=document.querySelector('.banner');if(old)old.remove();
  var d=document.createElement('div');d.className='banner'+(b.best?' best':'');d.setAttribute('role','status');
  d.innerHTML='<svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 36C130 82 300 84 440 48S620 8 720 8S880 12 1000 48S1310 82 1440 36V140H0Z"/></svg><i></i><div><span>'+esc(b.small||'')+'</span><b>'+esc(b.big)+'</b></div>';
  if(window.Crest)d.querySelector('i').appendChild(Crest.mark());
  document.body.appendChild(d);
  if(b.sound)effect(b.sound,.7);if(b.say)setTimeout(function(){say(b.say);},b.sound?700:0);
  clearTimeout(bannerTimer);bannerTimer=setTimeout(function(){d.classList.add('gone');setTimeout(function(){d.remove();},600);},b.hold||(b.best?6500:4200));
}

// ── Night screen: what the TV shows when nobody is training ──
function idle(info){
  if(current||document.querySelector('.stage'))return;
  var o=stage('idle','Night screen. Press any key to go back to the workout'),n=o.night,box=o.el.querySelector('.words'),tick;
  var mk=putMark(o);n.slow=true;n.light.glow=.3;
  function draw(){
    var i=info(),d=new Date(),h=d.getHours(),drift=(d.getMinutes()%20-10)*.12;
    box.style.transform=mk.style.transform='translateX('+drift+'vw)';n.light.x=.5+drift/100;        // nothing burns in
    box.innerHTML='<div class="i-clock">'+((h%12)||12)+':'+String(d.getMinutes()).padStart(2,'0')+'</div><p>'+esc(i.line)+'</p>'+(i.sub?'<p class="i-sub">'+esc(i.sub)+'</p>':'');
  }
  draw();tick=setInterval(draw,15000);
  o.done.then(function(){clearInterval(tick);tideOut(o,true);});
  return o;
}

window.Show={intro:intro,takeover:takeover,whole:whole,banner:banner,idle:idle,say:say,effect:effect,setting:setting,has:function(k){return !!HAS[k];},live:live,
  busy:function(){return !!current;},stop:function(){if(current)current.skip();},soundReady:function(){return !!ctx&&ctx.state==='running';}};
})();
