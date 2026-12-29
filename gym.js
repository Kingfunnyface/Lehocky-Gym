/* ══ LEHOCKY GYM: crest, tide timer, opening and finish. Shared by all three plans ══
   Loaded after each page's own script and only uses what that script already exposes. */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var CREST='<g class="c-ring"><ellipse cx="630" cy="619" rx="542" ry="552" pathLength="1"/></g><g class="c-name"><path d="M284 330C267 314 253 301 253 300C253 300 255 297 258 293L264 288L290 312L316 337L329 323L343 309L348 314L353 319L334 339C323 350 315 359 315 359C315 359 301 346 284 330Z"/><path d="M382 286C380 284 371 270 362 255C352 240 343 225 342 223C340 220 339 218 339 218C344 214 389 186 389 186C390 186 391 189 393 192L397 198L386 205C380 209 372 214 368 216C364 219 361 221 361 221C361 222 370 236 372 239C372 239 378 235 386 230C394 225 400 221 400 221C401 221 402 224 404 227L408 233L404 235C402 237 396 241 390 244L379 251L384 260C387 264 390 269 391 269C391 269 399 264 409 258C419 252 427 247 427 247C427 247 429 250 431 253L435 259L415 272C404 279 393 286 390 287C385 291 385 291 382 286Z"/><path d="M477 234C472 219 454 157 454 156C454 155 468 150 469 152C469 152 472 160 475 169C477 178 480 185 480 185C481 184 489 182 498 179C511 176 515 174 515 173C515 172 508 149 505 140C505 139 518 135 520 135C521 135 523 142 526 150C528 158 533 176 538 190C542 205 545 217 544 217C543 218 530 222 530 221C529 221 527 213 525 205C522 196 520 189 520 188C519 188 485 199 484 199C484 199 486 206 488 214C494 234 495 232 487 235C478 238 478 238 477 234Z"/><path d="M626 209C605 205 589 185 590 162C593 113 664 105 678 152C688 185 661 215 626 209ZM644 194C661 189 668 168 660 152C649 129 616 131 608 155C601 179 621 201 644 194Z"/><path d="M759 230C730 219 719 188 736 162C754 135 799 138 814 168C818 177 818 177 807 179L802 179L799 174C785 147 745 158 745 189C745 209 767 224 785 215L790 212L795 219L800 225L793 228C784 233 769 233 759 230Z"/><path d="M883 296L876 291L876 269C877 258 877 248 876 248C875 248 862 251 861 252C861 253 857 257 854 262L848 271L841 267C838 264 835 262 835 262C835 261 839 255 844 248C849 241 859 226 867 215C885 189 883 191 890 196L897 201L895 204C886 216 875 233 876 233C877 233 888 230 900 227L924 220L930 225C934 227 937 230 938 231C939 231 934 233 917 237C905 241 895 243 894 244C892 244 892 246 892 273C892 289 892 302 891 302C891 302 887 299 883 296Z"/><path d="M938 350C935 347 933 345 933 344C933 344 939 339 946 333C952 327 958 322 958 321C959 319 963 307 967 293C971 278 975 267 975 266C976 266 988 278 987 279C987 280 984 289 980 299C977 310 974 318 974 319C975 319 984 317 994 316C1005 314 1014 312 1015 312C1016 312 1025 322 1026 324C1026 325 1017 327 998 330C966 335 970 334 955 346C949 352 944 356 943 356C943 356 940 354 938 350Z"/></g><path class="c-shield" pathLength="1" d="M630 275C576 318 492 344 409 349V505C409 640 500 728 630 800C760 728 851 640 851 505V349C768 344 684 318 630 275Z"/><clipPath id="ID-h"><rect x="0" y="0" width="1254" height="812"/></clipPath><g clip-path="url(#ID-h)"><g class="c-moon"><mask id="ID-m" maskUnits="userSpaceOnUse" x="440" y="320" width="420" height="420"><circle cx="645" cy="527" r="158" fill="#fff"/><circle class="c-bite" cx="692" cy="508" r="131" fill="#000"/></mask><clipPath id="ID-c"><circle cx="645" cy="527" r="161"/></clipPath><circle class="c-disc" cx="645" cy="527" r="158" mask="url(#ID-m)"/><circle class="c-rim" cx="645" cy="527" r="158" mask="url(#ID-m)"/><g clip-path="url(#ID-c)"><circle class="c-bite c-rim" cx="692" cy="508" r="131"/></g></g></g><g class="c-water"><path d="M750 878C700 874 645 864 572 845C564 843 542 837 523 832C422 806 375 798 319 799C273 800 244 806 197 825L192 827L189 820L185 813L195 809C251 784 311 777 382 786C426 792 463 800 552 824C747 878 807 881 943 845C959 841 959 841 942 848C908 861 867 872 829 877C817 878 762 879 750 878Z"/><path d="M834 840C824 839 800 836 782 832C732 823 703 821 669 826C644 829 645 829 654 826C695 813 727 812 790 822C862 834 890 833 954 815C997 804 1026 801 1055 808C1063 809 1078 814 1073 813C1048 810 1027 809 1010 811C994 814 987 815 948 826C910 838 895 840 862 840C849 841 836 841 834 840Z"/><path d="M509 876C495 875 480 872 450 867C394 856 369 855 325 860C312 862 313 861 330 857C355 850 361 850 391 850C421 850 430 851 468 859C514 870 539 874 568 876C570 876 568 877 564 877C553 878 521 878 509 876Z"/></g><g class="c-gym"><path d="M456 1025C419 1016 401 980 417 947C432 915 480 907 507 931C516 939 516 939 508 945L500 950L496 945C482 931 457 930 442 944C430 954 427 973 433 987C446 1014 488 1016 500 990C502 987 503 984 502 984C502 983 494 983 485 983L469 983L469 975L470 968L496 968L522 968L521 977C521 1010 490 1032 456 1025Z"/><path d="M618 1002L618 982L598 951C586 934 577 920 577 919C577 919 582 919 588 919L598 919L613 942L628 964L643 942L658 919L668 919C674 919 679 919 679 919C679 920 670 934 658 951L637 981L637 1002L637 1023L628 1023L618 1023L618 1002Z"/><path d="M741 1023C741 1022 741 999 741 970L742 920L750 919L758 919L777 944C788 958 797 969 797 968C797 968 804 959 813 948C821 938 829 927 832 924L836 919L844 919L852 919L852 971L852 1023L843 1023L834 1023L834 988C834 969 834 953 833 953C833 952 824 962 815 974C805 986 797 995 796 996C796 996 788 986 778 974C769 962 760 952 760 953C759 953 759 969 759 988L759 1023L752 1023C749 1023 745 1023 744 1023C743 1024 742 1023 741 1023Z"/></g><g class="c-est"><path d="M415 1078L415 1075L444 1075L473 1074L473 1077L473 1080L444 1080L415 1080L415 1078Z"/><path d="M509 1082L509 1067L519 1067C528 1067 529 1067 529 1069C529 1071 528 1071 522 1071L514 1071L514 1075C514 1077 514 1079 515 1079C516 1079 519 1079 521 1079C525 1080 526 1080 526 1082C526 1084 526 1084 520 1084L514 1084L514 1088L514 1092L522 1092C528 1092 529 1092 529 1094C529 1096 528 1096 519 1096L509 1096L509 1082Z"/><path d="M548 1096C544 1094 542 1092 543 1090C545 1089 546 1089 548 1091C550 1093 557 1092 558 1090C560 1087 558 1085 551 1083C544 1080 542 1077 544 1072C546 1066 555 1065 560 1069C565 1072 562 1076 558 1072C555 1070 550 1071 549 1073C548 1076 549 1078 555 1079C565 1083 567 1092 558 1096C555 1097 552 1097 548 1096Z"/><path d="M584 1084L584 1071L580 1071C576 1071 575 1071 575 1069C575 1067 576 1067 586 1067C597 1067 598 1067 598 1069C598 1071 597 1071 594 1071L589 1071L589 1084L589 1096L586 1096L584 1096L584 1084Z"/><path d="M641 1094C641 1093 644 1089 648 1085C655 1078 656 1076 654 1073C653 1070 647 1070 646 1073C645 1075 641 1075 641 1073C641 1069 648 1065 654 1067C662 1070 662 1078 653 1086L648 1092L654 1092C659 1092 660 1092 660 1094C660 1096 659 1096 650 1096C641 1096 640 1096 641 1094Z"/><path d="M680 1096C674 1093 671 1080 675 1072C682 1061 697 1067 697 1080C697 1093 689 1100 680 1096ZM691 1089C694 1083 692 1072 687 1071C681 1070 678 1075 678 1083C679 1092 687 1096 691 1089Z"/><path d="M710 1094C710 1093 713 1089 717 1086C724 1078 726 1075 723 1072C721 1070 717 1071 715 1073C714 1074 713 1075 712 1074C707 1073 713 1067 720 1067C731 1067 732 1080 721 1089C717 1092 717 1092 724 1092C728 1092 729 1092 729 1094C729 1096 728 1096 720 1096C711 1096 710 1096 710 1094Z"/><path d="M743 1094C743 1093 746 1089 750 1085C757 1078 758 1075 756 1072C754 1070 750 1071 748 1073C747 1075 743 1075 743 1073C743 1069 750 1065 755 1067C765 1070 764 1079 755 1087C750 1091 750 1092 756 1092C761 1092 762 1092 762 1094C762 1096 761 1096 752 1096C744 1096 743 1096 743 1094Z"/><path d="M794 1077C794 1074 794 1074 797 1074C799 1075 812 1075 826 1075L852 1075L852 1078L852 1080L823 1080L794 1080L794 1077Z"/><circle cx="609" cy="1094" r="3.5"/></g>';
var crestCount=0;
function crestSVG(cls){
  var id='crest'+(++crestCount),el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox','70 50 1120 1140');el.setAttribute('class','crest '+(cls||''));el.setAttribute('aria-hidden','true');
  el.innerHTML=CREST.replace(/ID-/g,id+'-');
  el.querySelectorAll('.c-name path,.c-gym path').forEach(function(p,i){p.style.setProperty('--i',i);});
  return el;
}
function wax(svg,pct){svg.style.setProperty('--wax',Math.pow(pct/100,1.3).toFixed(3));svg.classList.toggle('full',pct>=100);}
var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;

// ── Crest in the header: the moon fills as today's work gets done ──
var btn=$('crestBtn'),small=crestSVG();
btn.appendChild(small);
function todayPct(){var p=document.querySelector('#workoutPanel .prog-pct');return p?parseInt(p.textContent,10)||0:0;}
function syncMoon(){
  var p=todayPct();wax(small,p);
  btn.setAttribute('aria-label','Lehocky Gym. '+(document.querySelector('#workoutPanel .prog-pct')?'Today is '+p+'% done. ':'')+'Play the logo animation');
}
new MutationObserver(syncMoon).observe($('workoutPanel'),{childList:true,subtree:true});
syncMoon();

// ── Opening ──
function playOpening(){
  if(document.querySelector('.stage'))return;
  var st=document.createElement('div'),box=document.createElement('div'),tag=document.createElement('div'),timer,gone=false;
  st.className='stage play';box.className='stage-crest';tag.className='stage-tag';
  tag.innerHTML='<span>Built.</span> <span>Through.</span> <span>Joy.</span>';
  box.appendChild(crestSVG());st.appendChild(box);st.appendChild(tag);document.body.appendChild(st);
  function leave(){
    if(gone)return;gone=true;clearTimeout(timer);document.removeEventListener('keydown',key,true);
    var a=box.getBoundingClientRect(),b=btn.getBoundingClientRect();
    st.classList.remove('play');st.classList.add('leaving');btn.style.visibility='hidden';
    box.style.transform='translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale('+b.width/a.width+')';
    setTimeout(function(){btn.style.visibility='';st.remove();},calm?0:700);
  }
  function key(e){e.preventDefault();e.stopPropagation();leave();}
  st.addEventListener('click',leave);document.addEventListener('keydown',key,true);
  timer=setTimeout(leave,calm?1200:5200);
}
btn.addEventListener('click',playOpening);
// Once a day on each device, across all three plans
try{
  var day=new Date().toDateString();
  if(localStorage.getItem('lehocky_opening')!==day){localStorage.setItem('lehocky_opening',day);playOpening();}
}catch(e){}

// ── Finish: the moon fills to exactly what got done ──
var lastQuote=-1,finishRAF=0;
window.triggerEndWorkout=function(){
  if(document.querySelector('.stage'))return;
  var pct=todayPct(),rows=document.querySelector('#workoutPanel .prog-lbl'),q;
  do{q=Math.floor(Math.random()*CELEB_QUOTES.length);}while(q===lastQuote);
  lastQuote=q;
  var st=document.createElement('div');
  st.className='stage finish';st.setAttribute('role','dialog');st.setAttribute('aria-modal','true');st.setAttribute('aria-label','Workout finished');
  st.innerHTML='<canvas></canvas><div class="stage-crest"></div><h2>Lehocky strong</h2><p></p>'+
    (rows&&/\d/.test(rows.textContent)?'<p class="tally"></p>':'')+'<button type="button">Close</button>';
  st.querySelector('p').textContent=CELEB_QUOTES[q];
  if(st.querySelector('.tally'))st.querySelector('.tally').textContent=rows.textContent;
  var c=crestSVG();st.querySelector('.stage-crest').appendChild(c);document.body.appendChild(st);
  setTimeout(function(){wax(c,pct);},250);
  if(!calm)spray(st.querySelector('canvas'));
  var back=document.activeElement;
  function close(){cancelAnimationFrame(finishRAF);document.removeEventListener('keydown',key,true);st.remove();if(back&&back.focus)back.focus();}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}else if(e.key==='Tab')e.preventDefault();}
  st.addEventListener('click',close);document.addEventListener('keydown',key,true);
  st.querySelector('button').focus({preventScroll:true});
};
// Moonlit spray thrown up from the waterline
function spray(cv){
  var W=cv.width=innerWidth,H=cv.height=innerHeight,x=cv.getContext('2d'),t0=performance.now(),last=t0,ps=[],cols=['#f5f0e1','#8fd3b0','#57a381','#8fd3dc','#ffb54a'],fired=false;
  function add(n,pow){for(var i=0;i<n;i++){var a=-Math.PI/2+(Math.random()-.5)*1.9,v=pow*(.35+Math.random()*.65)*H;
    ps.push({x:W/2+(Math.random()-.5)*W*.18,y:H*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:(1.5+Math.random()*4)*H/1080,l:1.4+Math.random()*1.6,a:0,c:cols[Math.floor(Math.random()*cols.length)]});}}
  (function step(now){
    var dt=Math.min(.05,(now-last)/1000);last=now;
    if(!fired&&now-t0>1100){fired=true;add(220,1.15);}
    x.clearRect(0,0,W,H);
    ps=ps.filter(function(p){return p.a<p.l;});
    ps.forEach(function(p){p.a+=dt;p.vy+=H*.95*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=Math.max(0,1-p.a/p.l);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();});
    if(!fired||ps.length)finishRAF=requestAnimationFrame(step);
  })(t0);
}

// ── Tide: the water level is the time gone ──
var panel=$('timerPanel'),big=$('timerBig'),mini=$('miniTimer'),level=-1,wake=null;
function readTide(){
  var l=0,total=0;
  if(big.textContent==='DONE')l=1;
  else if(timerFormat==='tabata'){total=timerTabataWork?timerTabataWorkSecs:timerTabataRestSecs;l=(total-timerSecs)/total;}
  else if(timerFormat==='rft')l=timerRftRounds/timerRftTarget;
  else if(timerFormat==='fortime')l=timerSecs/1200;
  else if(timerTotalSecs)l=(timerTotalSecs-timerSecs)/timerTotalSecs;
  // at rest the water sits calm at mid-height; it draws back when the clock starts, then rises
  l=!timerRunning&&l===0?.4:.1+.9*Math.min(1,Math.max(0,l));
  if(l!==level){level=l;panel.style.setProperty('--level',l.toFixed(4));}
  var work=timerRunning&&timerFormat==='tabata'&&timerTabataWork;
  panel.classList.toggle('go',!!timerRunning);panel.classList.toggle('work',work);
  big.classList.toggle('last',!!timerRunning&&timerDir==='down'&&timerSecs<=10);
  mini.classList.toggle('on',!!timerRunning&&!panelInView);mini.classList.toggle('work',work);
  $('miniTime').textContent=big.textContent;
  keepAwake(!!timerRunning);
}
// Phone: a small timer stays on screen while the big one is scrolled away
var panelInView=true;
if(window.IntersectionObserver)new IntersectionObserver(function(e){panelInView=e[0].isIntersecting;readTide();},{threshold:0}).observe(big);
$('miniTime').addEventListener('click',function(){panel.scrollIntoView({behavior:calm?'auto':'smooth'});});
$('miniStop').addEventListener('click',function(){if(timerFormat==='fortime')timerStop();else timerPause();readTide();});
// Keep the screen on while the clock runs, where the browser allows it
function keepAwake(want){
  if(!navigator.wakeLock||document.visibilityState!=='visible')return;
  if(want&&!wake){wake='asking';navigator.wakeLock.request('screen').then(function(w){wake=w;w.addEventListener('release',function(){wake=null;});},function(){wake='refused';});}
  else if(!want&&wake){if(wake.release)wake.release();wake=null;}
}
// ── Timer size: small while you lift, full size when the clock is the workout ──
var page=document.querySelector('.page'),sizeBtn=$('sizeBtn'),choice=null,choiceDay='';
function wantsSmall(){
  var day=state.week+'-'+state.day;
  if(choice!==null&&choiceDay===day)return choice;
  if(page.classList.contains('page--hyrox'))return false;
  var rows=document.querySelectorAll('#workoutPanel .ex-row[data-key]');
  if(!rows.length)return true;                                                  // rest day
  if(document.querySelector('#workoutPanel .ex-list.cardio'))return false;      // zone 2 and intervals
  if(page.classList.contains('page--garage'))return true;
  // Lifting: small through the lifts, then full size for the finisher
  if(timerRunning&&!before)return false;
  return !!document.querySelector('#workoutPanel .ex-row[data-key]:not(.done)');
}
function sizeTimer(){
  var small=wantsSmall();
  if(page.classList.contains('timer-sm')===small&&sizeBtn.textContent)return;
  page.classList.toggle('timer-sm',small);
  sizeBtn.textContent=small?'Bigger timer':'Smaller timer';
  if(page.classList.contains('page--hyrox'))setTimeout(function(){window.dispatchEvent(new Event('resize'));},calm?0:450);
}
sizeBtn.addEventListener('click',function(){choice=!wantsSmall();choiceDay=state.week+'-'+state.day;sizeTimer();});
new MutationObserver(sizeTimer).observe($('workoutPanel'),{childList:true});
setInterval(function(){readTide();sizeTimer();},200);readTide();

sizeTimer();

// ── Rest buttons: straight into a rest countdown, then the day's own timer comes back ──
var before=null;
function restoreTimer(){
  if(!before)return;
  var b=before;before=null;$('cfgFormat').value=b.fmt;$('cfgMins').value=b.mins;updateTimerConfig();
}
var baseReset=window.timerReset;
window.timerReset=function(){if(before&&!restarting){restoreTimer();return;}baseReset.apply(this,arguments);};
var restarting=false,baseConfig=window.updateTimerConfig;
// Choosing another format, or another day, wins over the timer saved before a rest
window.updateTimerConfig=function(){if(!restarting)before=null;baseConfig.apply(this,arguments);};
function startRest(secs){
  restarting=true;
  var b=before||{fmt:$('cfgFormat').value,mins:$('cfgMins').value};
  $('cfgFormat').value='countdown';updateTimerConfig();
  restarting=false;before=b;
  timerSecs=timerTotalSecs=secs;timerRunning=true;
  big.textContent=fmtTime(secs);big.classList.add('running');
  $('timerFormatBadge').textContent='Rest';$('timerSub').textContent='Next set when this hits zero';
  $('btnStart').style.display='none';$('btnPause').style.display='flex';
  beep(440,120);
  var gen=timerGen;
  timerInterval=setInterval(function(){
    timerTick();
    if(!timerRunning){$('timerSub').textContent='Rest over. Next set.';setTimeout(function(){if(before&&gen===timerGen&&!timerRunning)restoreTimer();},5000);}
  },1000);
  readTide();
}
document.querySelectorAll('[data-rest]').forEach(function(b){b.addEventListener('click',function(){startRest(+b.dataset.rest);});});

// ── One quote at a time ──
(function(){
  var el=$('quoteLine'),qs=Array.prototype.map.call(document.querySelectorAll('#marqueeTrack .marquee-item'),function(x){return x.textContent;});
  qs=qs.slice(0,qs.length/2);
  if(!qs.length)return;
  var i=Math.floor(Math.random()*qs.length);el.textContent=qs[i];
  setInterval(function(){el.style.opacity=0;setTimeout(function(){i=(i+1)%qs.length;el.textContent=qs[i];el.style.opacity=1;},600);},45000);
})();
})();
