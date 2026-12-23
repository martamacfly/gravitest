// Tablero de Gravitest en 3D (Three.js). index.html lo carga si el móvil admite WebGL;
// si algo falla, se queda el dibujo 2D. Aquí solo se dibuja: las reglas están en index.html.
import * as T from './vendor/three.module.min.js';

// medidas, en casillas: A media torre, W medio canal, D fondo del canal, LH alto de una planta, MR radio de la canica
const A=.41,W=.165,D=.1,LH=.38,MR=.145,BV=.016,CR=.08,Q=Math.PI/2;

export function create(canvas,api){
  const {COL,colOf,shade,rng,reduce,TURNS}=api;
  const R3=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  R3.setClearColor(0,0);R3.toneMapping=T.NeutralToneMapping;R3.shadowMap.enabled=true;R3.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80);
  const color=c=>new T.Color(c);

  // --- luces y reflejos ---
  const lights=sc=>{const h=new T.HemisphereLight('#ffffff','#a08a78',1.5),s=new T.DirectionalLight('#fff4e0',2.6);s.position.set(-4,8,3.5);sc.add(h,s);return{h,s}};
  const {h:hemi,s:sun}=lights(scene);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=4;sun.shadow.normalBias=.025;sun.shadow.bias=-.0006;
  Object.assign(sun.shadow.camera,{left:-4.4,right:4.4,top:4.4,bottom:-4.4,near:1,far:20});
  function reflections(){
    const e=new T.Scene(),box=(x,y,z,w,h,d,c,k)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:color(c).multiplyScalar(k)}));m.position.set(x,y,z);e.add(m)};
    e.background=color('#8fa6c4');box(0,-6,0,30,1,30,'#6b5a50',1);box(-4,8,3,5,.3,5,'#ffffff',9);box(7,4,-3,.3,5,5,'#cfe4ff',3);box(0,4,9,8,3,.3,'#fff0dc',2);
    const p=new T.PMREMGenerator(R3);scene.environment=p.fromScene(e,.03).texture;scene.environmentIntensity=.45;p.dispose();
  }
  reflections();

  // --- geometría ---
  // une varias geometrías en una sola con color por vértice (una llamada de dibujo por pieza)
  function merge(list){
    const P=[],N=[],C=[];
    for(const {g,c,top} of list){
      const q=g.index?g.toNonIndexed():g,p=q.attributes.position,n=q.attributes.normal,a=color(c),b=top?color(top):a;
      for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const k=n.getY(i)>.95?b:a;C.push(k.r,k.g,k.b)}
      g.dispose();
    }
    const o=new T.BufferGeometry();
    o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));
    return o;
  }
  // levanta un contorno (x = este, y = norte) desde la altura y0 hasta y1, con el canto suavizado
  function lift(shape,y0,y1,bv=BV,seg=14){
    const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,y1-y0-2*bv),bevelEnabled:bv>0,bevelThickness:bv,bevelSize:bv,bevelOffset:-bv,bevelSegments:2,curveSegments:seg});
    g.translate(0,0,bv);g.rotateX(-Q);g.translate(0,y0,0);return g;
  }
  const mk=fn=>{const s=new T.Shape();fn(s);return s};
  const square=(a,r,s=new T.Shape(),ox=0,oy=0)=>{s.moveTo(ox-a+r,oy-a);s.lineTo(ox+a-r,oy-a);s.absarc(ox+a-r,oy-a+r,r,-Q,0);s.lineTo(ox+a,oy+a-r);s.absarc(ox+a-r,oy+a-r,r,0,Q);s.lineTo(ox-a+r,oy+a);s.absarc(ox-a+r,oy+a-r,r,Q,2*Q);s.lineTo(ox-a,oy-a+r);s.absarc(ox-a+r,oy-a+r,r,2*Q,3*Q);return s};
  const holed=(a,r,h)=>{const s=square(a,r),p=new T.Path();p.absarc(0,0,h,0,4*Q,true);s.holes.push(p);return s};
  const strip=()=>mk(s=>{s.moveTo(W,-A);s.lineTo(A-CR,-A);s.absarc(A-CR,-A+CR,CR,-Q,0);s.lineTo(A,A-CR);s.absarc(A-CR,A-CR,CR,0,Q);s.lineTo(W,A)});
  const inner=()=>{const q=A-W;return mk(s=>{s.moveTo(A,A-q);s.lineTo(A,A-CR);s.absarc(A-CR,A-CR,CR,0,Q);s.lineTo(A-q,A);s.absarc(A,A,q,2*Q,3*Q)})};
  const outer=()=>{const q=A+W;return mk(s=>{s.moveTo(-A+CR,-A);s.lineTo(A-CR,-A);s.absarc(A-CR,-A+CR,CR,-Q,0);s.lineTo(A,A-q);s.absarc(A,A,q,3*Q,2*Q,true);s.lineTo(-A+CR,A);s.absarc(-A+CR,A-CR,CR,Q,2*Q);s.lineTo(-A,-A+CR);s.absarc(-A+CR,-A+CR,CR,2*Q,3*Q)})};
  // esquina de un cruce; con r, el centro es un hueco redondo de ese radio
  const corner=r=>mk(s=>{const u=r?Math.sqrt(r*r-W*W):W;s.moveTo(u,W);s.lineTo(A,W);s.lineTo(A,A-CR);s.absarc(A-CR,A-CR,CR,0,Q);s.lineTo(W,A);s.lineTo(W,u);if(r)s.absarc(0,0,r,Math.atan2(u,W),Math.atan2(W,u),true)});
  // canal que entra por el norte y acaba en un hueco redondo en el centro
  const notch=r=>mk(s=>{const u=Math.sqrt(r*r-W*W);s.moveTo(W,A);s.lineTo(W,u);s.absarc(0,0,r,Math.atan2(u,W),Math.atan2(u,-W),true);s.lineTo(-W,A);s.lineTo(-A+CR,A);s.absarc(-A+CR,A-CR,CR,Q,2*Q);s.lineTo(-A,-A+CR);s.absarc(-A+CR,-A+CR,CR,2*Q,3*Q);s.lineTo(A-CR,-A);s.absarc(A-CR,-A+CR,CR,-Q,0);s.lineTo(A,A-CR);s.absarc(A-CR,A-CR,CR,0,Q)});
  const turn=(g,k)=>g.rotateY(k*Q);
  const slab=(r,y0,y1)=>new T.CylinderGeometry(r,r,y1-y0,36).translate(0,(y0+y1)/2,0);
  const arrow=(y,z)=>lift(mk(s=>{s.moveTo(0,.085);s.lineTo(.1,-.06);s.lineTo(-.1,-.06)}),y,y+.012,0).translate(0,0,z);

  const pieceMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:0});
  const geos=new Map();
  function pieceGeo(kind,h,fixed){
    const key=kind+h+(fixed?'f':'');if(geos.has(key))return geos.get(key);
    const col=kind==='start'?COL.start:kind==='goal'?COL.goal:colOf(kind,h),H=h*LH,F=H-D,L=[],floor=shade(col,-.44),lid=shade(col,.12);
    const add=(g,c,top)=>L.push({g,c,top});
    if(kind==='t'){
      // el agujero baja de verdad hasta el túnel, que sale por el sur a altura 1
      const y1=LH-D,y2=y1+.32;
      add(lift(square(A,CR),0,y1),col,shade(col,-.5));
      add(turn(lift(notch(.2),y1,y2),2),shade(col,-.06));
      add(lift(holed(A,CR,.19),y2,F),col,floor);
      add(lift(notch(.19),F,H),col,lid);
      add(arrow(H,.27),'#ffffff');
    }else{
      for(let k=0;k<h;k++)add(lift(square(A,CR),k*LH,k===h-1?F:(k+1)*LH),col,floor);
      if(kind==='s')for(const k of[0,2])add(turn(lift(strip(),F,H),k),col,lid);
      if(kind==='c'){add(lift(inner(),F,H),col,lid);add(lift(outer(),F,H),col,lid)}
      if(kind==='x')for(let k=0;k<4;k++)add(turn(lift(corner(),F,H),k),col,lid);
      if(kind==='f'){for(let k=0;k<4;k++)add(turn(lift(corner(.3),F,H),k),col,lid);add(slab(.27,F,F+.006),shade(col,-.5));add(slab(.17,F,F+.012),shade(col,-.68));add(arrow(F+.004,-.32),'#ffffff')}
      if(kind==='start'){add(lift(notch(.24),F,H),col,lid);add(slab(.18,F,F+.006),shade(col,-.6));add(arrow(F+.004,-.31),'#ffffff')}
      if(kind==='goal'){for(let k=0;k<4;k++)add(turn(lift(corner(.31),F,H),k),col,lid);add(slab(.28,F,F+.006),'#ffc928');add(slab(.21,F,F+.012),'#ffffff');add(slab(.155,F,F+.018),shade(col,-.55))}
    }
    // puntitos de altura en las cuatro caras, para leerlos desde cualquier lado
    for(let q=0;q<4;q++)for(let k=0;k<h;k++)add(turn(new T.CircleGeometry(.036,14).translate((k-(h-1)/2)*.13,.135,A+.003),q),'#ffffff');
    if(fixed)for(const u of[-1,1])for(const v of[-1,1])add(new T.SphereGeometry(.042,12,8).scale(1,.6,1).translate(u*.325,H,v*.325),'#c9d0dc');
    const g=merge(L);geos.set(key,g);return g;
  }

  // --- rocas ---
  const rockMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true});
  const glowMat=new T.MeshBasicMaterial({vertexColors:true});
  const gemMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.12,flatShading:true,emissive:'#5a5a88',emissiveIntensity:.45});
  function stone(r,seed,sx=1,sy=.8,sz=1){
    const g=new T.IcosahedronGeometry(r,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.sin(Math.round(x*90)*12.99+Math.round(y*90)*78.2+Math.round(z*90)*37.7+seed*5.1)*43758.5,f=.86+.26*(k-Math.floor(k));p.setXYZ(i,x*f*sx,y*f*sy,z*f*sz)}
    g.computeVertexNormals();return g;
  }
  const crystal=(h,r)=>merge([{g:new T.CylinderGeometry(r,r*.75,h*.7,6).translate(0,h*.35,0),c:'#fff'},{g:new T.ConeGeometry(r,h*.3,6).translate(0,h*.85,0),c:'#fff'}]);
  const gemAt=(h,c,x,y,z,tx,tz)=>({g:crystal(h,h*.17).rotateX(tx).rotateZ(tz).translate(x,y,z),c});
  function rockObj(w,v){
    const Th=api.themes[w-1],G=new T.Group(),mesh=(l,m)=>{const o=new T.Mesh(merge(l),m);o.castShadow=o.receiveShadow=true;G.add(o)};
    const l=[{g:stone(.36,v).translate(0,.2,0),c:Th.rock[1]},{g:stone(.17,v+3).translate(.24,.08,.2),c:Th.rock[0]}];
    if(Th.cap)l.push({g:stone(.27,v+7,1.12,.5,1.12).translate(-.01,.41,-.01),c:Th.cap});
    if(Th.lava){l.length=0;for(let k=0;k<5;k++)l.push({g:stone(.19+.03*(k%2),v+k).translate(Math.cos(k*1.257+v)*.2,.15,Math.sin(k*1.257+v)*.2),c:Th.rock[k%2]});l.push({g:stone(.19,v+9).translate(0,.36,0),c:Th.rock[1]});mesh([{g:new T.IcosahedronGeometry(.27,1).translate(0,.18,0),c:'#ff7a1f'}],glowMat)}
    mesh(l,rockMat);
    if(Th.gem)mesh([gemAt(.55,'#58e0ff',-.08,.32,0,0,.2),gemAt(.42,'#d58bff',.14,.28,.06,.2,-.45),gemAt(.34,'#7df0c8',.02,.3,.2,.7,0)],gemMat);
    G.rotation.y=v*1.7;return G;
  }

  // --- tablero de cada mundo ---
  const ground=new T.Mesh(new T.PlaneGeometry(14,14).rotateX(-Q),new T.ShadowMaterial({opacity:.28}));ground.position.y=-.36;ground.receiveShadow=true;scene.add(ground);
  let board=null,boardW=0;
  function texture(c0,Th,seed){
    const S=512,k=document.createElement('canvas');k.width=k.height=S;const c=k.getContext('2d'),R=rng(seed);
    c.fillStyle=c0;c.fillRect(0,0,S,S);
    if(Th.stone){for(let i=0;i<900;i++){c.fillStyle=R()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';c.beginPath();c.arc(R()*S,R()*S,1+R()*7,0,7);c.fill()}
      c.strokeStyle='rgba(0,0,0,.22)';for(let i=0;i<16;i++){let x=R()*S,y=R()*S;c.beginPath();c.moveTo(x,y);for(let q=0;q<4;q++){x+=(R()-.5)*70;y+=(R()-.5)*70;c.lineTo(x,y)}c.stroke()}}
    else for(let i=0;i<70;i++){const y=R()*S,a=R()*7;c.strokeStyle=R()<.35?'rgba(255,255,255,.12)':Th.grain;c.lineWidth=.8+R()*2.6;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(S*.33,y+a,S*.66,y-a,S,y);c.stroke()}
    const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.19,.19);t.offset.set(.5,.5);t.anisotropy=4;return t;
  }
  function buildBoard(w){
    if(board){scene.remove(board);board.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.map){o.material.map.dispose();o.material.dispose()}}})}
    board=new T.Group();boardW=w;const Th=api.themes[w-1],R=rng(w*77);
    const put=(g,m,cast)=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=!!cast;board.add(o);return o};
    const mat=(c,s)=>new T.MeshStandardMaterial({map:texture(c,Th,s),roughness:Th.stone?.85:.6});
    const top=square(2.64,.14);for(let y=0;y<5;y++)for(let x=0;x<5;x++)top.holes.push(square(.452,.1,new T.Path(),x-2,y-2));
    put(lift(top,-.02,.065,.014,5),mat(Th.top[0],1),true);
    put(lift(square(2.64,.14),-.3,0,0,5),mat(shade(Th.well,.05),2));
    const fr=square(2.88,.26);fr.holes.push(square(2.62,.12,new T.Path()));put(lift(fr,-.35,.17,.035,8),mat(Th.frame[0],3),true);
    if(Th.lava){const s=square(2.63,.12);s.holes.push(square(2.56,.1,new T.Path()));put(lift(s,.05,.085,0,5),new T.MeshBasicMaterial({color:'#ff8a2a'}))}
    // adornos sobre el marco, repartidos por los cuatro lados
    const soft=[],gems=[],glow=[],N=[0,30,26,34,18,14][w];
    for(let i=0;i<N;i++){
      const side=i%4,t=(R()*2-1)*2.7,e=2.76+R()*.05,x=side===0?t:side===2?-t:side===1?e:-e,z=side===0?e:side===2?-e:side===1?t:-t,y=.165,at=(g,c)=>({g:g.translate(x,y,z),c});
      if(w===1){if(i%3){for(let k=-1;k<=1;k++)soft.push(at(new T.ConeGeometry(.022,.14+R()*.1,4).translate(0,.07,0).rotateZ(k*.4).translate(-k*.03,0,k*.02),shade('#5bb83c',k*.12)))}
        else{const c=['#ffffff','#ff8fc0','#ffe25c'][(i/3|0)%3];for(let k=0;k<5;k++)soft.push(at(new T.SphereGeometry(.036,8,6).scale(1,.5,1).translate(Math.cos(k*1.257)*.045,.03,Math.sin(k*1.257)*.045),c));soft.push(at(new T.SphereGeometry(.03,8,6).translate(0,.045,0),c==='#ffe25c'?'#ff9a3c':'#ffc928'))}}
      if(w===2){soft.push(at(new T.SphereGeometry(.1+R()*.05,10,8).scale(1.3,.45,1),R()<.5?'#5da548':'#3f8a45'));
        if(i%3===0){const k=.8+R()*.5;soft.push(at(new T.CylinderGeometry(.025*k,.034*k,.15*k,8).translate(0,.09*k,0),'#fff1dc'),at(new T.SphereGeometry(.085*k,14,8,0,7,0,Q).scale(1,.85,1).translate(0,.14*k,0),'#e2403a'));for(const [p,q] of[[.04,.03],[-.045,.02],[0,-.05]])soft.push(at(new T.SphereGeometry(.015*k,6,5).translate(p*k,.2*k,q*k),'#ffffff'))}}
      if(w===3)soft.push(at(new T.SphereGeometry(.13+R()*.07,12,8).scale(side%2?1:1.9,.42,side%2?1.9:1),'#f6f9ff'));
      if(w===4)gems.push(at(crystal(.3+R()*.34,.065+R()*.03).rotateZ((R()-.5)*.7).rotateX((R()-.5)*.7),['#58e0ff','#d58bff','#7df0c8'][i%3]));
      if(w===5){soft.push(at(stone(.11+R()*.05,i),Th.rock[i%2]));if(i%2)glow.push(at(new T.SphereGeometry(.05,10,6).scale(1.6,.3,1.6).translate(.12,0,.02),'#ff7a1f'))}
    }
    if(soft.length)put(merge(soft),new T.MeshStandardMaterial({vertexColors:true,roughness:.75}),true);
    if(gems.length)put(merge(gems),gemMat,true);
    if(glow.length)put(merge(glow),glowMat);
    hemi.color.set(['#ffffff','#f2ffe8','#eaf0ff','#d9c8ff','#ffd2bd'][w-1]);
    scene.add(board);
  }

  // --- marcas de casilla: aro (pista, destino) y relleno (libre, fallo) ---
  const marks=[];{
    const rg=square(.485,.13);rg.holes.push(square(.44,.1,new T.Path()));const G1=lift(rg,.07,.09,0,6),G2=lift(square(.43,.1),.004,.008,0,6);
    for(let i=0;i<25;i++){const mm=g=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));m.position.set(i%5-2,0,(i/5|0)-2);m.visible=false;scene.add(m);return m};marks.push([mm(G1),mm(G2)])}
  }
  const mark=(m,c,o)=>{m.visible=true;m.material.color.set(c);m.material.opacity=o};
  const halo=new T.Mesh(new T.RingGeometry(.29,.33,40).rotateX(-Q),new T.MeshBasicMaterial({color:'#ffe98a',transparent:true,depthWrite:false}));scene.add(halo);

  // --- piezas vivas: una malla por cada casilla ocupada ---
  const live=new Map();
  function obj(c,s,x,y){
    let o=live.get(c);
    if(!o){
      if(c.k==='rock')o=rockObj(s.LV.w,x*3+y*5);
      else{o=new T.Mesh(pieceGeo(c.k==='p'?c.t:c.k,c.h||3,c.fixed),pieceMat);o.castShadow=o.receiveShadow=true;o.rotation.y=-(c.k==='start'?s.LV.start.dir:c.r||0)*Q}
      scene.add(o);live.set(c,o);
    }
    o.userData.seen=true;return o;
  }

  // --- canica ---
  const ball=new T.Mesh(new T.SphereGeometry(MR,32,24),new T.MeshPhysicalMaterial({roughness:.18,clearcoat:1,clearcoatRoughness:.05,transparent:true,envMapIntensity:1.6}));ball.castShadow=true;scene.add(ball);
  const fc=document.createElement('canvas');fc.width=fc.height=256;const fx=fc.getContext('2d'),ftex=new T.CanvasTexture(fc);ftex.colorSpace=T.SRGBColorSpace;
  const face=new T.Sprite(new T.SpriteMaterial({map:ftex,transparent:true,depthWrite:false,toneMapped:false}));face.center.set(.5,.36);scene.add(face);
  let skin=null,faceKey='',last=null;
  function skinTexture(id){
    const k=document.createElement('canvas');k.width=512;k.height=256;const c=k.getContext('2d'),R=rng(9),P={rojo:['#ff8a99','#ff5c72','#d8354c'],menta:['#a5f0d2','#58d6aa','#2aa982'],dorada:['#ffe68a','#ffc62e','#d99400'],galaxia:['#5b45c4','#2c1e78','#160d45']}[id]||['#f4f9ff','#c4dcff','#7fa6e8'];
    if(id==='arcoiris')api.RAIN.forEach((q,i)=>{c.fillStyle=q;c.fillRect(0,i*256/6,512,44)});
    else{c.fillStyle=P[1];c.fillRect(0,0,512,256);c.lineCap='round';
      // vetas: así se ve rodar
      for(let i=0;i<9;i++){c.strokeStyle=P[i%2?0:2];c.lineWidth=12+R()*18;const y=R()*256;c.beginPath();for(let x=-20;x<=540;x+=20)c.lineTo(x,y+Math.sin(x/512*4*Q+i)*46);c.stroke()}
      if(id==='galaxia'){c.fillStyle='#fff';for(let i=0;i<110;i++){c.beginPath();c.arc(R()*512,R()*256,.8+R()*2.4,0,7);c.fill()}}}
    const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;return t;
  }
  // altura real a la que está el centro de la canica cuando el juego dice «altura h»
  const floorY=h=>h>=1?h*LH-D:h>=0?h*(LH-D):h*1.6;
  const ballY=h=>floorY(h)+MR;
  const trail=[],ttex=new Map();
  for(let i=0;i<12;i++){const p=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));p.visible=false;scene.add(p);trail.push(p)}
  function trailTex(kind,n){
    const key=kind+n;if(ttex.has(key))return ttex.get(key);
    const k=document.createElement('canvas');k.width=k.height=64;const c=k.getContext('2d');
    if(kind)api.trailMark(c,kind,32,34,24,n);else{const g=c.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}
    const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;ttex.set(key,t);return t;
  }
  let push=0;const roll=new T.Quaternion(),ax=new T.Vector3();
  function marble(s,dt){
    const M=s.M,id=s.worn.skin||'';
    if(skin!==id){skin=id;if(ball.material.map)ball.material.map.dispose();ball.material.map=skinTexture(id);ball.material.metalness=id==='dorada'?.45:0;ball.material.needsUpdate=true}
    // al caer entre dos torres se adelanta un poco, para no rozar la de atrás
    push+=((M.falling?.075:0)-push)*Math.min(1,dt*22);
    const x=M.x-2.5+(M.dx||0)*push,z=M.y-2.5+(M.dy||0)*push,y=ballY(M.h)+(s.hop||0)*LH;
    if(last){ax.set(z-last.z,0,-(x-last.x));const d=ax.length();if(d>1e-4&&d<1){roll.setFromAxisAngle(ax.normalize(),d/MR);ball.quaternion.premultiply(roll)}}
    last={x,z};ball.position.set(x,y,z);
    const e=s.squash||0;ball.scale.set(1+.3*e,1-.28*e,1+.3*e);ball.position.y-=MR*.28*e;
    const al=M.inside?1:M.alpha??1;ball.visible=al>.02;ball.material.opacity=al;ball.castShadow=al>.5;
    // la cara mira siempre a la cámara y se inclina hacia donde va
    const ca=Math.cos(view.az),sa=Math.sin(view.az),dx=Math.round(((M.dx||0)*ca-(M.dy||0)*sa)*4)/4,dy=Math.round(((M.dx||0)*sa+(M.dy||0)*ca)*4)/4;
    const key=[dx,dy,M.mood,JSON.stringify(s.worn)].join();
    if(key!==faceKey){faceKey=key;fx.clearRect(0,0,256,256);api.drawFace(fx,128,164,56,{dx,dy,mood:M.mood,alpha:1});ftex.needsUpdate=true}
    const v=ax.copy(cam.position).sub(ball.position).normalize();face.position.copy(ball.position).addScaledVector(v,MR*1.03);face.scale.setScalar(256/56*MR*.97);face.visible=ball.visible&&!(M.inside&&M.h<2.9&&s.M.h>1.05);face.material.opacity=al;
    const tr=M.trail||[],kind=s.worn.trail||'';
    trail.forEach((p,i)=>{const q=tr[i];p.visible=!!q&&!q.inside&&al>.5;if(!p.visible)return;const f=(i+1)/tr.length;p.position.set(q.x-2.5,ballY(q.h),q.y-2.5);p.material.map=trailTex(kind,kind?(q.n||0)%30:0);p.material.opacity=f*(kind?.95:.4);p.scale.setScalar(MR*(kind?.9+1.1*f:.8+1.1*f))});
  }

  // --- cámara ---
  const HOME={az:.13,el:1.04},view={...HOME,zoom:1},want={...HOME,zoom:1};
  const cur={t:new T.Vector3(),d:14},tv=new T.Vector3(),dirv=new T.Vector3();let VW=1,VH=1,first=true,followK=0;
  const place=(t,d,az,el)=>{dirv.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));cam.position.copy(t).addScaledVector(dirv,d);cam.lookAt(t);cam.updateMatrixWorld()};
  // distancia y centro con los que cabe todo el tablero desde ese ángulo
  function fit(az,el,LV,out){
    const P=[];for(const x of[-2.98,2.98])for(const z of[-2.98,2.98]){P.push([x,-.35,z],[x,.2,z]);P.push([x*.82,.95,z*.82])}
    P.push([LV.start.x-2,2.15,LV.start.y-2]);
    const t=new T.Vector3(0,.2,0),up=new T.Vector3();let d=13;
    for(let i=0;i<7;i++){
      place(t,d,az,el);let x0=9,x1=-9,y0=9,y1=-9;
      for(const p of P){tv.set(...p).project(cam);x0=Math.min(x0,tv.x);x1=Math.max(x1,tv.x);y0=Math.min(y0,tv.y);y1=Math.max(y1,tv.y)}
      const hh=d*Math.tan(cam.fov*Math.PI/360);up.setFromMatrixColumn(cam.matrixWorld,1);t.addScaledVector(up,(y0+y1)/2*hh);up.setFromMatrixColumn(cam.matrixWorld,0);t.addScaledVector(up,(x0+x1)/2*hh*cam.aspect);
      d*=Math.max((x1-x0)/1.95,(y1-y0)/1.95)*.7+.3;
    }
    out.t=t;out.d=d;return out;
  }
  const F={};
  function camera(s,dt){
    const fol=s.follow&&!reduce;followK+=((fol?1:0)-followK)*Math.min(1,dt*(fol?2.6:3));if(followK<.001)followK=0;
    if(fol&&s.M.done&&s.M.mood==='happy')want.az+=dt*.55;      // en la meta, la cámara da una vuelta lenta
    const k=first||reduce?1:Math.min(1,dt*12);
    view.az+=(want.az-view.az)*k;view.el+=(want.el-view.el)*k;view.zoom+=(want.zoom-view.zoom)*k;
    fit(view.az,view.el,s.LV,F);
    const el=view.el+(Math.min(view.el,.86)-view.el)*followK;
    let d=F.d/view.zoom;d+=(Math.min(d,F.d*.52)-d)*followK;
    tv.copy(ball.position);tv.y=Math.max(.1,tv.y);const goal=dirv.clone().copy(F.t).lerp(tv,followK);
    const j=first?1:Math.min(1,dt*(followK>.02?7:12));cur.t.lerp(goal,j);cur.d+=(d-cur.d)*j;first=false;
    place(cur.t,cur.d,view.az,el);
  }

  // --- tocar: rayo desde el dedo ---
  const ray=new T.Raycaster(),ndc=new T.Vector2(),box=new T.Box3(),hitP=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),-.05);
  const aim=(px,py)=>{ndc.set(px/VW*2-1,1-py/VH*2);ray.setFromCamera(ndc,cam)};
  function base(px,py){aim(px,py);if(!ray.ray.intersectPlane(plane,hitP))return null;const x=Math.floor(hitP.x+2.5),y=Math.floor(hitP.z+2.5);return x>=0&&y>=0&&x<5&&y<5?{x,y}:null}
  function pick(px,py,grid){
    const b=base(px,py);let hit=null,best=1e9;
    for(let y=0;y<5;y++)for(let x=0;x<5;x++){const c=grid[y][x];if(!c||c.k==='rock')continue;
      box.min.set(x-2-A,0,y-2-A);box.max.set(x-2+A,(c.h||3)*LH,y-2+A);
      if(ray.ray.intersectBox(box,hitP)){const d=hitP.distanceTo(ray.ray.origin);if(d<best){best=d;hit={x,y}}}}
    return hit?{hit,base:b}:b?{hit:b,base:b}:null;
  }
  const project=(x,y,h,up=0)=>{tv.set(x-2.5,floorY(h)+up,y-2.5).project(cam);return[(tv.x+1)/2*VW,(1-tv.y)/2*VH]};

  let t0=0;
  function render(s){
    const now=s.now,dt=Math.min(.1,Math.max(0,(now-t0)/1000));t0=now;
    if(boardW!==s.LV.w){for(const o of live.values())scene.remove(o);live.clear();buildBoard(s.LV.w)}
    for(const o of live.values())o.userData.seen=false;
    const pose=(c,x,y,X,Z,Y)=>{
      const o=obj(c,s,x,y);let up=Y;
      if(c.fx){const t=(now-c.fx.t0)/(c.fx.k==='drop'?320:220);
        if(t>=1||reduce)c.fx=null;else up+=c.fx.k==='drop'?(t<.7?(1-t/.7)**2*1.1:Math.sin((t-.7)/.3*Math.PI)*.07):Math.sin(Math.max(0,t)*Math.PI)*.22}
      o.position.set(X,up,Z);
      if(c.k==='p'){ // gira siempre en el sentido de las agujas del reloj
        const m=TURNS[c.t]*Q;let d=(-c.r*Q-o.rotation.y)%m;if(d>.001)d-=m;if(d<-m+.001)d=0;
        if(Math.abs(d)<.004||reduce)o.rotation.y+=d;else o.rotation.y+=d*Math.min(1,dt*16)}
      return o};
    for(let y=0;y<5;y++)for(let x=0;x<5;x++){
      const c=s.grid[y][x],i=y*5+x,[ring,fill]=marks[i];ring.visible=fill.visible=false;
      if(c)pose(c,x,y,x-2,y-2,0);
      else if(s.sel!==null){mark(ring,'#ffffff',.35+.45*s.pulse);mark(fill,'#ffffff',.1+.2*s.pulse)}
      const is=q=>q&&q.x===x&&q.y===y;
      if(is(s.hintCell))mark(ring,'#a45bff',1);
      if(is(s.failCell)){mark(ring,'#ff3b2e',1);mark(fill,'#ff3b2e',.5)}
      if(s.drag&&is(s.drag.to)){mark(ring,s.drag.ok?'#a45bff':'#ff3b2e',1);if(!c)mark(fill,'#a45bff',.45)}
    }
    if(s.drag){aim(s.drag.px,s.drag.py);if(ray.ray.intersectPlane(plane,hitP)){const X=T.MathUtils.clamp(hitP.x,-4,4),Z=T.MathUtils.clamp(hitP.z,-4,4);pose(s.drag.c,0,0,X,Z,.32)}else pose(s.drag.c,0,0,0,0,.32)}
    for(const [c,o] of live)if(!o.userData.seen){scene.remove(o);live.delete(c)}
    const f=now/1500%1,g=s.LV.goal;halo.visible=!reduce;halo.position.set(g.x-2,g.h*LH+.012,g.y-2);halo.scale.setScalar(.9+.6*f);halo.material.opacity=(1-f)*.85;
    marble(s,dt);camera(s,dt);
    R3.render(scene,cam);
  }

  // --- dibujos de la bandeja: la misma pieza en 3D, fotografiada ---
  const iconS=new T.Scene(),iconC=new T.PerspectiveCamera(20,68/82,.1,30);lights(iconS);iconS.environment=scene.environment;iconS.environmentIntensity=.45;
  function icon(ctx,t,h,w,hh){
    const m=new T.Mesh(pieceGeo(t,h,false),pieceMat);iconS.add(m);
    iconC.aspect=w/hh;iconC.position.set(.9,3.9,3.25);iconC.lookAt(0,.42,0);iconC.updateProjectionMatrix();
    R3.setViewport(0,0,w,hh);R3.setScissor(0,0,w,hh);R3.setScissorTest(true);R3.clear();R3.render(iconS,iconC);R3.setScissorTest(false);R3.setViewport(0,0,VW,VH);
    const p=R3.getPixelRatio(),pw=Math.floor(w*p),ph=Math.floor(hh*p);ctx.drawImage(canvas,0,canvas.height-ph,pw,ph,0,0,w,hh);iconS.remove(m);
  }
  return{render,pick,base,project,icon,
    restore(){reflections();iconS.environment=scene.environment},
    resize(w,h){VW=w;VH=h;R3.setPixelRatio(Math.min(2,window.devicePixelRatio||1));R3.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();first=true},
    cell:()=>{const a=project(2,2.5,0),b=project(3,2.5,0);return Math.hypot(a[0]-b[0],a[1]-b[1])},
    orbit(dx,dy){want.az-=dx*.0085;want.el=T.MathUtils.clamp(want.el+dy*.007,.42,1.5)},
    zoom(k){want.zoom=T.MathUtils.clamp(want.zoom*k,.8,2.4)},
    home(){const n=Math.round((want.az-HOME.az)/(4*Q));want.az=HOME.az+n*4*Q;want.el=HOME.el;want.zoom=1},
    moved(){const a=Math.abs(want.az-HOME.az)%(4*Q);return Math.min(a,4*Q-a)>.06||Math.abs(want.el-HOME.el)>.06||Math.abs(want.zoom-1)>.04}};
}
