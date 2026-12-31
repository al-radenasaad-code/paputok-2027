function initializePaputok(){
﻿'use strict';
const $=s=>document.querySelector(s), sky=$('#sky'), ctx=sky.getContext('2d'),
  msg=$('#message'), controls=$('section'), rack=[...document.querySelectorAll('#rack button')],
  rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)],
  tau=2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
let renderProp,prop=null,holding=false;
const stills={};
function useStillProps(){
  renderProp=null;
  $('#props').hidden=true;
  for(const name of ['can','horn']){
    stills[name]=new Image();stills[name].src=name+'-view.png'
  }
}
import('./props.js').then(module=>{renderProp=module.renderProp}).catch(useStillProps);
$('#props').addEventListener('webglcontextlost',useStillProps);
let W,H,S,ground,dpr,mode='intro',time=0,events=[],stars=[],haze=[],flashes=[],rockets=[],objects=[],kick=0;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
function resize(){
  W=innerWidth;H=innerHeight;S=Math.min(W,H*1.15);dpr=Math.min(1.75,devicePixelRatio);
  ground=H*(W/H<=.8?.917:.84);
  sky.width=W*dpr;sky.height=H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
resize();addEventListener('resize',resize);
function after(delay,run){events.push({at:time+delay,run})}
function sequence(n,spacing,fn){for(let i=0;i<n;i++)after(i*spacing,()=>fn(i))}
const gold='#ffad43',white='#fff4c4',red='#ff3344',aqua='#37e6ff',mint='#3bffa3',violet='#b27aff';
const palette=[gold,gold,red,aqua,mint,violet,'#ff64ad'];
// Precomputed light sprites give hot white cores and soft colored haloes.
const cache=new Map();
function sprite(color,fog){
  let key=color+fog;if(cache.has(key))return cache.get(key);
  let s=document.createElement('canvas'),n=s.width=s.height=fog?160:48,g=s.getContext('2d');
  let grad=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
  grad.addColorStop(0,fog?color:'#fffbe4');grad.addColorStop(.1,color);
  grad.addColorStop(.32,color+(fog?'ac':'46'));grad.addColorStop(1,color+'00');
  g.fillStyle=grad;g.fillRect(0,0,n,n);cache.set(key,s);return s
}
function glow(x,y,r,col,opacity,fog=false,ry=r){
  ctx.globalAlpha=clamp(opacity);ctx.drawImage(sprite(col,fog),x-r,y-ry,r*2,ry*2)
}
function puff(x,y,vx,vy,r,life,col='#a9b1c2'){
  haze.push({x,y,vx,vy,r,life,col,born:time})
}
function flash(x,y,r,col,power=1){flashes.push({x,y,r,col,power,born:time})}
function star(x,y,vx,vy,col,life,gravity,drag,size,trail=0){
  stars.push({x,y,vx,vy,col,life,gravity,drag,size,trail,born:time,seed:rand(0,12)})
}
function burst(x,y,r,col,style='peony',volume=1){
  let willow=style==='willow',ring=style==='ring',n=ring?96:willow?115:164;
  let second=pick([gold,white,white,col]),spin=rand(0,tau);
  flash(x,y,r*1.85,col,volume);
  if(mode!=='intro')after(rand(.09,.23),()=>report(x/W,volume,rand(.8,1.22)));
  for(let i=0;i<n;i++){
    let a=ring?tau*i/n:i*2.39996,depth=ring?0:2*i/n-1,
        speed=r*(willow?1.65:2.13)*Math.sqrt(1-depth*depth)*rand(.9,1.06),
        u=speed*Math.cos(a),v=speed*Math.sin(a)*(ring?.65:1);
    let vx=u*Math.cos(spin)-v*Math.sin(spin),vy=u*Math.sin(spin)+v*Math.cos(spin);
    star(x,y,vx,vy-r*.15,willow?gold:i%9?col:white,willow?rand(1.7,3.2):rand(1.05,2.1),
      r*(willow?1.06:.68),willow?1.23:1.87,rand(1.1,2.35),willow?29:9);
    if(i%7===0)puff(x,y,vx*.64,vy*.64,r*.4,rand(1.7,4),i%2?col:'#b1bad2')
  }
  for(let i=0;i<52;i++){
    let a=i*2.4,s=rand(.25,1)*r;
    star(x,y,s*Math.cos(a),s*Math.sin(a),second,rand(.45,1.1),r*.6,2,1.6,4)
  }
  if(style==='crackle')sequence(24,.028,()=>after(.56,()=>{
    let a=rand(0,tau),X=x+Math.cos(a)*r*.8,Y=y+Math.sin(a)*r*.8;
    flash(X,Y,r*.18,white,.38);snap(X/W,.085);
    for(let j=0;j<9;j++)star(X,Y,rand(-68,68),rand(-68,68),white,.25,80,2,1)
  }))
}
function launch(x=rand(.22,.78)*W,y=rand(.14,.4)*H,col=pick(palette),style=pick(['peony','ring','crackle','willow']),r=rand(.16,.26)*S,duration=1.02,vol=.79){
  let base=clamp(x/W,.38,.62)*W;
  rockets.push({base,x,y,col,style,r,duration,vol,born:time});
  if(mode!=='intro'){
    tone('noise',1900,270,.37,.37*vol,base/W);
    tone('sine',rand(700,1050),rand(1750,2350),duration,.048*vol,x/W,0,.48);
    tone('noise',6200,2800,duration,.105*vol,x/W,0,.54)
  }
}
function drawRockets(dt){
  rockets=rockets.filter(o=>{
    let t=(time-o.born)/o.duration;
    if(t>=1){burst(o.x,o.y,o.r,o.col,o.style,o.vol);return false}
    let x=o.base+(o.x-o.base)*t+Math.sin(t*13)*2,y=ground-(ground-o.y)*(1.7*t-.7*t*t);
    glow(x,y,17,white,1);
    for(let i=0;i<dt*155;i++)star(x+rand(-2,2),y+rand(0,8),rand(-20,20),rand(5,104),gold,rand(.12,.5),75,1.3,1.3);
    if(Math.random()<dt*24)puff(x,y,rand(0,12),-10,25,1.15);
    return true
  })
}
function drawStars(dt){
  let count=stars.length,write=0;
  for(let i=0;i<count;i++){
    let p=stars[i],age=time-p.born,k=age/p.life;
    if(k>=1||p.y>H)continue;
    stars[write++]=p;
    let x=p.x,y=p.y,drag=Math.exp(-p.drag*dt);
    p.vx*=drag;p.vy=p.vy*drag+p.gravity*dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    let light=Math.min(1,(1-k)*2)*(.8+.2*Math.sin(p.seed+age*33));
    if(p.trail){
      ctx.strokeStyle=p.col;ctx.lineWidth=p.size*.73;ctx.globalAlpha=light*.84;
      ctx.beginPath();ctx.moveTo(x-p.vx*.052,y-p.vy*.052);ctx.lineTo(p.x,p.y);ctx.stroke();
      if(Math.random()<p.trail*dt&&count<4400)
        star(x,y,p.vx*.12,p.vy*.12,p.trail>20?gold:p.col,rand(.12,.5),60,2,rand(.5,1.2))
    }
    glow(p.x,p.y,p.size*(p.trail?5:3),p.col,light);
    if(p.trail){ctx.globalAlpha=light;ctx.fillStyle=white;ctx.fillRect(p.x-.75,p.y-.75,1.5,1.5)}
  }
  stars.copyWithin(write,count);stars.length=write+stars.length-count;
  if(stars.length>5700)stars.splice(0,stars.length-5700)
}
function drawAir(dt){
  haze=haze.slice(-290).filter(p=>{
    let k=(time-p.born)/p.life;if(k>=1)return false;
    p.x+=(p.vx+11)*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-2*dt);p.vy*=Math.exp(-1.7*dt);p.y-=7*dt;
    glow(p.x,p.y,p.r*(.26+1.4*k),p.col,.087*(1-k),true);return true
  });
  flashes=flashes.filter(f=>{
    let t=time-f.born;if(t>.81)return false;
    let l=f.power*Math.exp(-7*t),x=W*.5+(f.x-W*.5)*.5;
    glow(f.x,f.y,f.r,f.col,l*.66,true);
    glow(f.x,f.y,f.r*.52,white,l*1.75);
    glow(x,H*.91,S*.21,f.col,l*.56,true,H*.2);
    if(!reduced){ctx.globalAlpha=.045*l;ctx.fillStyle=f.col;ctx.fillRect(0,0,W,H)}
    ctx.fillStyle=f.col;
    for(let j=0;j<63;j++){
      let v=(j*.618)%1;ctx.globalAlpha=l*(1-v)*.45;
      ctx.fillRect(x+Math.sin(j*45)*S*.056,H*(.82+.18*v),S*.055*(.5+.5*Math.sin(j*17)),1.6)
    }
    return true
  })
}

// Street effects use the perspective of the road rather than the sky.
function fountain(x){
  const y=ground;
  objects.push({type:'cone',x,y,born:time,duration:3.65});
  tone('noise',7400,4100,2.88,.19,x/W,0,.86);
  sequence(93,.032,i=>{
    let intensity=Math.min(1,(94-i)/18,(i+3)/9),col=i<40?gold:i<66?mint:red;
    flash(x,y-12,70,col,.12*intensity);
    for(let j=0;j<13;j++){
      let power=rand(.26,1.26)*intensity;
      star(x,y-13,rand(-.22,.22)*S*power,-power*S*.86,j%3?col:white,rand(.38,1.24),S*.95,.59,rand(.8,1.7),j%4?0:8)
    }
    if(i%3===0){puff(x,y-20,38,-120,90,2.47);snap(x/W,.11)}
  })
}
function belt(){
  const width=Math.min(.51*W,.6*S),x=(W-width)/2,y=ground;
  objects.push({type:'belt',x,y,width,born:time,duration:2.12});
  sequence(46,.045,i=>after(rand(0,.032),()=>{
    let X=x+width*i/45,Y=y+Math.sin(i*.24)*6;
    snap(X/W,rand(.44,.97));flash(X,Y,rand(43,96),i%3?gold:red,.59);
    puff(X,Y,rand(-70,70),rand(-130,-80),105,2.4);
    for(let j=0;j<21;j++)star(X,Y,rand(-220,220),rand(-302,-45),j%3?gold:white,rand(.14,.51),650,2,1.45);
    if(i===45){report(X/W,1.1,1.2);kick=4;flash(X,Y,S*.24,white)}
  }))
}
function lantaka(){
  stopBlowing();holding=false;
  $('#world').style.transform='';
  prop={type:'can',born:time,down:1.48,fired:false};
}
function fireCan(){
  const x=W*.5+H*.016,y=H*.46;
  canBlast();kick=0;
  flash(x,y,S*.39,gold,1.33);flash(x,y,S*.22,white,1.48);
  for(let j=0;j<105;j++){
    const a=rand(0,tau),speed=rand(.08,.72)*S;
    star(x,y,Math.cos(a)*speed,Math.sin(a)*speed-S*.22,gold,rand(.09,.38),S,3,1.5)
  }
  for(let j=0;j<22;j++)puff(x,y,rand(-.26,.28)*S,rand(-.57,-.04)*S,rand(.055,.16)*S,rand(1.1,2.65))
}
function horn(){
  if(prop?.type==='can'&&!prop.fired)return;
  $('#world').style.transform='';
  stopBlowing();
  prop={type:'horn',born:time,down:holding?Infinity:.95,fired:false}
}
function letGo(){
  holding=false;
  if(prop?.type==='horn')prop.down=Math.min(prop.down,Math.max(.83,time-prop.born))
}
function foreground(){
  if(!prop)return;
  const t=time-prop.born,isCan=prop.type==='can';
  if(!prop.fired&&t>=(isCan?.42:.22)){
    prop.fired=true;prop.hit=time;
    if(isCan)fireCan();else blow()
  }
  if(t>=prop.down&&!isCan&&!prop.stopped){prop.stopped=true;stopBlowing()}
  const lower=clamp(Math.max(1-t/(isCan?.38:.22),(t-prop.down)/.34));
  const shot=isCan&&prop.fired?time-prop.hit:-1;
  if(t>prop.down+.34){
    prop=null;renderProp?.(null);return
  }
  if(renderProp)renderProp(prop.type,t,lower,shot,W,H,reduced);
  else{
    const img=stills[prop.type],width=H*1.65;
    if(img?.naturalWidth){
      ctx.globalAlpha=1;
      ctx.drawImage(img,(W-width)/2,H*lower,width,H)
    }
  }
  if(shot>=0&&!reduced){
    const force=Math.exp(-8.4*shot);
    const x=force*(5*Math.sin(shot*102)+rand(-3,3));
    const y=force*(-15*Math.cos(shot*41)+rand(-3,3));
    const zoom=1+force*Math.max(.092,50/H,22/W);
    $('#world').style.transform=shot>.65?'':'scale('+zoom+') translate('+x+'px,'+y+'px) rotate('+force*Math.cos(shot*47)*.92+'deg)'
  }
}
function drawProps(){
  ctx.globalCompositeOperation='source-over';
  objects=objects.filter(o=>{
    const t=time-o.born;if(t>o.duration)return false;
    ctx.save();ctx.globalAlpha=clamp((o.duration-t)*3);
    if(o.type==='cone'){
      ctx.translate(o.x,o.y);ctx.fillStyle='#cb160b';ctx.beginPath();ctx.moveTo(-11,5);ctx.lineTo(0,-17);ctx.lineTo(11,5);ctx.fill();
      ctx.fillStyle=gold;ctx.fillRect(-7,-3,14,3)
    }else if(o.type==='belt'){
      for(let j=Math.ceil(t/.045);j<46;j++){
        ctx.fillStyle='#ec281c';ctx.fillRect(o.x+j*o.width/45,o.y+Math.sin(j*.24)*6-5,o.width/51,12)
      }
    }
    ctx.restore();return true
  })
}
function frame(now){
  let dt=Math.min(.18,(now-last)/1000);last=now;
  if(!document.hidden&&navigator.onLine){
    time+=dt;dt=Math.min(.06,dt);
    runContinuous();
    const pending=events;events=[];for(let ev of pending)ev.at<=time?ev.run():events.push(ev);
    ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    drawAir(dt);drawProps();foreground();ctx.globalCompositeOperation='lighter';drawRockets(dt);drawStars(dt);
    if(greetingFX)drawGreeting(now);
    if(kick&&!reduced){
      $('#world').style.transform=kick<.1?'':'scale(1.035) translate('+rand(-kick,kick)+'px,'+rand(-kick,kick)+'px)';
      kick=kick<.1?0:kick*Math.exp(-12*dt)
    }
  }
  requestAnimationFrame(frame)
}
function background(){
  if(mode!=='play')return;
  launch(rand(.31,.69)*W,rand(.33,.53)*H,pick(palette),'peony',rand(.05,.11)*S,1.14,.22);
  after(rand(3.6,6.8),background)
}
let greetingFX=null;
function letterSparks(){
  const mask=document.createElement('canvas'),g=mask.getContext('2d');
  mask.width=W;mask.height=H;
  g.translate(W/2,H*.4);g.rotate(-5*Math.PI/180);g.textAlign='center';g.textBaseline='middle';
  for(const line of msg.children){
    const style=getComputedStyle(line);
    g.font=style.fontSize+' Anton';
    g.fillStyle=line.tagName==='SPAN'?'white':'orange';
    g.fillText(line.textContent.toUpperCase(),0,line.offsetTop+line.offsetHeight/2-msg.offsetHeight/2)
  }
  const data=g.getImageData(0,0,W,H).data,step=Math.max(2,Math.round(Math.min(W,H)/100));
  const sparks=[];
  for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step){
    const i=(y*W+x)*4;
    if(data[i+3]>125)sparks.push({x:x/W,y:y/H,col:data[i+2]?white:gold,
      delay:rand(0,.29),vx:rand(-.17,.17),vy:rand(-.24,.06),life:rand(.6,1.48)})
  }
  return sparks
}
function drawGreeting(now){
  const {born,sparks}=greetingFX,t=(now-born)/1000;
  if(t>4.8||!msg.firstChild){greetingFX=null;msg.textContent='';msg.style.opacity='';return}
  msg.style.opacity=clamp((t-.48)/.32)*clamp((3.12-t)/.36);
  if(reduced||t>1.08&&t<2.65)return;
  ctx.globalCompositeOperation='lighter';
  for(const p of sparks){
    const x=p.x*W,y=p.y*H;
    if(t<1.1){
      const f=clamp((t-p.delay)/.55),k=(1-f)**3;
      if(f>0)glow(x+(W*.5-x)*k,y+(H*.22-y)*k,5,p.col,clamp((1.04-t)*3))
    }else{
      const a=t-2.65-p.delay;
      if(a<0||a>p.life)continue;
      const light=(1-a/p.life)*(.75+.25*Math.sin(a*39+p.vx*200));
      glow(x+p.vx*S*a,y+S*(p.vy*a+.25*a*a),5, a>.32?gold:p.col,light)
    }
  }
  ctx.globalAlpha=1
}
function greeting(){
  mode='play';controls.hidden=false;
  msg.innerHTML='<span>Manigong Bagong Taon!</span><strong>2027</strong>';
  msg.style.opacity=0;
  greetingFX={born:performance.now(),sparks:reduced?[]:letterSparks()};
  after(6,background)
}
async function fullscreen(toggle=false){
  const root=document.documentElement;
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement){
      if(toggle)await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);
    }else{
      await (root.requestFullscreen||root.webkitRequestFullscreen)?.call(root);
    }
  }catch{ /* Embedded browsers may restrict fullscreen. Keep playing inline. */ }
}
function start(){
  greetingFX=null;msg.style.opacity='';
  repeat.disabled=false;
  setMenu(false);nextEffect.fill(0);
  fullscreen();
  stopBlowing();holding=false;prop=null;renderProp?.(null);$('#world').style.transform='';kick=0;
  audio();mode='count';controls.hidden=$('#intro').hidden=$('footer').hidden=true;
  events=[];stars=[];haze=[];flashes=[];rockets=[];objects=[];
  let started=performance.now();
  function beat(i){
    if(i===5){greeting();return}
    msg.textContent=5-i;
    msg.animate([{opacity:1,scale:reduced?1:1.18},{opacity:1,scale:1,offset:.68},{opacity:0,scale:.94}],{duration:990});
    tone('sine',520+65*i,360,.32,.34);tone('sine',105,49,.65,.66);
    if(i===4){
      launch(W*.5,H*.22,gold,'willow',S*.31,.97,1);
      for(let d of [-1,1])launch(W*(.5+.25*d),H*.29,d===1?red:aqua,'peony',S*.2,1.14,.72);
      after(1.55,()=>fountain(.43*W));after(1.81,()=>fountain(.57*W));
      sequence(12,.39,j=>after(1.05,()=>launch(W*(.5+(j%2?-1:1)*rand(.05,.32)),rand(.13,.38)*H)));
    }
    setTimeout(()=>beat(i+1),Math.max(0,started+(i+1)*1000-performance.now()))
  }
  beat(0)
}
$('#start').onclick=start;
const actions=[()=>launch(),()=>fountain(rand(.42,.58)*W),belt,lantaka,horn,start];
let cooldown=[0,0,0,0,0,0];
function trigger(i){
  if(mode!=='play'||time<cooldown[i])return;
  if(i===3||i===4)msg.textContent='';
  cooldown[i]=time+[.12,.7,1,.52,.33,.5][i];actions[i]();
  rack[i].classList.add('active');setTimeout(()=>rack[i].classList.remove('active'),225)
}
rack.forEach((button,i)=>{button.onclick=()=>trigger(i);button.title=button.textContent+' ('+(i+1)+')'});
const hornKey=rack[4];
hornKey.title='Hold to blow (5)';
hornKey.onpointerdown=e=>{
  if(e.button!==0)return;
  hornKey.setPointerCapture(e.pointerId);holding=true;trigger(4)
};
hornKey.onpointerup=hornKey.onpointercancel=hornKey.onlostpointercapture=letGo;
hornKey.onclick=e=>{if(e.detail===0)trigger(4)};
addEventListener('keyup',e=>{if(e.key==='5')letGo()});
addEventListener('blur',letGo);
document.addEventListener('visibilitychange',()=>{if(document.hidden)letGo()});
sky.onclick=e=>{
  if(mode!=='play'||time<cooldown[0])return;
  cooldown[0]=time+.1;launch(e.clientX,clamp(e.clientY,.06*H,.61*H));
};
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='m')toggleSound();
  if(e.key==='f')fullscreen(true);
  if(e.key==='5')holding=true;
  if(/^[1-6]$/.test(e.key))trigger(+e.key-1);
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();mode==='intro'?start():trigger(0)}
});
const settings=$('#settings'),repeat=$('#repeat'),levels=[...$('#levels').children];
const intervals=[[4,9,11,12,12],[1.6,5,6,6,6],[.45,2.4,2.7,2.8,2.8],Array(5).fill(.001)];
let preferredProp=3;
let level=-1;
const nextEffect=[0,0,0,0,0];
const choices=rack.slice(0,5).map((b,i)=>{
  const label=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.checked=true;
  label.append(box,b.textContent);$('#effects').append(label);
  box.onchange=()=>{
    nextEffect[i]=0;
    const empty=choices.every(c=>!c.checked);
    levels.forEach(btn=>btn.disabled=empty);
    if(empty)selectLevel(-1)
  };
  return box
});
function setMenu(open){
  settings.hidden=!open;repeat.setAttribute('aria-expanded',String(open));
  $('#notice').hidden=mode==='play'||level>=0
}
function selectLevel(n){
  level=n;nextEffect.fill(0);preferredProp=3;
  levels.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
  $('#stop').hidden=n<0;
  repeat.textContent=n<0?'∞ Continuous':'∞ '+levels[n].textContent;
  repeat.classList.toggle('running',n>=0);
  setMenu(false)
}
repeat.onclick=()=>setMenu(settings.hidden);
levels.forEach((b,i)=>b.onclick=()=>{selectLevel(i);});
$('#stop').onclick=()=>selectLevel(-1);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#auto'))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
function runContinuous(){
  if(mode!=='play'||level<0)return;
  const first=level===3?preferredProp:3;
  for(const i of [0,1,2,first,7-first]){
    if(!choices[i].checked||time<nextEffect[i]||time<cooldown[i])continue;
    // The two first-person props share the same foreground. Alternate them.
    if(i>=3&&(holding||prop&&time-prop.born<prop.down))continue;
    trigger(i);
    if(i>=3)preferredProp=7-i;
    // Ultra waits 1 ms after recovery, then fires on the next rendered frame.
    const ready=level===3?Math.max(cooldown[i],i>=3&&prop?prop.born+prop.down:0):time;
    nextEffect[i]=ready+intervals[level][i]
  }
}
let last=performance.now();requestAnimationFrame(frame);



﻿// Layer recorded street ambience and shell impacts with spatialized live effects.
let ac,bus,noise,muted=false,bed;
const clips={};
for(const name of ['shell','barrio','lantaka','torotot'])fetch(name+'.wav').then(r=>r.arrayBuffer()).then(bytes=>{
  clips[name]=bytes;if(ac)decode(name)
}).catch(()=>{});
async function decode(name){
  if(!(clips[name] instanceof ArrayBuffer))return;
  const bytes=clips[name];delete clips[name];
  try{clips[name]=await ac.decodeAudioData(bytes);
    if(name==='barrio'&&!bed)bed=sample(name,1.3,1,.5,true)
  }catch{}
}
function audio(){
  if(!window.AudioContext)return;
  if(!ac){
    ac=new AudioContext();bus=ac.createGain();bus.gain.value=muted?0:.62;
    const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=5;
    bus.connect(limiter).connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
    let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=rand(-1,1);
    Object.keys(clips).forEach(decode)
  }
  ac.resume()
}
function route(node,vol,x){
  let gain=ac.createGain(),pan=ac.createStereoPanner();pan.pan.value=clamp((x-.5)*1.65,-1,1);
  gain.gain.value=vol;node.connect(gain).connect(pan).connect(bus);return gain.gain
}
function sample(name,vol,speed,x,loop=false){
  if(!ac||!(clips[name] instanceof AudioBuffer))return false;
  let s=ac.createBufferSource();s.buffer=clips[name];s.playbackRate.value=speed;s.loop=loop;
  route(s,vol,x);s.start();return s
}
function tone(type,f,end,d,v,x=.5,delay=0,hold=.03){
  if(!ac||muted)return;
  const t=ac.currentTime+delay, hiss=type==='noise',s=hiss?ac.createBufferSource():ac.createOscillator();
  let output=s;
  if(hiss){s.buffer=noise;output=ac.createBiquadFilter();output.Q.value=.65;s.connect(output)}
  else s.type=type;
  output.frequency.setValueAtTime(f,t);output.frequency.exponentialRampToValueAtTime(end,t+d);
  let env=route(output,0,x);env.setValueAtTime(.0001,t);env.linearRampToValueAtTime(v,t+.003);
  env.setValueAtTime(v,t+d*hold);env.exponentialRampToValueAtTime(.0001,t+d);
  if(hiss)s.start(t,rand(0,Math.max(0,2.9-d)));else s.start(t);s.stop(t+d+.01)
}
function report(x,vol=1,rate=1){
  if(!ac||muted)return;
  if(!sample('shell',vol,rate,x))tone('noise',6400,120,.55,vol,x);
  tone('sine',97*rate,29,.68,.4*vol,x);
  tone('noise',270,55,1.7,1.6*vol,x,.045);
}
function snap(x,v){
  tone('noise',rand(6700,14800),390,.12,v,x);
  tone('noise',820,120,.27,v,x,.014);
  tone('noise',2300,330,.23,v*.22,1-x,.108)
}
function canBlast(){
  if(!ac||muted)return;
  sample('lantaka',3.3,rand(.95,1.025),.52);
  tone('noise',10800,1350,.083,1.36,.52);
  tone('sine',142,47,.21,1.26,.52);
  tone('noise',390,93,.32,1.7,.52,.01);
}
let hornVoice;
function blow(){
  if(!ac||!(clips.torotot instanceof AudioBuffer))return;
  stopBlowing();
  const s=ac.createBufferSource(),t=ac.currentTime;
  s.buffer=clips.torotot;s.loop=true;s.loopStart=.65;s.loopEnd=3.19;
  s.playbackRate.value=rand(.965,1.035);
  const gain=route(s,0,.5);
  gain.linearRampToValueAtTime(1.7,t+.055);
  hornVoice={s,gain};s.start()
}
function stopBlowing(){
  if(!hornVoice)return;
  const {s,gain}=hornVoice,t=ac.currentTime;
  gain.cancelScheduledValues(t);gain.setTargetAtTime(0,t,.047);
  s.playbackRate.exponentialRampToValueAtTime(.88,t+.14);
  s.stop(t+.23);hornVoice=null
}
function toggleSound(){
  muted=!muted;
  if(bus)bus.gain.setTargetAtTime(muted?0:.62,ac.currentTime,.015);
}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});



window.pauseShow=()=>{letGo();if(ac)ac.suspend()};
window.addEventListener('online',()=>{if(ac&&!document.hidden)ac.resume()});
return start;
}
