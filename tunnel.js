/* ══ LEHOCKY GYM: the tunnel. Music, a speech and a countdown, then straight into the workout ══
   Every day has its own speech, all written for this gym. The music rises with him, stops dead, leaves him alone for the
   last words, and then it drops. The countdown rides the drop, and go lands eight bars in.
   tunnel.json holds the running order and, for each speech: t its title, s its length, l every line with when it is spoken
   and how (L talking, B pushing, F shouting, S loudest, E the last words), c when everything stops, and b how long each of
   those stretches lasts, for the music under it. A beat is: name, beats a minute, and where in its file the drop, the build
   and the end of the build are. Rest days are quieter: old words, credited with by, over calm water. */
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
  return tune({id:id,talk:data.talks[id],rest:rest},m);
}

function tune(o,m){o.music='tunnel/m-'+m[0];o.bpm=m[1];o.drop=m[2];o.build=m[3];o.stop=m[4];return o;}

// A speech or a song that is already on this device, for when the internet is no help
function saved(rest,song){
  if(!window.caches||rest&&song)return Promise.resolve(null);
  var p=pick(),list=song?data.music:rest?data.rest:data.train,from=Math.max(0,song?list.findIndex(function(m){return 'tunnel/m-'+m[0]===p.music;}):list.indexOf(p.id));
  return list.slice(from).concat(list.slice(0,from)).reduce(function(chain,x){
    return chain.then(function(hit){
      if(hit)return hit;
      return caches.match('sound/tunnel/'+(song?'m-'+x[0]:x)+'.mp3').then(function(r){return !r?null:song?tune({},x):{id:x,talk:data.talks[x]};});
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
  if(window.Sync&&Sync.tvElsewhere()&&!Sync.taken()){Sync.send({do:'tunnel',p:L.plan,d:state.day,w:Who.me});gymToast('Playing on the TV');return;}
  run();
});
new MutationObserver(label).observe(start,{attributes:true,attributeFilter:['class','hidden']});
new MutationObserver(function(){setTimeout(label,0);}).observe(document.getElementById('workoutPanel'),{childList:true});

// ── The tunnel, drawn. Every gate is an arch of moonlight on two shield posts over a line of water ──
// Drawn by the graphics chip. The shapes are handed over once, and after that each frame is only a few numbers, which
// leaves a TV stick's slow processor free. Where there is no such chip, Scene below paints the same thing by hand
function glass(cv,clock){
  var gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  if(!gl)return null;
  var self={speed:.6,want:.6,lit:.5,kick:0,beat:null,dim:0,lost:null},GAP=.85,N=14,shade=0,W=0,H=0,s=0,last=0,run=0,key='',shape={},CREAM=[.961,.941,.882],JADE=[.561,.827,.69],WATER=[.424,.753,.769];
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();if(self.lost)self.lost();});
  var HEAD='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  function program(names,v,f){
    var p=gl.createProgram();names.forEach(function(n,i){gl.bindAttribLocation(p,i,n);});[[gl.VERTEX_SHADER,'precision highp float;'+v],[gl.FRAGMENT_SHADER,HEAD+f]].forEach(function(q){var h=gl.createShader(q[0]);gl.shaderSource(h,q[1]);gl.compileShader(h);gl.attachShader(p,h);});
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('tunnel: '+gl.getProgramInfoLog(p));
    var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(var i=0;i<n;i++){var a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a);}
    return {p:p,u:u};
  }
  function mesh(data,sizes){                                                         // sizes: how many numbers each attribute takes
    var b=gl.createBuffer(),step=sizes.reduce(function(a,c){return a+c;},0);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return {b:b,n:data.length/step,use:function(){gl.bindBuffer(gl.ARRAY_BUFFER,b);var o=0;for(var i=0;i<4;i++){if(i<sizes.length){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sizes[i],gl.FLOAT,false,step*4,o*4);o+=sizes[i];}else gl.disableVertexAttribArray(i);}}};
  }
  // The light at the far end. A pinch of noise keeps the dark from breaking into bands on a big screen
  // Worked out in screen heights, not dots: older TV chips can't square big numbers
  var sky=program(['a'],'attribute vec2 a;uniform vec2 c;uniform float asp;varying vec2 v;void main(){v=vec2(a.x*.5*asp,a.y*.5+.5)-c;gl_Position=vec4(a,0.,1.);}',
    'uniform float r,dim;uniform vec3 k;varying vec2 v;void main(){float l=length(v),d=l/r;'+
    'vec4 A=vec4(.961,.941,.882,k.x),B=vec4(.561,.827,.69,k.y),C=vec4(.247,.584,.608,k.z),D=vec4(.247,.584,.608,0.);'+
    'vec4 m=d<.16?mix(A,B,d/.16):d<.48?mix(B,C,(d-.16)/.32):mix(C,D,min(1.,(d-.48)/.52));'+
    'vec3 o=mix(vec3(.02,.051,.063),m.rgb,m.a);o*=1.-dim*(1.-smoothstep(.1,.62,l));'+
    'o+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/200.;gl_FragColor=vec4(o,1.);}');
  var full=mesh([-1,-1,3,-1,-1,3],[2]);
  // Beams through the haze, soft at the edges
  var ray=program(['a'],'attribute vec2 a;uniform float turn,far,asp;varying float v,l;void main(){float j=a.x,w=a.y;v=w;l=abs(w);float t=turn+j*.698+sin(j*2.3+turn*2.)*.16+w*(.05+.035*sin(j*1.7))*1.5;'+
    'gl_Position=vec4(cos(t)*far*2./asp*l,.2-sin(t)*far*2.*l,0.,1.);}',
    'uniform float a;varying float v,l;void main(){float e=l>.001?abs(v)/l:0.;gl_FragColor=vec4(vec3(.561,.827,.69)*a*(1.-e*e)*(1.-.45*l),1.);}');
  var rays=mesh([].concat.apply([],[0,1,2,3,4,5,6,7,8].map(function(j){return [j,0,j,-1,j,1];})),[2]);
  // One gate: its glow, its line, the floor under it and the strips to the next. dz is how far behind the gate a point lies
  var gate=program(['p','e','c'],'attribute vec3 p;attribute vec3 e;attribute vec4 c;uniform float z,asp;uniform vec2 a;varying vec3 col;varying float d,w;varying vec2 k;'+
    'void main(){float q=max(.05,z+p.z);gl_Position=vec4(p.x*2./asp,.2*q-2.*p.y,0.,q);col=c.rgb;d=e.x;w=e.y;k=vec2(c.a*mix(a.x,a.y,e.z),q);}',
    'uniform float px;varying vec3 col;varying float d,w;varying vec2 k;void main(){float o=k.y*px,x=abs(d);'+
    'float hot=clamp((w-x)/o+.5,0.,1.)*min(1.,2.*w/o),in_=clamp((w*.35-x)/o+.5,0.,1.)*min(1.,.7*w/o),g=max(0.,1.-x/.066);g=w>.004?g*g*g*.6:0.;'+
    'gl_FragColor=vec4((col*(hot+g)+vec3(in_*.45))*k.x,1.);}');
  // Specks rushing past
  var dash=program(['a','c'],'attribute vec4 a;attribute vec3 c;uniform float run,far,asp,on,fast;varying vec4 col;varying float v;void main(){float f=a.y+run*a.z,p=fract(f),t=a.x+floor(f)*2.4,'+
    'r0=pow(p,2.4)*far*.75,r=a.w<0.?r0:r0*(1.08+.3*fast),sd=abs(a.w)<1.5?1.:-1.;v=sd;vec2 n=vec2(cos(t),sin(t)*.8);vec2 q=n*r+normalize(vec2(-n.y,n.x))*sd*(.0008+p*.0026);'+
    'gl_Position=vec4(q.x*2./asp,.2-q.y*2.,0.,1.);col=vec4(c,.75*on*p);}','varying vec4 col;varying float v;void main(){gl_FragColor=vec4(col.rgb*col.a*(1.-v*v*v*v),1.);}');
  var bits=[];for(var i=0;i<44;i++){var a0=Math.random()*6.283,p0=Math.random(),w0=.5+Math.random()*1.4,cc=[CREAM,JADE,WATER][i%3];[-1,-2,1,1,-2,2].forEach(function(q){bits.push(a0,p0,w0,q,cc[0],cc[1],cc[2]);});}
  bits=mesh(bits,[4,3]);
  var veil=program(['a'],'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}','uniform vec4 c;void main(){gl_FragColor=c;}');
  function build(asp){                                                                // the same proportions as Scene
    var tall=asp<1,hw=tall?asp*.42:asp*.33,rise=tall?asp*.42:.4,sp=tall?-.05:-.03,fy=tall?.26:.36,o=[],G=.066;
    function quad(A,B){[A[0],A[1],B[0],B[0],A[1],B[1]].forEach(function(v){o.push.apply(o,v);});}
    function line(pts,shut){                                                           // points: x, y, colour. Draws it, and again lying on the wet floor
      [0,1].forEach(function(wet){
        var prev=null;pts.forEach(function(p,i){
          var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/l,ny=dx/l;
          var e=[-1,1].map(function(q){var x=p[0]+nx*q*G,y=p[1]+ny*q*G;if(wet)y=fy+(fy-y)*.55;return [x,y,0,q*G,.0065,wet,p[2][0],p[2][1],p[2][2],1];});
          if(prev)quad(prev,e);prev=e;
        });
      });
    }
    var arch=[[-hw,fy,CREAM],[-hw,sp+.06,CREAM]],q;for(q=0;q<=56;q++){var t=Math.PI*(1+q/56);arch.push([Math.cos(t)*hw,sp+Math.sin(t)*rise,JADE]);}arch.push([hw,sp+.06,CREAM],[hw,fy,CREAM]);
    line(arch);line([[-hw,fy,WATER],[hw,fy,WATER]]);
    [[-hw,sp,CREAM],[hw,sp,CREAM],[-hw,fy,WATER],[hw,fy,WATER]].concat([-.78,0,.78].map(function(o){return [Math.sin(o)*hw,sp-Math.cos(o)*rise,JADE];})).forEach(function(p){
      var l=Math.sqrt(p[0]*p[0]+p[1]*p[1]),nx=-p[1]/l,ny=p[0]/l;
      quad.apply(null,[.2,.75].map(function(f){return [-1,1].map(function(q){return [p[0]+nx*q*.006,p[1]+ny*q*.006,GAP*f,q*.006,.003,0,p[2][0],p[2][1],p[2][2],.8];});}));
    });
    if(shape.b)gl.deleteBuffer(shape.b);shape=mesh(o,[3,3,4]);
  }
  self.size=function(w,h){W=cv.width=w;H=cv.height=h;gl.viewport(0,0,W,H);if(key!==(W/H).toFixed(3)){key=(W/H).toFixed(3);build(W/H);}};
  self.draw=function(t,flash){
    if(gl.isContextLost()||!H)return;
    var dt=Math.min(.1,Math.max(0,t-last)),asp=W/H,far=Math.max(1,asp),L=self.lit,j;last=t;
    self.speed+=(self.want-self.speed)*Math.min(1,dt*1.6);if(!calm)s+=self.speed*dt;
    self.kick=Math.max(0,self.kick-dt*2.2);var hit=calm?0:self.kick;shade+=(self.dim-shade)*Math.min(1,dt*6);
    gl.disable(gl.BLEND);gl.useProgram(sky.p);full.use();
    gl.uniform2f(sky.u.c,0,.6);gl.uniform1f(sky.u.asp,asp);gl.uniform1f(sky.u.r,far*(.28+.34*L+.08*hit));gl.uniform1f(sky.u.dim,shade);gl.uniform3f(sky.u.k,Math.min(1,.2+.6*L+.2*hit),.12+.34*L+.12*hit,.08+.24*L+.1*hit);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.useProgram(ray.p);rays.use();gl.uniform1f(ray.u.turn,calm?0:t*.11);gl.uniform1f(ray.u.far,far*1.05);gl.uniform1f(ray.u.asp,asp);gl.uniform1f(ray.u.a,(.02+.05*L+.05*hit)*1.6);gl.drawArrays(gl.TRIANGLES,0,rays.n);
    gl.useProgram(gate.p);shape.use();gl.uniform1f(gate.u.asp,asp);gl.uniform1f(gate.u.px,1/H);
    var beat=self.beat?self.beat():clock()*1.2,first=Math.floor(s/GAP);
    for(j=N;j>=0;j--){
      var id=first+j+1,z=id*GAP-s+.1,deep=Math.min(1,(N*GAP-z)/3),near=Math.min(1,Math.max(0,(z-.3)/.4));
      if(z<.3||deep<=0)continue;
      // light runs down the tunnel towards you, one gate per beat
      var p=((beat+id*.25)%1+1)%1,on=Math.min(1,(.34+.66*Math.exp(-p*3)+.5*hit)*(.5+.6*L))*deep*near;
      gl.uniform1f(gate.u.z,z);gl.uniform2f(gate.u.a,on,on*.3*Math.min(1,Math.max(0,(6-z)/2)));gl.drawArrays(gl.TRIANGLES,0,shape.n);
    }
    var fast=calm?0:Math.max(0,Math.min(1,(self.speed-1.4)/3));run+=dt*(.35+self.speed*.22);
    if(fast>0){gl.useProgram(dash.p);bits.use();gl.uniform1f(dash.u.run,run);gl.uniform1f(dash.u.far,far);gl.uniform1f(dash.u.asp,asp);gl.uniform1f(dash.u.on,fast);gl.uniform1f(dash.u.fast,fast);gl.drawArrays(gl.TRIANGLES,0,bits.n);}
    if(flash>0){gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(veil.p);full.use();gl.uniform4f(veil.u.c,.918,.969,.902,flash);gl.drawArrays(gl.TRIANGLES,0,3);}
  };
  self.wide=function(){return W;};
  self.stop=function(){self.lost=null;var e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext();};
  return self;
}
// The same, painted by hand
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
var FULL=.88,LEAD=3.8,COUNT=10,LATER=3,after=null;      // LATER: bars of the drop before the count starts. after: the last tunnel's song, still playing into the workout
// By how hard he is going: how loud the music is under him, in decibels, and the light, speed and kick of the tunnel
var UNDER={L:-5.5,B:-2,F:1,S:1.3},PUSH={L:[.5,.6,0],B:[.56,.8,0],F:[.68,1.15,.35],S:[.85,1.8,.8]};
function db(d){return Math.pow(10,d/20);}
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
    var o=K.stage('tunnel','The tunnel: '+t.talk.t+'. Press any key to '+(t.rest?'stop':'skip to the countdown')),n=o.night,end=o.skip,box=o.el.querySelector('.words'),ctx=K.audio(),opened=performance.now(),on=false,t0=0,plan=[],tick=0,go=0,step=120/t.bpm,said=[],file=[],phase='load';      // step: half a bar, which is one number of the count
    var mute=!ctx||Show.setting('voice')===0,awake=mute,blocked=0,used=[];
    var clock=function(){return phase==='load'?(performance.now()-opened)/1000:on?ctx.currentTime-t0:(performance.now()-t0)/1000;};
    document.dispatchEvent(new CustomEvent('gym:tunnel'));                        // keeps the screen on
    var scene=null,cv=document.createElement('canvas');cv.className='glass';
    try{scene=glass(cv,clock);}catch(e){console.warn(e);}
    if(scene){
      o.el.insertBefore(cv,o.el.firstChild);o.el.classList.add('gl');n.dive(scene);
      scene.lost=function(){                                                     // the graphics chip let go of it: carry on by hand
        var was=scene;scene=new Scene(clock);['speed','want','lit','kick','beat'].forEach(function(k){scene[k]=was[k];});
        n.dive(null);n.scene=scene.draw;cv.remove();o.el.classList.remove('gl');
      };
    }else{scene=new Scene(clock);n.scene=scene.draw;}
    n.horizon=.76;if(t.rest){scene.want=scene.speed=.3;scene.lit=.4;}
    box.innerHTML='<div class="tn-crest"></div><div class="tn-shade"></div><div class="tn-num" aria-hidden="true"></div><div class="tn-say"></div><p class="tn-by"></p>';
    var say=box.querySelector('.tn-say'),by=box.querySelector('.tn-by'),num=box.querySelector('.tn-num'),far=box.querySelector('.tn-crest');
    if(window.Crest)far.appendChild(Crest.mark());
    function put(html,cls){say.className='tn-say '+(cls||'');say.innerHTML=html;void say.offsetWidth;say.classList.add('in');}
    function card(){put('<b>'+esc(t.talk.t)+'</b>'+(t.talk.by?'<span>'+esc(t.talk.by)+'</span>':''),'card');}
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

    // Rest days: the music comes through a wall while he speaks, and the wall comes down after
    var wall=null,vol=null;
    function song(at,offset,from){
      var src=ctx.createBufferSource();src.buffer=file[1];wall=ctx.createBiquadFilter();wall.type='lowpass';wall.Q.value=.6;wall.frequency.value=900;vol=ctx.createGain();
      src.connect(wall);wall.connect(vol);vol.connect(K.loud());vol.gain.value=from;src.start(at,Math.max(0,offset));said.push([vol,src]);
    }
    // Moves a level through [time, value] pairs. Always says where it starts: a level planned ahead can't look up what it will be by then
    function glide(p,pts){p.setValueAtTime(pts[0][1],pts[0][0]);pts.slice(1).forEach(function(q){p.exponentialRampToValueAtTime(q[1],q[0]);});}
    function hushAll(sec){
      if(!on)return;var c=ctx.currentTime;
      said.forEach(function(p){var g=p[0].gain,v=g.value;g.cancelScheduledValues(c);g.setValueAtTime(v,c);g.linearRampToValueAtTime(0,c+sec);try{p[1].stop(c+sec+.05);}catch(e){}});
    }
    quiet=hushAll;
    // at: on the sound clock. offset, sec: which part of the file. into: a level it shares with others
    function sound(buf,at,v,offset,sec,into){
      var s=ctx.createBufferSource(),g=into||ctx.createGain(),late=Math.max(0,ctx.currentTime-at);s.buffer=buf;if(!into){g.gain.value=v;g.connect(K.loud());}
      s.connect(g);if(sec)s.start(at+late,(offset||0)+late,Math.max(.01,sec-late));else s.start(at+late,(offset||0)+late);said.push([g,s]);return g;
    }
    // Under him: the beat goes round until the build, and the build ends on his last shout. There it all stops and only the echo is left
    function bed(head,cut){
      var b=file[1],g=ctx.createGain(),long=t.stop-t.build,up=t0+cut-long,pts=[[t0+.35,-4],[t0+head-.3,-4]],r,s;g.connect(K.loud());
      if(up>t0){
        r=(up-t0)%t.build;s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=0;s.loopEnd=t.build;s.connect(g);
        s.start(t0,r?t.build-r:0);s.stop(up);said.push([g,s]);
      }
      sound(b,up,1,t.build,long+1.7,g);
      t.talk.b.forEach(function(l,i,all){                                          // it swells in every gap he leaves
        var v=UNDER[l[2]],next=all[i+1];pts.push([t0+head+l[0],v],[t0+head+l[1],v]);
        if(next&&next[0]-l[1]>.5)pts.push([t0+head+l[1]+.25,v+4]);
      });
      glide(g.gain,[[t0,.0001]].concat(pts.map(function(p){return [p[0],db(p[1]-10)*FULL];})));
    }
    // The drop, from the top or from where the count starts. It ducks under the count, holds still for a blink, and go brings it all back
    function drop(at,ten,offset){
      var g=sound(file[1],t0+at,FULL,t.drop+offset).gain,a=t0+Math.max(at,ten-.08),b=t0+go,low=FULL*db(-6);
      g.setValueAtTime(FULL,a);g.linearRampToValueAtTime(low,a+.06);
      g.setValueAtTime(low,b-.24);g.linearRampToValueAtTime(.02,b-.2);g.setValueAtTime(.02,b-.012);g.linearRampToValueAtTime(FULL,b);
    }

    function lines(at){
      t.talk.l.forEach(function(l){plan.push([at+l[0],function(){
        put('<b>'+esc(l[1])+'</b>',l[2]==='S'?'line shout':'line');
        var p=PUSH[l[2]];if(p){scene.lit=p[0];scene.want=p[1];scene.kick=Math.max(scene.kick,p[2]);}
      }]);});
      plan.push([at-.01,function(){note('');}]);
      if(t.talk.by)plan.push([at,function(){by.textContent=t.talk.by;}],[at+t.talk.s,function(){by.textContent='';}]);
    }
    // Everything stops: the lights go out and the last words stand alone. Then the drop
    function dark(at,hit){
      plan.push([at,function(){o.el.classList.add('hush');scene.lit=-.3;scene.speed=scene.want=.12;scene.kick=0;scene.beat=function(){return .7;};}],[at+.45,function(){say.innerHTML='';}]);
      plan.push([hit,function(){
        phase='drop';say.innerHTML='';o.el.style.setProperty('--beat',step+'s');o.el.classList.remove('hush');o.el.classList.add('dropped');
        scene.lit=1;scene.want=6;scene.speed=calm?.3:3.5;scene.kick=1;scene.beat=function(){return (clock()-hit)/step;};if(!calm){n.flash=.85;o.el.classList.add('boom');}
        soon();
      }]);
      for(var q=1;q<LATER*2;q++)plan.push([hit+q*step,function(){scene.kick=.9;}]);
    }
    function countdown(at){                                               // at: when "ten" is said, on the tunnel's own clock. A number every half bar
      go=at+COUNT*step;
      plan.push([at-.12,function(){
        phase='count';say.innerHTML='';by.textContent='';o.el.style.setProperty('--step',step+'s');o.el.classList.remove('boom','dropped','hush');o.el.classList.add('counting');
        scene.want=2.2;scene.dim=.5;scene.beat=function(){return (clock()-at)/step;};soon();
      }]);
      for(var i=0;i<COUNT;i++)(function(i){plan.push([at+i*step,function(){
        num.innerHTML='<b>'+(COUNT-i)+'</b>';scene.lit=.55+.05*i;scene.kick=1;scene.want=2.4+i*.6;
      }]);})(i);
      plan.push([go,out]);
      if(on&&file[2])for(i=0;i<=COUNT;i++)sound(file[2],t0+at+i*step-.3,i<COUNT?.76:.95,i*1.25,1.1);       // each has its beat three tenths into a slot of its own
    }
    function jump(){
      var at=clock()+.45;plan=[];phase='count';
      if(on){hushAll(.25);said=[];}
      countdown(at);if(on&&file[1])drop(at,at,LATER*2*step);
    }
    // Go: the light takes the screen, the crest lands, the workout starts
    function soon(){                                                                // painted ahead of time, out of sight, so the go has nothing left to do but show it
      if(!window.Crest||box.querySelector('.n-soon'))return;
      var d=document.createElement('div');d.className='n-soon';d.appendChild(Crest.svg('solid'));box.appendChild(d);
    }
    function crest(){
      soon();var d=box.querySelector('.n-soon');
      [].slice.call(box.children).forEach(function(e){if(e!==d)e.remove();});if(d)d.className='n-crest';
    }
    function pound(){                                                                  // twice a bar, on the beat
      o.el.style.setProperty('--beat',step+'s');o.el.classList.add('pound');
      scene.beat=function(){return (clock()-go)/step;};
      for(var q=step;q<2.6;q+=step)plan.push([go+q,function(){scene.kick=.85;}]);
    }
    function out(){
      phase='go';o.el.classList.remove('counting');crest();scene.lit=1;scene.dim=0;scene.want=5.5;if(!calm){n.flash=.85;o.el.classList.add('boom');if(on&&file[1])pound();}
      Start.enter();tail=on&&file[1]?file[1].duration-t.drop-(LATER*2+COUNT)*step:0;
      plan.push([go+2.7,function(){end();}]);
    }
    function speak(){
      var lost=!mute&&!file[0]&&!file[1],len=t.talk.s,head=Math.max(lost?3.5:1.7,LEAD-(performance.now()-opened)/1000),stop=head+len;
      phase='talk';ctx=K.audio();on=K.live()&&!!(file[0]||file[1]);
      if(on)note('');else note(mute?'Sound is turned off in Settings':lost?"The sound didn't load. Check the Wi-Fi":'This device is keeping the sound off',true);
      t0=on?ctx.currentTime+.06:performance.now();
      far.style.transitionDuration=(stop+4)+'s';o.el.classList.add('moving');
      if(!t.rest&&!hurry){
        var cut=head+t.talk.c,hit=stop+.55,ten=hit+LATER*2*step;
        scene.beat=function(){return (clock()-cut)/step;};
        lines(head);dark(cut,hit);countdown(ten);
        if(on&&file[1]){bed(head,cut);drop(hit,ten,0);if(file[3])sound(file[3],t0,.6);}
        if(on&&file[0])sound(file[0],t0+head,FULL);
      }else if(t.rest){
        if(on&&file[1]){scene.beat=function(){return (clock()-stop-1.2)*t.bpm/60;};song(t0,t.drop-stop-1.2,.0001);wall.frequency.value=9000;glide(vol.gain,[[t0,.0001],[t0+1.6,.8],[t0+Math.max(1.7,head-.5),.8],[t0+Math.max(2,head+.1),.5],[t0+stop,.5],[t0+stop+1.6,.95]]);}
        if(on&&file[0])sound(file[0],t0+head,.8);
        lines(head);
        plan.push([stop+1.2,function(){phase='go';o.el.classList.add('calm-crest');crest();scene.lit=1;}]);
        plan.push([stop+7,function(){if(on&&vol){var c=ctx.currentTime,q=vol.gain.value;vol.gain.cancelScheduledValues(c);glide(vol.gain,[[c,Math.max(.0001,q)],[c+3.5,.0001]]);}end();}]);
      }else{
        countdown(.7);if(on&&file[1])drop(.7,.7,LATER*2*step);
      }
    }
    // Every sound comes in on its own, so a slow or missing one never silences the rest
    function take(i,name,p){
      used.push(name);
      return K.clip(name).then(function(b){
        if(!b||file[i]||phase!=='load')return !!(b||file[i]);               // too late, or another one got here first
        file[i]=b;
        if(p&&i){['music','bpm','drop','build','stop'].forEach(function(k){t[k]=p[k];});step=120/t.bpm;}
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
      if(!t.rest){take(2,'tunnel/count10').then(done,done);take(3,'impact').then(done,done);}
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
  if(window.TV&&TV.on&&Show.setting('voice')!==0)setTimeout(function(){var t=pick();['tunnel/'+t.id,t.music,'tunnel/count10'].forEach(function(f){fetch('sound/'+f+'.mp3').catch(function(){});});},4000);
}).catch(function(){});
window.Tunnel={run:run,label:label,pick:function(){return data&&pick();}};
// Sent here by the phone
var sent=/^#tunnel-(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.exec(location.hash);
if(sent){history.replaceState(null,'',location.pathname);window.addEventListener('load',function(){if(state.day!==sent[1]){state.day=sent[1];renderAll();}setTimeout(run,700);});}
})();
