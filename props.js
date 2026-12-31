import * as T from './three.module.min.js';

// Both props share one transparent, perspective-rendered foreground.
const canvas=document.querySelector('#props');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
const scene=new T.Scene(),eye=new T.PerspectiveCamera(64,1,.015,4);
const brass=surface(0xffae12,.36,.25),steel=surface(0xb0b8bf,.86,.3),
  tape=surface(0x191827,.17,.48),ruby=surface(0xdc1611,.15,.24),
  teal=surface(0x009fa9,.16,.22),cream=surface(0xffed9c,.15,.27);
const barrel=new T.Group(),trumpet=new T.Group();
scene.add(barrel,trumpet);
function surface(color,metalness,roughness){
  return new T.MeshStandardMaterial({color,metalness,roughness})
}
function key(color,x,y,z,intensity){
  let light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light)
}
key(0xffc378,-3,2,1,2.4);key(0x73b6ff,3,1,-2,2.1);key(0xff6331,0,-1,2,.7);
const firelight=new T.PointLight(0xff962c,0,1.45);
scene.add(firelight,new T.HemisphereLight(0xc5ddff,0x905444,1.08));
// Narrow strips of amber and blue light model the shop windows reflected in tin.
const env=document.createElement('canvas');env.width=512;env.height=256;
const e=env.getContext('2d');
e.fillStyle='#0b1224';e.fillRect(0,0,512,256);
for(const [x,y,w,h,color] of [[0,120,512,28,'#583932'],[24,60,85,156,'#827b71'],[40,69,29,126,'#ffeecb'],[171,50,18,128,'#89caff'],[205,67,4,143,'#fff'],[279,92,96,60,'#e47428'],[300,81,13,93,'#fff'],[420,32,52,135,'#637b9d'],[455,18,8,169,'#edfbff']]){
  e.fillStyle=color;e.fillRect(x,y,w,h)
}
const hdr=new T.CanvasTexture(env);hdr.mapping=T.EquirectangularReflectionMapping;hdr.colorSpace=T.SRGBColorSpace;
scene.environment=hdr;scene.environmentIntensity=2.1;
function model(group,geo,material,y=0){
  const mesh=new T.Mesh(geo,material);mesh.position.y=y;group.add(mesh);return mesh
}
function tube(group,m,r,y,h,r2=r){
  return model(group,new T.CylinderGeometry(r2,r,h,64),m,y)
}
function roll(group,m,r,y,width){
  const mesh=model(group,new T.TorusGeometry(r,width,8,64),m,y);
  mesh.rotation.x=Math.PI/2
}
function distressed(base){
  const c=document.createElement('canvas');c.width=768;c.height=384;
  const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<6800;i++){
    const x=Math.random()*768,y=Math.random()*384;
    g.fillStyle=i%2?'#1c0e0b':'#e6e2cc';g.globalAlpha=Math.random()*.45;
    g.fillRect(x,y,Math.random()*14,.45+Math.random()*1.2);
    if(i%14===0||y<26||y>358)for(let j=0;j<7;j++)
      g.fillRect(x+Math.random()*11,y+Math.random()*10,Math.random()*5,Math.random()*4)
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,metalness:base==='#b4bac0'?.8:.48,roughness:.34,bumpMap:map,bumpScale:.0005})
}
const tin=distressed('#b4bac0'),paint=distressed('#cc2312');
for(let i=0;i<4;i++){
  const y=.165*i,m=i%2?tin:paint;
  tube(barrel,m,.066,y+.0825,.165);
  for(let j=1;j<=11;j++)roll(barrel,m,.066,y+.022+.01*j,.0011);
  if(i%2===0)for(let k of [.023,.142])tube(barrel,brass,.0667,y+k,.009);
  for(let k of [.004,.161])roll(barrel,steel,.0665,y+k,.0027);
  if(i){
    tube(barrel,tape,.0705,y,.031);
    for(let k of [-.011,-.005,.009])roll(barrel,tape,.0705,y+k,.00085)
  }
}
tube(barrel,steel,.066,0,.003);
for(let r of [.031,.05,.065])roll(barrel,steel,r,-.002,.0016);

// Smooth flared plastic bell, molded seams and contrasting neck bands.
const profile=[[.012,0],[.013,.055],[.017,.096],[.018,.14],[.025,.245],[.035,.315],[.046,.366],[.063,.412],[.085,.449],[.109,.473],[.119,.479]];
const curve=new T.SplineCurve(profile.map(p=>new T.Vector2(...p)));
const shell=curve.getPoints(140);
function skin(from,to,m){
  const points=shell.slice(from,to+1);
  model(trumpet,new T.LatheGeometry(points,96),m)
}
skin(0,42,teal);skin(42,53,brass);skin(53,88,ruby);skin(88,95,cream);
skin(95,101,teal);skin(101,125,brass);skin(125,140,ruby);
for(const i of [42,52,88,95,101,125,140]){
  const p=shell[i];roll(trumpet,i===140?brass:cream,p.x,p.y,i===140?.005:.0016)
}
for(let i=0;i<8;i++)roll(trumpet,teal,.0175,.089+i*.006,.0017);
const axis=new T.Vector3(0,1,0),start=new T.Vector3(),end=new T.Vector3(),dir=new T.Vector3();
let width=0,height=0;
function resize(w,h){
  if(width===w&&height===h)return;
  width=w;height=h;eye.aspect=w/h;
  eye.fov=w/h<.85?77:64;eye.updateProjectionMatrix();
  const scale=Math.min(devicePixelRatio,1.5,1600/Math.max(w,h));
  renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
}
export function renderProp(type,t,lower,shot,w,h,reduced){
  if(!type){canvas.hidden=true;return}
  resize(w,h);canvas.hidden=false;
  const can=type==='can',prop=can?barrel:trumpet,small=w/h<.85;
  barrel.visible=can;trumpet.visible=!can;
  const sway=reduced?0:Math.sin(t*6)*.004;
  const fall=lower*lower;
  const kick=shot<0?0:Math.exp(-10*shot)*(reduced?.12:1);
  const shake=shot<0?0:kick*Math.cos(shot*34);
  if(can){
    start.set(small?.148:.26,-.258-fall*.46,-.28+.095*kick);
    end.set(.019+sway+.032*shake,.043+.19*shake-.058*fall,-.88+.105*kick);
  }else{
    let air=reduced?0:Math.sin(t*35)*.0026+Math.sin(t*11)*.003;
    start.set(0,-.089-fall*.35,-.038);
    end.set((small?.044:.096)+sway,-.025+air-.47*fall,-.51);
  }
  dir.subVectors(end,start).normalize();
  prop.quaternion.setFromUnitVectors(axis,dir);prop.position.copy(start);
  prop.scale.y=end.distanceTo(start)/(can?.66:.479);
  firelight.position.copy(end).add(new T.Vector3(-.09,.09,.05));
  firelight.intensity=can&&shot>=0&&!reduced?Math.exp(-21*shot)*1.4:0;
  renderer.render(scene,eye)
}
barrel.visible=trumpet.visible=true;
resize(innerWidth,innerHeight);renderer.compile(scene,eye);
canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true});
