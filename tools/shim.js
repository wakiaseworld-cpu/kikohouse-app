(function(){
  var API='__API_URL__',tok=null,boot=null;
  try{tok=localStorage.getItem('kh-token');boot=JSON.parse(localStorage.getItem('kh-boot')||'null');}catch(_){}
  if(!tok||!boot||!boot.plan){location.replace('./');return;}
  window.__MODE=boot.mode;window.__PLAN=boot.plan;window.__URL=boot.url;window.__NAMES=boot.names;
  function out(){try{localStorage.removeItem('kh-token');}catch(_){}location.replace('./');}
  // 開いたあとに、ログインした人に合った中身（kh-boot）を読み直して上書きする（前に届いた古い中身を残さない）
  setTimeout(function(){once('__boot',[]).then(function(j){if(j&&j.ok&&j.v){try{localStorage.setItem('kh-boot',JSON.stringify(j.v));}catch(_){}}}).catch(function(){});},4000);
  function once(fn,args){var body=JSON.stringify({token:tok,fn:fn,args:args});return fetch(API,{method:'POST',body:body,keepalive:body.length<60000}).then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json();});}
  // 読み込みだけは、一時的な失敗（アプリを裏にした・GASが混んでいた等）なら少し待ってやり直す
  var READ=/(^|_)get[A-Z]|^__boot$|Status$/;
  function wait(ms){return new Promise(function(res){setTimeout(function(){if(!document.hidden)return res();document.addEventListener('visibilitychange',function v(){if(!document.hidden){document.removeEventListener('visibilitychange',v);res();}});},ms);});}
  function send(fn,args){var n=READ.test(fn)?3:0;var go=function(){return once(fn,args).catch(function(e){if(n-->0)return wait(n===2?800:2500).then(go);throw e;});};return go();}
  // 保存中は、画面の下に小さく「保存中…」を出すだけ（幕はかけない。見る・スクロール・入力・ボタンはそのまま使える）
  var SAVE=function(fn){return !READ.test(fn)&&!/^(kikoAi|__push)/.test(fn);};
  var veilN=0,veilEl=null,failOn=false;
  function mark(){
    if(!veilEl&&document.body){veilEl=document.createElement('div');veilEl.className='khveil';veilEl.hidden=true;veilEl.setAttribute('role','status');veilEl.setAttribute('aria-live','polite');
      veilEl.innerHTML='<div class="khveilbox"><span class="khdots" aria-hidden="true"><i></i><i></i><i></i></span><span class="khveiltx">保存中…</span></div>';
      veilEl.addEventListener('click',function(){if(failOn&&window.__khRetry){failOn=false;mark();window.__khRetry();}});document.body.appendChild(veilEl);}
    if(!veilEl)return;veilEl.classList.toggle('khfail',failOn&&!veilN);veilEl.querySelector('.khveiltx').textContent=(failOn&&!veilN)?'保存できませんでした・押すと再送':'保存中…';
    veilEl.hidden=!veilN&&!failOn;}
  function veil(d){veilN=Math.max(0,veilN+d);if(d<0)guard();mark();}
  window.__khVeil=veil;
  window.__khFail=function(on){failOn=!!on;mark();};
  try{var st=document.createElement('style');st.textContent='.khveil{position:fixed;left:50%;bottom:calc(72px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:10001;pointer-events:none}.khveil[hidden]{display:none}.khveil.khfail{pointer-events:auto;cursor:pointer}.khveilbox{display:flex;align-items:center;gap:10px;background:#3f6e51;color:#f6ead2;font-family:"DotGothic16",monospace;font-size:.95rem;padding:8px 16px;white-space:nowrap;box-shadow:0 0 0 2px #3f6e51,0 0 0 4px #f6ead2,0 0 0 6px #3f6e51,0 6px 16px rgba(0,0,0,.22)}.khfail .khveilbox{background:#a23b2e;box-shadow:0 0 0 2px #a23b2e,0 0 0 4px #f6ead2,0 0 0 6px #a23b2e,0 6px 16px rgba(0,0,0,.22)}.khfail .khdots{display:none}.khdots{display:flex;gap:4px}.khdots i{width:6px;height:6px;background:#f6ead2;animation:khdot .9s steps(1) infinite}.khdots i:nth-child(2){animation-delay:.3s}.khdots i:nth-child(3){animation-delay:.6s}@keyframes khdot{0%{opacity:1}50%{opacity:.2}}@media (prefers-reduced-motion:reduce){.khdots i{animation:none}}';document.head.appendChild(st);}catch(_){}
  // 保存のあとに画面が作り直されても、見ていたスクロール位置に戻す（自分でスクロールした分・ページを移ったときはそのまま）
  var userAt=0,lastY=0,guardTo=0,guardHash='';
  ['touchstart','touchmove','wheel','keydown','pointerdown'].forEach(function(t){window.addEventListener(t,function(){userAt=Date.now();},{passive:true,capture:true});});
  function guard(){guardTo=Date.now()+2500;guardHash=location.hash;}
  var flow=false,scAt=0;
  function back(){if(Math.abs(window.scrollY-lastY)>2)window.scrollTo(0,lastY);}
  window.addEventListener('scroll',function(){var y=window.scrollY,now=Date.now();
    if(now-userAt<900)flow=true;else if(now-scAt>250)flow=false;scAt=now;
    if((veilN||now<guardTo)&&!flow&&location.hash===guardHash&&Math.abs(y-lastY)>2){back();setTimeout(back,60);setTimeout(back,300);return;}
    lastY=y;if(!veilN&&now>=guardTo)guardHash=location.hash;},{passive:true});
  var _v=veil;veil=function(d){if(d>0&&!veilN){lastY=window.scrollY;guardHash=location.hash;}_v(d);};window.__khVeil=veil;
  // 同じ保存を続けて押したときは、1回分だけ送る（ボタンを押せるようにしたぶんの二重登録よけ）
  var inflight={};
  function post(fn,args){if(!SAVE(fn))return send(fn,args);var v=!/^kiko_/.test(fn),key='';try{key=fn+'|'+JSON.stringify(args);}catch(_){}
    if(key&&key.length<200000&&inflight[key])return inflight[key];
    if(v)veil(1);var done=false,end=function(){if(!done){done=true;if(v)veil(-1);}};
    var t=setTimeout(end,20000);
    var p=send(fn,args).then(function(r){clearTimeout(t);end();delete inflight[key];return r;},function(e){clearTimeout(t);end();delete inflight[key];throw e;});
    if(key&&key.length<200000)inflight[key]=p;return p;}
  function runner(){
    var ok=function(){},ng=function(){},p;
    p=new Proxy({},{get:function(_,k){
      if(k==='withSuccessHandler')return function(f){ok=f;return p;};
      if(k==='withFailureHandler')return function(f){ng=f;return p;};
      if(k==='withUserObject')return function(){return p;};
      return function(){var a=Array.prototype.slice.call(arguments);
        post(k,a).then(function(j){if(j.error==='auth')return out();if(j.error)ng(new Error(j.error));else ok(j.v);},
          function(){ng(new Error('通信できませんでした。電波のよい所でもう一度お試しください。'));});};
    }});
    return p;
  }
  window.__khApi=function(fn,args){return post(fn,args||[]).then(function(j){if(j.error==='auth'){out();throw new Error('auth');}if(j.error)throw new Error(j.error);return j.v;});};
  function setHash(h){try{history.replaceState(history.state,'',h?'#'+h:location.pathname);}catch(_){}}
  window.google={script:{
    get run(){return runner();},
    url:{getLocation:function(cb){cb({hash:location.hash.slice(1),parameter:{},parameters:{}});}},
    history:{replace:function(s,o,h){setHash(h);},push:function(s,o,h){setHash(h);},setChangeHandler:function(){}}
  }};
})();
