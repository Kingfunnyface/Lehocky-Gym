/* Keeps a copy of the gym on the device. Pages, scripts and styles always come from the internet when it
   answers within 3 seconds, so updates arrive at once. Sounds, art and the font come from the copy, which is
   checked for a newer version in the background. */
var NAME='gym-5',CORE=['garage.html','garage-mobility.js','index.html','hyrox.html','history.html','family.html','connect.html','gym.css','tv.js','who.js','journal.js','weather.js','crest.js','gym.js','show.js','moved.js','family.js','log.js','ghost.js','start.js','tunnel.js','sync.js','history.js','tunnel.json','archivo.woff2','icon.png'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(NAME).then(function(c){return Promise.all(CORE.map(function(u){return c.add(new Request(u,{cache:'reload'})).catch(function(){});}));}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==NAME;}).map(function(n){return caches.delete(n);}));}).then(function(){return self.clients.claim();}));});
function keep(req,res){if(res.ok&&res.status===200&&res.type==='basic'){var copy=res.clone();caches.open(NAME).then(function(c){c.put(req,copy);});}return res;}
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||/\.mp4$/.test(u.pathname))return;
  var find=function(){return caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||(/\/$/.test(u.pathname)?caches.match('index.html'):undefined);});};
  if(/\/(sound|art)\/|\.(woff2|png)$/.test(u.pathname)){
    var newer=fetch(new Request(e.request.url,{cache:'no-cache'})).then(function(x){return keep(e.request,x);});
    e.waitUntil(newer.catch(function(){}));
    e.respondWith(find().then(function(r){return r||newer;}));return;
  }
  e.respondWith(new Promise(function(ok,no){
    var done=false,t=setTimeout(function(){find().then(function(r){if(r&&!done){done=true;ok(r);}});},3000);
    fetch(e.request.mode==='navigate'?e.request:new Request(e.request,{cache:'no-cache'})).then(function(r){keep(e.request,r);clearTimeout(t);if(!done){done=true;ok(r);}},function(err){clearTimeout(t);find().then(function(r){if(!done){done=true;if(r)ok(r);else no(err);}});});
  }));
});
