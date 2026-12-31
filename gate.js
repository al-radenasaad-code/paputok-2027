(()=>{
 if(!['http:','https:'].includes(location.protocol)){
   document.body.textContent='Open Paputok 2027 on GitHub Pages to play online.';
   return
 }
 const offline=document.createElement('div');
 offline.style.cssText='position:fixed;inset:0;z-index:99;background:#080c19ef;color:white;text-align:center;padding:40vh 15px';
 offline.textContent='You?re offline. Reconnect to continue playing.';
 document.body.append(offline);
 function connection(){
   offline.hidden=navigator.onLine;
   document.querySelector('#world').inert=!navigator.onLine;
   if(!navigator.onLine&&window.pauseShow)window.pauseShow()
 }
 window.addEventListener('offline',connection);
 window.addEventListener('online',connection);
 connection();
 for(const type of ['keydown','pointerdown','mousedown','mouseup','click'])window.addEventListener(type,e=>{
   if(!navigator.onLine){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 const btn=document.querySelector('#start'),clock=document.querySelector('#clock'),sign=document.querySelector('#prank');
 const logo=document.querySelector('#logo'),art=logo.querySelector('img');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const midnight=Date.parse('2027-01-01T00:00:00+08:00');
 const format=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true,timeZone:'Asia/Manila'});
 let ready=false,last=-1000,ctx,reset,impact,dx=0,dy=0;
 function wiggle(){
   art.getAnimations().forEach(a=>a.cancel());
   art.animate(reduced?[{opacity:.75},{opacity:1}]:['none','scale(1.04,.94)','translateY(-4%) rotate(-5deg) scale(1.04)','rotate(4deg) scale(1.03)','rotate(-2.5deg)','rotate(1deg)','none'].map(transform=>({transform})),{duration:reduced?180:620,easing:'ease-in-out'})
 }
 logo.onpointerenter=e=>{if(e.pointerType==='mouse')wiggle()};logo.onclick=wiggle;
 function home(){
   clearTimeout(reset);clearTimeout(impact);sign.hidden=true;dx=dy=0;
   btn.getAnimations().forEach(a=>a.cancel());btn.style.translate='';clock.classList.remove('early')
 }
 function dodge(e){
   if(!armed&&rightDown===null&&!(e.buttons&2)&&e.pointerType==='mouse')early(e)
 }
 function scatter(x,y){
   const w=btn.offsetWidth,h=btn.offsetHeight;
   const left=btn.offsetLeft,top=btn.offsetTop;
   let best=-Infinity;
   for(let i=0;i<60;i++){
     const a=14+Math.random()*Math.max(0,innerWidth-w-28);
     const floor=logo.getBoundingClientRect().bottom+22;
     const b=floor+Math.random()*Math.max(0,innerHeight-h-78-floor);
     const distance=Math.hypot(Math.max(0,Math.abs(a+w/2-x)-w/2),Math.max(0,Math.abs(b+h/2-y)-h/2));
     const score=distance+Math.random()*40;
     if(score>best){best=score;dx=a-left;dy=b-top}
     if(distance>Math.min(115,innerHeight*.18))break
   }
   btn.style.translate=dx+'px '+dy+'px';
   if(!reduced)btn.animate([{rotate:'0deg'},{rotate:'-12deg'},{rotate:'5deg'},{rotate:'0deg'}],{duration:440})
 }
 addEventListener('resize',()=>{if(!ready)home()});
 btn.addEventListener('pointerenter',dodge);
 function errorBuzz(){
   if(!ctx||ctx.state==='suspended'&&!navigator.userActivation?.hasBeenActive)return;
   const t=ctx.currentTime+.255;
   for(const [delay,hz,length] of [[0,292,.17],[.205,192,.34]]){
     const at=t+delay,amp=ctx.createGain(),filter=ctx.createBiquadFilter();
     filter.frequency.value=1450;
     filter.connect(amp).connect(ctx.destination);
     amp.gain.setValueAtTime(0,at);
     amp.gain.linearRampToValueAtTime(.105,at+.009);
     amp.gain.setValueAtTime(.09,at+length-.055);
     amp.gain.linearRampToValueAtTime(0,at+length);
     for(const ratio of [1,1.032]){
       const osc=ctx.createOscillator();osc.type='square';
       osc.frequency.setValueAtTime(hz*ratio,at);
       osc.frequency.linearRampToValueAtTime(hz*ratio*.84,at+length);
       osc.connect(filter);osc.start(at);osc.stop(at+length)
     }
   }
 }
 let rightDown=null,armed=false;
 function arm(value){
   armed=value;
   btn.style.outline=value?'3px solid #fff4a8':'';
   if(value)home()
 }
 document.addEventListener('mousedown',e=>{
   if(e.button!==2||document.querySelector('#intro').hidden)return;
   rightDown=performance.now();
   if(!ready&&!armed)home()
 });
 document.addEventListener('mouseup',async e=>{
   if(e.button!==2||rightDown===null)return;
   const held=performance.now()-rightDown>=450;
   rightDown=null;
   if(armed&&btn.contains(e.target)){
     arm(false);
     if(ready){btn.click();return}
     unlock();btn.click()
   }else arm(held)
 });
 window.addEventListener('blur',()=>{rightDown=null;arm(false)});

 function early(e){
   if(ready)return;
   if(performance.now()-last<700)return;
   last=performance.now();clearTimeout(reset);clearTimeout(impact);
   const r=btn.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   sign.hidden=false;
   sign.getAnimations().forEach(a=>a.cancel());
   const floor=logo.getBoundingClientRect().bottom+14;
   const width=Math.min(600,innerWidth*.96,(innerHeight-floor-16)*2.7);
   const top=Math.max(floor,Math.min(y-width/6,innerHeight-width/3-65));
   sign.style.width=width+'px';sign.style.top=top+'px';
   const hitX=r.right-18-(innerWidth-width);
   const shift=Math.min(0,hitX-20);
   if(!reduced)sign.animate([
     {transform:'translateX(110%)',offset:0},
     {transform:'translateX('+hitX+'px)',offset:.049},
     {transform:'translateX('+shift+'px) rotateX(-6deg)',offset:.12},
     {transform:'perspective(1000px) rotateY(-9deg)',offset:.22},
     {transform:'perspective(1000px) rotateY(-3deg)',offset:.91},
     {transform:'translateX(110%)',offset:1}
   ],{duration:5400,fill:'both'});
   impact=setTimeout(()=>{if(!ready)scatter(e?.clientX||x,e?.clientY||y)},265);
   clock.classList.remove('early');void clock.offsetWidth;clock.classList.add('early');
   if(window.AudioContext){ctx??=new AudioContext();ctx.resume()}
   errorBuzz();
   reset=setTimeout(()=>sign.hidden=true,5420)
 }
 btn.onclick=early;
 btn.addEventListener('pointerdown',()=>{if(!ready&&ctx?.state==='suspended')ctx.resume().then(errorBuzz)});
 document.addEventListener('keydown',e=>{
   if(!ready&&e.code==='Space'&&e.target===document.body){e.preventDefault();early()}
 });
 function unlock(){
   if(ready)return;
   home();btn.removeEventListener('pointerenter',dodge);
   initializePaputok();ready=true;
 }
 const dateLabel=document.querySelector('#local-date')||document.querySelector('footer').lastChild;
 const dateFormat=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'Asia/Manila'});
 function tick(){
   const now=Date.now();
   clock.textContent=format.format(now);
   const date=dateFormat.format(now);
   if(dateLabel.textContent!==date)dateLabel.textContent=date;
   if(now>=midnight)unlock()
 }
 tick();setInterval(tick,250);
 document.addEventListener('visibilitychange',tick);
 document.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('dragstart',e=>e.preventDefault())
})();
