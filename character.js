import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage=document.getElementById('stage'),canvas=document.getElementById('c3d'),bubble=document.getElementById('bubble');
const loadbar=document.getElementById('loadbar');
const CHAR={ skin:'#e8b394', blush:'#f2765e', lips:'#c96d62', iris:'#1c120c', brow:'#3a2a20', hijab:'#0d0c0c', outfit:'#0a0909', gold:'#d9a74a' };

function finishLoading(){loadbar.style.width='100%';setTimeout(()=>{document.getElementById('loader').classList.add('done');document.body.classList.add('ready');window.__char&&window.__char.react('greeting')},350)}
loadbar.style.width='45%';

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){stage.classList.add('nogl');layoutStage();finishLoading();throw e}
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
const scene=new THREE.Scene();
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(renderer),0.04).texture;scene.environmentIntensity=.2;
const camera=new THREE.PerspectiveCamera(26,1,.1,50);camera.position.set(0,.55,10.6);camera.lookAt(0,.45,0);

// lights: warm key, cool fill, golden rims
scene.add(new THREE.HemisphereLight(0x5c4a3c,0x060505,.55));
const key=new THREE.DirectionalLight(0xffd6a6,2.3);key.position.set(2.2,2.6,5);scene.add(key);
const fill=new THREE.DirectionalLight(0x9fb2ff,.45);fill.position.set(-5,1,3);scene.add(fill);
const rimL=new THREE.DirectionalLight(0xffb347,4.2);rimL.position.set(-4,2.6,-3.5);scene.add(rimL);
const rimR=new THREE.DirectionalLight(0xffc966,3.4);rimR.position.set(4,1.8,-3);scene.add(rimR);
const top=new THREE.SpotLight(0xffe2b0,5,14,.45,.9);top.position.set(0,7,3);top.target.position.set(0,1.4,0);scene.add(top,top.target);

/* ---------- materials ---------- */
const C=h=>new THREE.Color(h);
const skinMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.66,sheen:.45,sheenColor:C('#ff9a7a'),sheenRoughness:.6,clearcoat:.08,clearcoatRoughness:.6});
const lidMat=new THREE.MeshPhysicalMaterial({color:C(CHAR.skin),roughness:.55,sheen:.6,sheenColor:C('#ff9a7a')});
const fabric=new THREE.MeshPhysicalMaterial({color:C(CHAR.hijab),roughness:.78,sheen:.55,sheenColor:C('#6e4f2a'),sheenRoughness:.35,side:THREE.DoubleSide});
const fuzzTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,256,256);
 for(let i=0;i<6000;i++){const a=Math.random()*6.28,l=2+Math.random()*6,px=Math.random()*256,py=Math.random()*256,v=Math.random()*255|0;x.strokeStyle=`rgba(${v},${v},${v},.55)`;x.lineWidth=.9;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(9,5);return t})();
const outfit=new THREE.MeshPhysicalMaterial({color:C(CHAR.outfit),roughness:.95,bumpMap:fuzzTex,bumpScale:.7,sheen:.8,sheenColor:C('#4a423a'),sheenRoughness:.85});
const goldMat=new THREE.MeshStandardMaterial({color:C(CHAR.gold),metalness:1,roughness:.22,envMapIntensity:2});
const pearl=new THREE.MeshPhysicalMaterial({color:0xfff4e6,roughness:.15,clearcoat:1,iridescence:.6,sheen:1});
const dark=new THREE.MeshStandardMaterial({color:C(CHAR.brow),roughness:.7});

/* ---------- rig ---------- */
const root=new THREE.Group();scene.add(root);
const body=new THREE.Group();root.add(body);
const headPivot=new THREE.Group();headPivot.position.y=.45;body.add(headPivot);
const head=new THREE.Group();head.position.y=1.0;headPivot.add(head);

// face
const faceGeo=new THREE.SphereGeometry(1,112,84);
const eyeC=[[-.33,-.08],[.33,-.08]];
{const p=faceGeo.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  x*=.92;z*=.9;
  if(y<0){const k=Math.pow(-y,1.7);x*=1-.25*k;z*=1-.1*k*k;z+=z>0?.06*k*(1-Math.abs(x)*1.4):0}
  if(z>0){ // cheeks + eye sockets + nose bridge
    for(const [ex,ey] of eyeC){const d=Math.hypot(x-ex,y-ey);if(d<.3)z-=.085*Math.pow(1-d/.3,2)}
    const cb=Math.hypot((Math.abs(x)-.42)/1.1,y+.3);if(cb<.3)z+=.05*Math.pow(1-cb/.3,2);
    const nb=Math.hypot(x/.09,(y+.22)/.2);if(nb<1)z+=.035*(1-nb)
  }
  p.setXYZ(i,x,y,z)}
 faceGeo.computeVertexNormals();
 const col=new Float32Array(p.count*3),base=C(CHAR.skin),bl=C(CHAR.blush),lip=C(CHAR.lips),sh=C('#7a4a36'),t=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);t.copy(base);
  if(z>0){
   const bw=Math.exp(-(Math.pow(Math.abs(x)-.44,2)+Math.pow(y+.3,2))/.03)*.7;t.lerp(bl,bw);
   const nw=Math.exp(-(x*x/.06+Math.pow(y+.3,2)/.006))*.45;t.lerp(bl,nw);
   const lw=Math.exp(-(x*x/.02+Math.pow(y+.52,2)/.0025))*.6;t.lerp(lip,lw);
   const e=Math.pow(x/.66,2)+Math.pow((y+.17)/.74,2);if(e>.7)t.lerp(sh,Math.min(.55,(e-.7)*1.1));
   for(const [ex,ey] of eyeC){const d=Math.hypot(x-ex,y-ey);if(d<.27)t.lerp(sh,.18*(1-d/.27))}
  } else t.lerp(sh,.5);
  col[i*3]=t.r;col[i*3+1]=t.g;col[i*3+2]=t.b}
 faceGeo.setAttribute('color',new THREE.BufferAttribute(col,3))}
const face=new THREE.Mesh(faceGeo,skinMat);head.add(face);
head.updateMatrixWorld(true);
const ray=new THREE.Raycaster();
function surf(x,y){const hw=head.getWorldPosition(new THREE.Vector3());ray.set(new THREE.Vector3(x,y+hw.y,4),new THREE.Vector3(0,0,-1));const h=ray.intersectObject(face)[0];return h?{p:h.point.clone().sub(head.getWorldPosition(new THREE.Vector3())),n:h.face.normal.clone()}:{p:new THREE.Vector3(x,y,.8),n:new THREE.Vector3(0,0,1)}}

// hijab: fabric that hugs the head, frames the face, with soft folds
const HA=.6,HB=.71,HC=-.26;
const holeM=(x,y)=>{const n=y>HC?2.6:2.05;return Math.pow(Math.abs(x)/HA,n)+Math.pow(Math.abs(y-HC)/HB,n)};
const hijabShell=(()=>{const g=new THREE.SphereGeometry(1,170,130),p=g.attributes.position;
 const bumpDir=new THREE.Vector3(0,.32,-.95).normalize(),v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);v.set(x,y,z);
   const back=Math.exp(-v.distanceToSquared(bumpDir)/.22)*.16;      // gathered volume at the back
   // follow the face shape so the fabric sits close to the cheeks and jaw
   x*=.92;z*=.9;if(y<0){const k=Math.pow(-y,1.7);x*=1-.2*k;z*=1-.08*k*k}
   const th=.075+(y>.25?.05*(y-.25):0);let sc=1+th+back;
   const ang=Math.atan2(x,z);const away=1-Math.max(0,Math.cos(ang))**3;       // folds away from the face
   sc+=away*(.012*Math.sin(ang*8+y*3.5)+.007*Math.sin(ang*17-y*6));
   if(z>0){const m=holeM(x,y),tuck=1-Math.min(1,Math.max(0,(m-.82)/.3));const e=tuck*tuck*(3-2*tuck);sc-=e*(th+.16+back);sc+=(1-e)*e*.06}
   x*=sc;y*=sc*(y>0?1.03:1);z*=sc;if(z<0)z*=1.06;p.setXYZ(i,x,y,z)}
g.computeVertexNormals();const m=new THREE.Mesh(g,fabric);head.add(m);return m})();
head.updateMatrixWorld(true);
const shellAt=(x,y)=>{const hw=head.getWorldPosition(new THREE.Vector3());ray.set(new THREE.Vector3(x,y+hw.y,4),new THREE.Vector3(0,0,-1));const h=ray.intersectObject(hijabShell)[0];return h?h.point.z-hw.z:.6};
{
 // inner underscarf band across the forehead
 const band=[];for(let i=0;i<=24;i++){const t=i/24,x=(t-.5)*.95,y=HC+HB*.9-Math.abs(t-.5)**2*.7;band.push(new THREE.Vector3(x,y,shellAt(x,y+.06)-.02))}
 head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band),60,.022,8,false),new THREE.MeshPhysicalMaterial({color:0x17140f,roughness:.7,sheen:.6,sheenColor:C('#6e4f2a')})));
 // gold pin with a pearl, where the fabric is pinned under the chin
 const pin=new THREE.Group();const px=.5,py=-.72;pin.position.set(px,py,shellAt(px,py)+.02);pin.lookAt(pin.position.clone().add(new THREE.Vector3(.5,-.1,1)));
 pin.add(new THREE.Mesh(new THREE.TorusGeometry(.06,.016,12,32),goldMat));
 const pr=new THREE.Mesh(new THREE.SphereGeometry(.042,24,16),pearl);pr.position.z=.01;pin.add(pr);head.add(pin);
}

// eyes
const R=.235;const eyes=[],lidsU=[],lidsL=[],glints=[];
const irisTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
 // v (canvas y) = radius from centre outwards
 const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#050302');g.addColorStop(.42,'#050302');g.addColorStop(.46,'#1a0f08');g.addColorStop(.6,'#24160e');g.addColorStop(.82,'#3b2618');g.addColorStop(.93,'#2a160b');g.addColorStop(1,'#120a06');
 x.fillStyle=g;x.fillRect(0,0,256,128);
 for(let i=0;i<220;i++){const u=Math.random()*256;x.strokeStyle=`rgba(${90+Math.random()*50},${55+Math.random()*30},30,${Math.random()*.22})`;x.lineWidth=Math.random()*1.5+.3;x.beginPath();x.moveTo(u,48);x.lineTo(u+Math.random()*6-3,110);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;return t})();
for(const [ex,ey] of eyeC){const s=Math.sign(ex);const sp=surf(ex,ey);
 const eye=new THREE.Group();eye.position.set(ex,ey,sp.p.z-.1);eye.rotation.y=s*.1;eye.scale.set(1.04,1,1);head.add(eye);
 const ball=new THREE.Group();eye.add(ball);
 ball.add(new THREE.Mesh(new THREE.SphereGeometry(R,40,30),new THREE.MeshPhysicalMaterial({color:0xf7f1ea,roughness:.3,sheen:.4})));
 const ig=new THREE.SphereGeometry(R*1.004,48,24,0,Math.PI*2,0,.78);ig.rotateX(Math.PI/2);
 ball.add(new THREE.Mesh(ig,new THREE.MeshPhysicalMaterial({map:irisTex,roughness:.35,emissive:0x1a0c06,emissiveIntensity:.05})));
 const cg=new THREE.SphereGeometry(R*1.03,40,20,0,Math.PI*2,0,.75);cg.rotateX(Math.PI/2);
 ball.add(new THREE.Mesh(cg,new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.05,roughness:0,clearcoat:1,clearcoatRoughness:0,depthWrite:false})));
 const cl=new THREE.Mesh(new THREE.SphereGeometry(.028,16,12),new THREE.MeshBasicMaterial({color:0xffffff}));cl.position.set(R*.32,R*.36,R*.92);ball.add(cl);glints.push(cl);
 const cl2=new THREE.Mesh(new THREE.SphereGeometry(.012,12,8),new THREE.MeshBasicMaterial({color:0xfff3dd}));cl2.position.set(-R*.25,-R*.3,R*.98);ball.add(cl2);glints.push(cl2);
 // lids
 const lu=new THREE.Group();eye.add(lu);const lugeo=new THREE.SphereGeometry(R*1.07,40,20,0,Math.PI*2,0,Math.PI/2);lu.add(new THREE.Mesh(lugeo,lidMat));
 const lash=new THREE.Mesh(new THREE.TorusGeometry(R*1.08,.02,8,48,Math.PI),dark);lash.rotation.x=Math.PI/2;lu.add(lash);
 const wing=new THREE.Mesh(new THREE.ConeGeometry(.022,.13,8),dark);wing.position.set(s*R*1.06,0,R*.18);wing.rotation.z=-s*1.15;wing.rotation.x=-.3;lu.add(wing);
 const ll=new THREE.Group();eye.add(ll);const llgeo=new THREE.SphereGeometry(R*1.05,40,20,0,Math.PI*2,Math.PI/2,Math.PI/2);ll.add(new THREE.Mesh(llgeo,lidMat));
 const lash2=new THREE.Mesh(new THREE.TorusGeometry(R*1.05,.006,6,40,Math.PI),dark);lash2.rotation.x=Math.PI/2;ll.add(lash2);
 eyes.push(ball);lidsU.push(lu);lidsL.push(ll)}

// brows
const brows=[];
for(const s of [-1,1]){const pts=[];for(let i=0;i<=10;i++){const t=i/10,x=s*(.15+t*.33),y=.22+.045*Math.sin(t*Math.PI*.9)-.03*t;const z=.9*Math.sqrt(Math.max(0,1-(x/.92)**2-y*y));const n=new THREE.Vector3(x/.8464,y,z/.81).normalize();pts.push(new THREE.Vector3(x,y,z).add(n.multiplyScalar(.012)))}
 const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.017,8,false);const p=g.attributes.position;
 // taper the tail
 for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i);const t=Math.min(1,Math.abs(v.x)/.5);}
 const pivot=new THREE.Group();const cen=pts[5].clone();pivot.position.copy(cen);const m=new THREE.Mesh(g,dark);m.position.copy(cen).negate();pivot.add(m);head.add(pivot);brows.push({g:pivot,base:cen.clone(),s})}

// freckles
{const fm=new THREE.MeshBasicMaterial({color:0xc06a50,transparent:true,opacity:.42,depthWrite:false});let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<28;i++){const sd=i%2?1:-1;let x,y;if(i<4){x=(rnd()-.5)*.16;y=-.25-rnd()*.07}else{x=sd*(.3+rnd()*.22);y=-.24-rnd()*.14}
  const sp=surf(x,y);const d=new THREE.Mesh(new THREE.CircleGeometry(.004+rnd()*.005,8),fm);d.position.copy(sp.p).add(sp.n.clone().multiplyScalar(.004));d.lookAt(d.position.clone().add(sp.n));head.add(d)}}
// nose
{const sp=surf(0,-.33);const n=new THREE.Mesh(new THREE.SphereGeometry(.06,24,16),new THREE.MeshPhysicalMaterial({color:C('#eea98c'),roughness:.55,sheen:.5,sheenColor:C('#ff9a7a')}));n.scale.set(1.15,.8,.75);n.position.copy(sp.p).add(new THREE.Vector3(0,0,-.022));head.add(n)}

// mouth (dynamic fan mesh so it can smile, open and frown)
const MN=48;const mouthPos=surf(0,-.52);
const mouthGeo=new THREE.BufferGeometry();const mArr=new Float32Array((MN+1)*3);mouthGeo.setAttribute('position',new THREE.BufferAttribute(mArr,3));
const mIdx=[];for(let i=0;i<MN;i++)mIdx.push(0,1+i,1+(i+1)%MN);mouthGeo.setIndex(mIdx);
const mouth=new THREE.Mesh(mouthGeo,new THREE.MeshBasicMaterial({color:0x9c4a42,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
mouth.position.copy(mouthPos.p).add(new THREE.Vector3(0,0,.004));head.add(mouth);
const teethGeo=mouthGeo.clone();teethGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((MN+1)*3),3));
const teeth=new THREE.Mesh(teethGeo,new THREE.MeshStandardMaterial({color:0xfaf4ec,roughness:.4,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}));teeth.position.copy(mouth.position);head.add(teeth);
function shapeMouth(smile,open,frown){
 const w=.07+smile*.035-open*.01,cy=smile*.045-frown*.025,up=.006+open*.025-smile*.003,lo=-.012-open*.1-smile*.028;
 const tA=teethGeo.attributes.position.array;
 for(let k=0;k<2;k++){const a=k?tA:mArr;a[0]=0;a[1]=(up+lo)/2;a[2]=0}
 for(let i=0;i<MN;i++){const t=i/MN*Math.PI*2,c=Math.cos(t),xx=w*c,q=1-c*c;
   let y=Math.sin(t)>=0?cy*Math.abs(c)**1.3+up*q:cy*Math.abs(c)**1.3+lo*q*(1-.25*smile);
   if(Math.sin(t)>=0)y+=-.01*smile*q;
   const z=-xx*xx*1.1;mArr[(i+1)*3]=xx;mArr[(i+1)*3+1]=y;mArr[(i+1)*3+2]=z;
   const tb=Math.max(0,Math.min(.03,open*.05+smile*.008));const yy=Math.sin(t)>=0?y:Math.max(y,cy*Math.abs(c)**1.3+up*q-tb);
   tA[(i+1)*3]=xx*.86;tA[(i+1)*3+1]=Math.sin(t)>=0?y-.003:yy;tA[(i+1)*3+2]=z+.002}
 mouthGeo.attributes.position.needsUpdate=true;teethGeo.attributes.position.needsUpdate=true;teeth.visible=open+smile*.3>.18}

// body: outfit + hijab drape
function lathe(pts,mat,zs,mod){const g=new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),96);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);z*=zs;if(mod){const o=mod(x,y,z);x=o[0];y=o[1];z=o[2]}p.setXYZ(i,x,y,z)}g.computeVertexNormals();const m=new THREE.Mesh(g,mat);body.add(m);return m}
// body with real shoulders: fuzzy sweater underneath, open bomber jacket on top
const BODY=[[.001,.55],[.3,.52],[.42,.4],[.62,.22],[.86,.06],[.97,-.1],[1.0,-.32],[.99,-.8],[.96,-1.6],[.94,-2.6]];
const profR=y=>{for(let i=1;i<BODY.length;i++){const [r0,y0]=BODY[i-1],[r1,y1]=BODY[i];if(y<=y0&&y>=y1)return r0+(r1-r0)*(y0-y)/(y0-y1)}return .94};
const torso=lathe(BODY,outfit,.6);
const coatMat=new THREE.MeshPhysicalMaterial({color:0x0d0d0e,roughness:.9,bumpMap:fuzzTex,bumpScale:.5,sheen:.35,sheenColor:C('#4a4642'),sheenRoughness:.6,side:THREE.DoubleSide});
const jacketMat=coatMat;
const COAT=[[.6,.26],[.84,.1],[1.0,-.08],[1.08,-.32],[1.1,-.8],[1.13,-1.6],[1.18,-2.6]];
const coatR=y=>{for(let i=1;i<COAT.length;i++){const [r0,y0]=COAT[i-1],[r1,y1]=COAT[i];if(y<=y0&&y>=y1)return r0+(r1-r0)*(y0-y)/(y0-y1)}return COAT[0][0]};
const CZ=.64,openA=y=>.34+.16*Math.min(1,Math.max(0,(.2-y)/1.2));
{const g=new THREE.LatheGeometry(COAT.map(([r,y])=>new THREE.Vector2(r,y)),140),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i);let x=p.getX(i),z=p.getZ(i)*CZ;const a=Math.atan2(x,z);const w=.018*Math.sin(a*5+y*1.5)*Math.min(1,Math.max(0,-y*.8));x*=1+w;z*=1+w;p.setX(i,x);p.setZ(i,z)}
 const idx=g.index.array,keep=[];
 for(let i=0;i<idx.length;i+=3){let cx=0,cy=0,cz=0;for(let k=0;k<3;k++){cx+=p.getX(idx[i+k]);cy+=p.getY(idx[i+k]);cz+=p.getZ(idx[i+k])}cx/=3;cy/=3;cz/=3;
   if(cz>0&&Math.abs(Math.atan2(cx,cz))<openA(cy))continue;keep.push(idx[i],idx[i+1],idx[i+2])}
 g.setIndex(keep);g.computeVertexNormals();body.add(new THREE.Mesh(g,coatMat));
 const onCoat=(a,y,lift)=>{const r=coatR(y)+lift;return new THREE.Vector3(r*Math.sin(a),y,r*CZ*Math.cos(a))};
 // notch lapels folded back on both sides
 const lapMat=new THREE.MeshPhysicalMaterial({color:0x111112,roughness:.7,sheen:.5,sheenColor:C('#5e5852'),side:THREE.DoubleSide});
 for(const sd of [-1,1]){const rows=26,cols=6,pos=[],ind=[];
  for(let r=0;r<=rows;r++){const y=.24-r*(1.0/rows);const wid=(y>-.02&&y<.06?.12:.34)*Math.max(0,Math.min(1,(y+.78)/.55));
   for(let c=0;c<=cols;c++){const t=c/cols,a=sd*(openA(y)+t*wid),v=onCoat(a,y,.03+.025*(1-t)+(y>.06?.02:0));pos.push(v.x,v.y,v.z)}}
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=r*(cols+1)+c,b=a+cols+1;ind.push(a,b,a+1,b,b+1,a+1)}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));lg.setIndex(ind);lg.computeVertexNormals();body.add(new THREE.Mesh(lg,lapMat));
  // soft rolled front edge
  const ep=[];for(let y=.24;y>=-2.2;y-=.06)ep.push(onCoat(sd*openA(y),y,.02));body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep),90,.028,8,false),coatMat));
  // double-breasted buttons
  for(const y of [-.95,-1.45]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.025,24),new THREE.MeshPhysicalMaterial({color:0x222225,roughness:.3,clearcoat:1}));const v=onCoat(sd*(openA(y)+.3),y,.02);b.position.copy(v);b.lookAt(v.clone().add(new THREE.Vector3(v.x,0,v.z/CZ)));b.rotateX(Math.PI/2);body.add(b)}
 }
 // collar standing up behind the neck
 const cg=new THREE.LatheGeometry([new THREE.Vector2(.62,.24),new THREE.Vector2(.6,.36),new THREE.Vector2(.55,.44)],80,Math.PI*.5+.5,Math.PI-1.0);
 cg.attributes.position.array.forEach((v,i,a)=>{if(i%3===2)a[i]=v*CZ});cg.computeVertexNormals();cg.rotateY(Math.PI);body.add(new THREE.Mesh(cg,coatMat));
}

const drape=lathe([[.4,1.0],[.46,.72],[.55,.52],[.7,.34],[.88,.15],[1.0,-.02],[1.03,-.12],[1.04,-.24]],fabric,.64,(x,y,z)=>{
  const a=Math.atan2(x,z),front=Math.max(0,Math.cos(a)),hem=-.1-.12*front**2;
  const k=Math.max(0,Math.min(1,(.3-y)/.5)),r=k*(.028*Math.sin(a*7+1)+.012*Math.sin(a*15));x+=x*r;z+=z*r;
  if(y<hem)y=hem;return [x,y,z]});
{// the scarf wrapped around the neck: a thick, soft, slightly uneven roll
 const g=new THREE.TorusGeometry(.62,.15,40,160),p=g.attributes.position,v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=Math.atan2(v.y,v.x);// torus lies in XY; y becomes depth
   const front=Math.max(0,Math.sin(a));const c=new THREE.Vector3(Math.cos(a)*.6,Math.sin(a)*.6,0),d=v.clone().sub(c);
   const tw=Math.atan2(d.z,Math.hypot(d.x,d.y)*Math.sign(d.x*c.x+d.y*c.y||1));const lump=1+.35*front+.16*Math.sin(a*4+1.3)+.08*Math.sin(a*9)+.05*Math.sin(tw*3+a*6);d.multiplyScalar(lump);d.z*=.72+.3*front;v.copy(c.add(d));
   v.z-=front*front*.2+.04*Math.sin(a*3);p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();const cowl=new THREE.Mesh(g,fabric);cowl.rotation.x=-Math.PI/2;cowl.position.set(0,.38,0);cowl.scale.set(1.0,.8,1);body.add(cowl);
 // a second, smaller fold sitting on top of it
 const g2=new THREE.TorusGeometry(.52,.09,20,120,Math.PI*1.1);const f2=new THREE.Mesh(g2,fabric);f2.rotation.set(-Math.PI/2+.5,0,-.5);f2.position.set(-.04,.5,.1);f2.scale.set(1.02,.85,1);body.add(f2);
}


// arms (hidden under the drape at rest)
function arm(s){const sh=new THREE.Group();sh.position.set(s*1.04,-.22,-.02);body.add(sh);
 const up=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.5,8,16),jacketMat);up.position.y=-.34;sh.add(up);
 const el=new THREE.Group();el.position.y=-.7;sh.add(el);
 const fo=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.52,8,16),jacketMat);fo.position.y=-.3;el.add(fo);
 const rib=new THREE.Mesh(new THREE.CylinderGeometry(.165,.16,.12,24,1,true),outfit);rib.position.y=-.6;el.add(rib);
 const hand=new THREE.Group();hand.position.y=-.7;el.add(hand);
 const palm=new THREE.Mesh(new THREE.SphereGeometry(.15,24,16),lidMat);palm.scale.set(.9,1.15,.55);palm.position.y=-.06;hand.add(palm);
 for(let f=0;f<4;f++){const fi=new THREE.Mesh(new THREE.CapsuleGeometry(.032,.1+(f===1||f===2?.03:0),4,8),lidMat);fi.position.set((f-1.5)*.058,-.22,0);hand.add(fi)}
 const th=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.08,4,8),lidMat);th.position.set(-s*.12,-.06,.04);th.rotation.z=s*.9;hand.add(th);
 return {sh,el,hand,fo,s}}
const arms=[arm(-1),arm(1)];



// black sunglasses pushed up on top of the hijab
const shades=new THREE.Group();
{const frameMat=new THREE.MeshPhysicalMaterial({color:0x0b0b0c,roughness:.15,clearcoat:1,clearcoatRoughness:.08});
 const lensMat=new THREE.MeshPhysicalMaterial({color:0x040405,roughness:.25,metalness:0,clearcoat:.6,clearcoatRoughness:.3,envMapIntensity:.25});
 const ez=surf(.33,-.08).p.z+.13;
 const pts=m=>{const q=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);q.push(new THREE.Vector2(.3*Math.sign(c)*Math.abs(c)**.6,(.2*Math.sign(sn)*Math.abs(sn)**.7)*(sn>0?1:.9)+(c*m>0&&sn>0?.025*c*m:0)))}return q};
 for(const m of [-1,1]){const lens=new THREE.Group();lens.position.set(m*.34,0,0);lens.rotation.y=m*.18;
  const outer=new THREE.Shape(pts(m).map(v=>v.clone().multiplyScalar(1.14)));outer.holes.push(new THREE.Path(pts(m).map(v=>v.clone().multiplyScalar(.88))));
  lens.add(new THREE.Mesh(new THREE.ExtrudeGeometry(outer,{depth:.04,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:3,curveSegments:8}),frameMat));
  const l=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts(m).map(v=>v.clone().multiplyScalar(.9)))),lensMat);l.position.z=.02;lens.add(l);
  const tmp=new THREE.Mesh(new THREE.BoxGeometry(.03,.04,.5),frameMat);tmp.position.set(m*.34,.12,-.24);tmp.rotation.y=-m*.15;lens.add(tmp);
  shades.add(lens)}
 shades.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.09,.08,.03),new THREE.Vector3(0,.12,.05),new THREE.Vector3(.09,.08,.03)),12,.02,8),frameMat));
 shades.position.set(0,.86,ez-.42);shades.rotation.x=-1.12;shades.rotation.z=-.06;head.add(shades)}
window.__CX={shx:-.6,shz:.06,elx:-.1,ely:.5,elz:-1.5,fs:.45,hx:1.3};

// props: thought dots, work panel, sparkles
const thought=new THREE.Group();thought.position.set(1.15,2.55,.2);root.add(thought);
const dotMat=new THREE.MeshBasicMaterial({color:0xf3cf7a,transparent:true,opacity:0});
[.05,.07,.1].forEach((r,i)=>{const d=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),dotMat);d.position.set(i*.18,i*.2,0);thought.add(d)});
const panelCv=document.createElement('canvas');panelCv.width=512;panelCv.height=300;const pctx=panelCv.getContext('2d');
const panelTex=new THREE.CanvasTexture(panelCv);panelTex.colorSpace=THREE.SRGBColorSpace;
const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.1),new THREE.MeshBasicMaterial({map:panelTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
panel.position.set(0,-.45,1.75);panel.rotation.x=-.55;root.add(panel);
const codeLines=Array.from({length:40},()=>({i:Math.floor(Math.random()*4),w:.2+Math.random()*.6,c:Math.random()<.3}));
function drawPanel(t){const x=pctx;x.clearRect(0,0,512,300);x.strokeStyle='rgba(243,207,122,.7)';x.lineWidth=3;x.strokeRect(6,6,500,288);
 x.fillStyle='rgba(217,167,74,.08)';x.fillRect(6,6,500,288);x.fillStyle='rgba(243,207,122,.9)';x.font='18px JetBrains Mono, monospace';x.fillText('automate.py',22,34);
 const off=(t*1.2)%1,start=Math.floor(t*1.2);for(let r=0;r<10;r++){const L=codeLines[(start+r)%codeLines.length];const y=60+r*24-off*24;if(y<48)continue;
  x.fillStyle=L.c?'rgba(243,207,122,.85)':'rgba(255,230,190,.45)';x.fillRect(22+L.i*22,y,L.w*360,9)}
 if(Math.floor(t*2)%2){x.fillStyle='#f3cf7a';x.fillRect(22,60+9*24-off*24,10,16)}panelTex.needsUpdate=true}
const spN=60,spGeo=new THREE.BufferGeometry(),spPos=new Float32Array(spN*3),spVel=[];spGeo.setAttribute('position',new THREE.BufferAttribute(spPos,3));
const spMat=new THREE.PointsMaterial({color:0xf3cf7a,size:.07,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
root.add(new THREE.Points(spGeo,spMat));
function burst(){for(let i=0;i<spN;i++){spPos.set([0,1.4,0],i*3);const a=Math.random()*6.28,b=Math.random()*1.2-.2,v=1.5+Math.random()*2.2;spVel[i]=[Math.cos(a)*Math.cos(b)*v,Math.sin(b)*v+1.2,Math.sin(a)*Math.cos(b)*v*.5]}spMat.opacity=1}

// floating dust around her
{const n=70,g=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([(Math.random()-.5)*5,Math.random()*4-1.5,(Math.random()-.5)*3-.8],i*3);g.setAttribute('position',new THREE.BufferAttribute(a,3));
 const pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xf3cf7a,size:.03,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));pts.name='dust';root.add(pts)}

/* ---------- optional: swap in a rigged GLB later ---------- */
// See the notes in CHARACTER-NOTES.md. Not used yet.

/* ---------- animation state ---------- */
const P={yaw:0,pitch:0,roll:0,eyeX:0,eyeY:0,smile:.25,open:0,frown:0,browUp:0,furrow:0,squint:0,blink:0,
  waveR:0,waveL:0,work:0,think:0,cheer:0,hop:0,lean:0,cross:1,up:0,peek:0};
const T={...P};
let baseState='idle',transient=null,transientUntil=0,stateT0=0;
const pointer={x:innerWidth/2,y:innerHeight*.4,last:0};
addEventListener('pointermove',e=>{pointer.x=e.clientX;pointer.y=e.clientY;pointer.last=performance.now()},{passive:true});
let scrollVel=0,lastY=scrollY;addEventListener('scroll',()=>{scrollVel+=(scrollY-lastY);lastY=scrollY},{passive:true});

const SAYS={greeting:'Hi, I\'m Aaima!',excited:'Ooh, good choice!'};
let sayTimer;
function say(text){if(!text||!stage.classList.contains('docked'))return;bubble.textContent=text;bubble.classList.add('show');clearTimeout(sayTimer);sayTimer=setTimeout(()=>bubble.classList.remove('show'),3200)}
const api={
  setSection(state,text,id){baseState=state||'idle';stateT0=performance.now();if(id!=='home')say(text);else bubble.classList.remove('show');if(state==='greeting'||state==='excited')api.react(state,true)},
  react(s,quiet){const now=performance.now();if(transient===s&&now<transientUntil)return;transient=s;transientUntil=now+(s==='greeting'?2800:2000);if(s==='excited')burst();if(!quiet&&SAYS[s])say(SAYS[s])},
  get state(){return transient&&performance.now()<transientUntil?transient:baseState}
};
window.__char=api;
document.addEventListener('pointerover',e=>{if(e.target.closest&&e.target.closest('[data-excite]'))api.react('excited',true)});
canvas.addEventListener('click',()=>api.react('greeting'));

/* ---------- layout: hero centrepiece -> docked companion ---------- */
let SW=0,SH=0,dpr=1;
function layoutStage(){
  const vw=innerWidth,vh=innerHeight,mob=vw<860;
  SH=mob?Math.round(vh*.6):Math.round(Math.min(vh*.9,880));SW=Math.round(Math.min(vw,SH*.82));
  stage.style.width=SW+'px';stage.style.height=SH+'px';document.documentElement.style.setProperty('--heroStage',SH+'px');
  dpr=Math.min(devicePixelRatio||1,mob?1.5:1.75);renderer&&renderer.setPixelRatio(dpr);renderer&&renderer.setSize(SW,SH,false);
  if(camera){camera.aspect=SW/SH;camera.updateProjectionMatrix()}
  const rr=SW*.46,cyR=SH*.46,ring=stage.querySelector('.ring');Object.assign(ring.style,{width:rr*2+'px',height:rr*2+'px',left:(SW/2-rr)+'px',top:(cyR-rr)+'px'});stage.style.setProperty('--clip',`circle(${rr}px at 50% ${cyR}px)`);
  placeStage()}
function placeStage(){
  const vw=innerWidth,vh=innerHeight,mob=vw<860;
  const hx=(vw-SW)/2,hy=mob?56-scrollY:vh-SH; // hero position (mobile scrolls with the page)
  const cw=mob?112:210,cs=cw/SW,cx=vw-cw-(mob?10:Math.max(20,vw*.03)),cy=vh-SH*.92*cs-(mob?12:22);
  const span=mob?SH*.8:vh*.65;let p=Math.min(1,Math.max(0,scrollY/span));p=p*p*(3-2*p);
  const yh=mob?56-scrollY:hy;
  const x=hx+(cx-hx)*p,yy=yh+(cy-yh)*p,s=1+(cs-1)*p;
  stage.style.transform=`translate(${x}px,${yy}px) scale(${s})`;
  stage.style.setProperty('--halo',1-p);
  const docked=p>.985;stage.classList.toggle('docked',docked);
  bubble.style.bottom=(vh-cy+8)+'px';
  if(!docked)bubble.classList.remove('show')}
addEventListener('resize',layoutStage);addEventListener('scroll',placeStage,{passive:true});
layoutStage();

/* ---------- loop ---------- */
const clock=new THREE.Clock();let peekT=5,peekUntil=0,blinkAt=1.5,blinkPh=-1,doubleBlink=false,sacT=0,sac=[0,0],moodT=4,mood=0,lookT=0,lookTarget=0;
const damp=(a,b,l,dt)=>a+(b-a)*(1-Math.exp(-l*dt));
const headW=new THREE.Vector3();
function targets(t,dt){
  const st=api.state;
  // where is the cursor relative to her face on screen?
  head.getWorldPosition(headW);headW.project(camera);const r=canvas.getBoundingClientRect();
  const hx=r.left+(headW.x*.5+.5)*r.width,hy=r.top+(-headW.y*.5+.5)*r.height;
  let dx=(pointer.x-hx)/(innerWidth*.5),dy=(pointer.y-hy)/(innerHeight*.5);dx=Math.max(-1.3,Math.min(1.3,dx));dy=Math.max(-1.2,Math.min(1.2,dy));
  const idle=performance.now()-pointer.last>4000;
  Object.assign(T,{yaw:dx*.42,pitch:dy*.22,roll:-dx*.05,eyeX:dx*.38,eyeY:dy*.3,smile:.32+mood*.3,open:0,frown:0,browUp:0,furrow:0,squint:0,waveR:0,waveL:0,work:0,think:0,cheer:0,hop:0,cross:0,up:0,peek:0});
  T.roll+=.05;
  if(t>peekT){peekT=t+6+Math.random()*6;peekUntil=t+1.4}if(t<peekUntil&&st==='idle')T.peek=1;
  if(idle||st==='look'){ // looking around
    if(t>lookT){lookT=t+1.6+Math.random()*2.2;lookTarget=(Math.random()-.5)*1.6}
    T.yaw=lookTarget*.45;T.eyeX=lookTarget*.6;T.pitch=Math.sin(t*.4)*.06;T.eyeY=-.05}
  if(st==='greeting'){T.frown=0;T.cross=0;T.up=1;T.waveR=1;T.smile=.95;T.open=.35;T.browUp=.7;T.roll=.1;T.squint=.25}
  if(st==='excited'){T.frown=0;T.cross=0;T.up=1;T.cheer=1;T.smile=1;T.open=.55;T.browUp=1;T.squint=.35;T.hop=1}
  if(st==='thinking'){T.peek=1;T.think=1;T.yaw=.18+Math.sin(t*.6)*.04;T.pitch=-.12;T.roll=.12;T.eyeX=.32;T.eyeY=-.4;T.smile=.1;T.furrow=.6;T.browUp=.2}
  if(st==='working'){T.cross=0;T.work=1;T.pitch=.2;T.eyeY=.5;T.eyeX=Math.sin(t*1.7)*.25;T.yaw=dx*.12;T.smile=.18;T.furrow=.25}
  // saccades
  if(t>sacT){sacT=t+.6+Math.random()*2;sac=[(Math.random()-.5)*.12,(Math.random()-.5)*.08]}
  T.eyeX+=sac[0];T.eyeY+=sac[1];
  // occasional mood shifts
  if(t>moodT){moodT=t+4+Math.random()*5;mood=Math.random()<.35?.35:Math.random()<.5?.12:0;if(st==='idle'&&Math.random()<.3){T.browUp=.5}}
  // scroll reaction
  T.eyeY+=Math.max(-.5,Math.min(.5,scrollVel*.01));T.pitch+=Math.max(-.12,Math.min(.12,scrollVel*.002));
}
function loop(){
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  targets(t,dt);scrollVel*=Math.exp(-6*dt);
  for(const k in T){if(k==='blink')continue;P[k]=damp(P[k],T[k],k==='eyeX'||k==='eyeY'?14:k==='waveR'||k==='cheer'||k==='cross'?7:5,dt)}
  // blink
  if(blinkPh<0&&t>blinkAt){blinkPh=0}
  if(blinkPh>=0){blinkPh+=dt/.16;P.blink=Math.sin(Math.min(1,blinkPh)*Math.PI);if(blinkPh>=1){blinkPh=-1;P.blink=0;if(!doubleBlink&&Math.random()<.2){doubleBlink=true;blinkAt=t+.12}else{doubleBlink=false;blinkAt=t+2+Math.random()*3.5}}}
  const br=RM?.3:1,breath=Math.sin(t*1.6);
  // body
  root.position.y=-.2+P.hop*Math.abs(Math.sin(t*7))*.18*br;
  body.scale.set(1+breath*.006,1+breath*.01*br,1+breath*.006);
  body.rotation.y=P.yaw*.25;body.rotation.z=Math.sin(t*.7)*.012*br+P.roll*.2;
  headPivot.rotation.set(P.pitch*.9+Math.sin(t*1.1)*.015*br,P.yaw*.75,P.roll+Math.sin(t*.8)*.02*br,'YXZ');
  head.position.y=1.0+breath*.006;
  // eyes
  for(const b of eyes){b.rotation.y=P.eyeX*.55;b.rotation.x=P.eyeY*.42}
  const lidOpen=-.58+P.eyeY*.15-P.browUp*.2,bl=P.blink;
  lidsU.forEach(l=>{l.rotation.x=lidOpen+(1.5-lidOpen)*Math.max(bl,P.squint*.3)});
  lidsL.forEach(l=>{l.rotation.x=.62-P.squint*.42-bl*.15});
  // brows
  for(const b of brows){b.g.position.y=b.base.y+P.browUp*.06-P.furrow*.025-bl*.015;b.g.rotation.z=b.s*(P.furrow*.18-P.browUp*.06)+(b.s>0?P.think*.12:0)}
  shapeMouth(P.smile,P.open*(.8+.2*Math.sin(t*12)*P.cheer),P.frown);
  // arms
  const [L,Rr]=arms;
  const wv=Math.sin(t*9)*.35;
  const X=window.__CX,cr=P.cross,lc=Math.max(cr,0)*(1-P.waveR*0);
  Rr.sh.rotation.set(cr*(X.shx-.06)-.35*P.waveR-.5*P.work-.3*P.cheer,0,(.1*(1-cr))+cr*X.shz+.95*P.waveR+1.75*P.cheer-.32*P.work);
  Rr.el.rotation.set(cr*X.elx-1.25*P.work,cr*X.ely,cr*X.elz+1.75*P.waveR+wv*P.waveR+1.0*P.cheer);
  Rr.hand.rotation.set(0,0,.2*P.waveR+Math.sin(t*14)*.15*P.cheer);
  L.sh.rotation.set(lc*X.shx-.5*P.work-.3*P.cheer,0,-(.1*(1-lc))-lc*X.shz-1.75*P.cheer+.32*P.work);
  L.el.rotation.set(lc*(X.elx-.08)-1.25*P.work,-lc*X.ely,-lc*X.elz-1.0*P.cheer);
  for(const A of arms){const c=A===Rr?cr:lc;A.fo.scale.y=1+c*X.fs;A.fo.position.y=-.3*(1+c*X.fs);A.hand.position.y=-.7-c*X.fs*.6;A.hand.rotation.x+=c*X.hx;const vis=Math.max(c,P.waveR*(A===Rr?1:0),P.cheer,P.work);A.hand.visible=vis>.25;A.hand.scale.setScalar(Math.min(1,vis*1.4))}
  // sunglasses: on, slid down for a peek, or pushed up onto the hijab
  const typing=P.work*Math.sin(t*16)*.06;Rr.hand.rotation.x=typing;L.hand.rotation.x=-typing;
  // props
  dotMat.opacity=P.think*.95;thought.children.forEach((d,i)=>{d.position.y=i*.2+Math.sin(t*2.5-i*.6)*.05;d.scale.setScalar(.8+.25*Math.sin(t*3-i))});
  panel.material.opacity=P.work*.95;if(P.work>.02)drawPanel(t);panel.position.y=-.45+Math.sin(t*1.3)*.03;
  if(spMat.opacity>0){for(let i=0;i<spN;i++){const v=spVel[i];v[1]-=3*dt;spPos[i*3]+=v[0]*dt;spPos[i*3+1]+=v[1]*dt;spPos[i*3+2]+=v[2]*dt}spGeo.attributes.position.needsUpdate=true;spMat.opacity=Math.max(0,spMat.opacity-dt*.7)}
  const dust=root.getObjectByName('dust');dust.rotation.y=t*.03;
  renderer.render(scene,camera);
}
renderer.setAnimationLoop(()=>{if(!document.hidden)loop()});
loop();finishLoading();
