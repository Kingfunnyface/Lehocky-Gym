/* ══ LEHOCKY GYM: weather for Wylie, TX ══
   Tries three free services in turn, keeps showing the last good reading while it
   retries, and says how old that reading is once it is no longer fresh. */
(function(){
"use strict";
var KEY='lehocky_weather',MIN=60000,LAT='33.0151',LON='-96.5389';
var t=document.getElementById('tempVal'),h=document.getElementById('humVal'),last=null,fails=0,timer=0,busy=false;

function getJSON(url){
  var c=new AbortController(),k=setTimeout(function(){c.abort();},8000);
  return fetch(url,{signal:c.signal,cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).finally(function(){clearTimeout(k);});
}
var SOURCES=[
  function(){return getJSON('https://api.open-meteo.com/v1/forecast?latitude='+LAT+'&longitude='+LON+'&current=temperature_2m,relative_humidity_2m&temperature_unit=fahrenheit').then(function(d){
    return [d.current.temperature_2m,d.current.relative_humidity_2m];});},
  function(){return getJSON('https://api.weather.gov/points/'+LAT+','+LON).then(function(d){return getJSON(d.properties.forecastHourly);}).then(function(d){
    var now=Date.now(),p=d.properties.periods.filter(function(x){return new Date(x.endTime)>now;})[0];
    return [p.temperatureUnit==='C'?p.temperature*9/5+32:p.temperature,p.relativeHumidity&&p.relativeHumidity.value];});},
  function(){return getJSON('https://wttr.in/Wylie+TX?format=j1').then(function(d){
    var c=(d.data||d).current_condition[0];return [c.temp_F,c.humidity];});}
];
// Never show a reading that can't be real
function check(v){
  var f=v[0]===null||v[0]===''?NaN:Number(v[0]),r=v[1]===null||v[1]===undefined||v[1]===''?NaN:Number(v[1]);
  if(!(f>-40&&f<135))throw new Error('bad reading');
  return {f:Math.round(f),h:r>=0&&r<=100?Math.round(r):null,at:Date.now()};
}
function show(){
  var age=last?Date.now()-last.at:Infinity;
  if(age>6*60*MIN||age<-5*MIN){t.textContent='--°F';h.textContent=fails?'Weather offline':'Wylie, TX';return;}
  t.textContent=last.f+'°F';
  h.textContent=age>45*MIN?'at '+new Date(last.at).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):last.h===null?'Wylie, TX':last.h+'% humidity';
}
function update(){
  if(busy)return;busy=true;clearTimeout(timer);
  SOURCES.reduce(function(p,src){return p.catch(function(){return src().then(check);});},Promise.reject()).then(function(r){
    last=r;fails=0;
    try{localStorage.setItem(KEY,JSON.stringify(r));}catch(e){}
  },function(){fails++;}).then(function(){
    busy=false;show();
    // fresh every 10 minutes; after a miss, try again in 30 s, 1 min, 2 min, then every 5
    timer=setTimeout(update,fails?Math.min(5*MIN,MIN/2*Math.pow(2,fails-1)):10*MIN);
  });
}
function stale(){return fails||!last||Date.now()-last.at>10*MIN;}
try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s.f==='number'&&typeof s.at==='number')last=s;}catch(e){}
show();setInterval(show,MIN);
// Switching plans reuses a fresh reading instead of asking again
if(stale())update();else timer=setTimeout(update,Math.max(0,last.at+10*MIN-Date.now()));
window.addEventListener('online',update);
document.addEventListener('visibilitychange',function(){if(!document.hidden&&stale())update();});
})();
