/* Original, self-contained geometric AI Core. No CDN, paid service or external
   model required. The same geometry and shader are used for the still poster. */
(() => {
  'use strict';
  const TAU = Math.PI*2;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const identity = () => [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  const mul = (a,b) => {
    const out = new Array(16).fill(0);
    for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];
    return out;
  };
  const trs = (x,y,z) => { const m=identity(); m[12]=x;m[13]=y;m[14]=z;return m; };
  const scale = (x,y=x,z=x) => {const m=identity();m[0]=x;m[5]=y;m[10]=z;return m;};
  const rx = a => {let c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];};
  const ry = a => {let c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];};
  const rz = a => {let c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];};
  const compose = (...ms) => ms.reduce(mul,identity());
  const perspective = (fov,aspect,n=.1,f=30) => {const q=1/Math.tan(fov/2);return [q/aspect,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];};
  const transform = (m,p) => [0,1,2,3].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]*(p[3]??1));
  const unit = a => {let n=Math.hypot(...a);return a.map(v=>v/n);};
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const mid=(a,b)=>unit(a.map((v,i)=>(v+b[i])/2));
  const vertex = (out,p,n)=>out.push(...p,...n);
  function icosphere(level) {
    const p=(1+Math.sqrt(5))/2;
    const vertices=[[-1,p,0],[1,p,0],[-1,-p,0],[1,-p,0],[0,-1,p],[0,1,p],[0,-1,-p],[0,1,-p],[p,0,-1],[p,0,1],[-p,0,-1],[-p,0,1]].map(unit);
    const indices=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    let faces=indices.map(f=>f.map(i=>vertices[i]));
    for(let l=0;l<level;l++)faces=faces.flatMap(([a,b,c])=>{let d=mid(a,b),e=mid(b,c),f=mid(c,a);return [[a,d,f],[b,e,d],[c,f,e],[d,e,f]];});
    const triangles=[],wire=[],edges=new Set();
    for(let [a,b,c] of faces){
      let n=unit(cross(sub(b,a),sub(c,a)));
      if(n.reduce((s,v,i)=>s+v*a[i],0)<0)n=n.map(x=>-x);
      for(let v of [a,b,c])vertex(triangles,v,n);
      for(let [v,w] of [[a,b],[b,c],[c,a]]){
        let key=[v,w].map(x=>x.map(y=>y.toFixed(5)).join(',')).sort().join('|');
        if(edges.has(key))continue;
        edges.add(key);vertex(wire,v,v);vertex(wire,w,w);
      }
    }
    return {triangles,wire};
  }
  function torus(R,r,segments,tube,from=0,to=TAU){
    const a=[];
    const v=(u,w)=>{const c=Math.cos(w),s=Math.sin(w);return [[(R+r*c)*Math.cos(u),(R+r*c)*Math.sin(u),r*s],[c*Math.cos(u),c*Math.sin(u),s]];};
    for(let i=0;i<segments;i++)for(let j=0;j<tube;j++){
      const u=from+(to-from)*i/segments, U=from+(to-from)*(i+1)/segments, w=TAU*j/tube,W=TAU*(j+1)/tube;
      const [p,q,r,s]=[v(u,w),v(U,w),v(U,W),v(u,W)];for(let x of [p,q,r,p,r,s])vertex(a,x[0],x[1]);
    }
    return a;
  }
  function box(){
    const a=[];
    const faces=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
    for(const [n,u,v] of faces){const pt=(a,b)=>n.map((x,i)=>x*.5+u[i]*a*.5+v[i]*b*.5);for(const p of [pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,-1),pt(1,1),pt(-1,1)])vertex(a,p,n);}
    return a;
  }
  function makeGeometry(){
    const sphere=icosphere(2),small=icosphere(0),data={sphere:{v:sphere.triangles,mode:'TRIANGLES'},wire:{v:sphere.wire,mode:'LINES'},octa:{v:small.triangles,mode:'TRIANGLES'},box:{v:box(),mode:'TRIANGLES'}};
    data.ring1={v:torus(1.32,.067,96,9),mode:'TRIANGLES'};
    data.ring1glow={v:torus(1.38,.014,96,6),mode:'TRIANGLES'};
    data.ring2={v:torus(1.59,.043,96,8),mode:'TRIANGLES'};
    data.ring2arc={v:torus(1.63,.016,34,6,.16,1.56),mode:'TRIANGLES'};
    data.ring3={v:torus(1.82,.019,100,6),mode:'TRIANGLES'};
    data.smallRing={v:torus(.175,.044,48,9),mode:'TRIANGLES'};
    data.smallRingGlow={v:torus(.219,.011,48,6),mode:'TRIANGLES'};
    let seed=7881;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const points=[];for(let i=0;i<170;i++){const angle=TAU*random(),y=random()*2-1,r=1.45+random()*1.03,h=Math.sqrt(1-y*y);let n=[h*Math.cos(angle),y,h*Math.sin(angle)];vertex(points,n.map(v=>v*r),n);}
    data.points={v:points,mode:'POINTS'};
    return data;
  }
  const shaderVS=`
    attribute vec3 a_position;
    attribute vec3 a_normal;
    uniform mat4 u_model;
    uniform mat4 u_vp;
    uniform float u_pointSize;
    varying vec3 v_world;
    varying vec3 v_normal;
    varying vec3 v_local;
    void main(){
      vec4 w=u_model*vec4(a_position,1.);
      v_world=w.xyz;
      v_local=a_position;
      v_normal=normalize(mat3(u_model)*a_normal);
      gl_Position=u_vp*w;
      gl_PointSize=u_pointSize;
    }`;
  const shaderFS=`
    precision mediump float;
    uniform vec3 u_base;
    uniform vec3 u_accent;
    uniform float u_emit;
    uniform float u_alpha;
    uniform float u_unlit;
    uniform float u_points;
    uniform float u_pattern;
    varying vec3 v_world;
    varying vec3 v_normal;
    varying vec3 v_local;
    void main(){
      vec3 N=normalize(v_normal), V=normalize(vec3(0.,0.,6.55)-v_world);
      vec3 L=normalize(vec3(-.5,.8,1.)), L2=normalize(vec3(.9,-.25,.25));
      float diffuse=max(0.,dot(N,L));
      float side=max(0.,dot(N,L2));
      float spec=pow(max(0.,dot(N,normalize(L+V))),32.);
      float rim=pow(max(0.,1.-abs(dot(N,V))),2.6);
      vec3 lit=u_base*(.23+.73*diffuse+.17*side)+vec3(.82,.95,1.)*spec*.72+u_accent*(.24*rim+.19*side+u_emit);
      // Narrow, flowing energy bands follow the actual 3D surface.
      float flow=exp(-12.*abs(sin(10.*v_local.y+3.*sin(v_local.x*4.)+v_local.z*3.)));
      float glow=exp(-5.*abs(sin(10.*v_local.y+3.*sin(v_local.x*4.)+v_local.z*3.)));
      lit+=u_pattern*u_accent*(.045+.18*glow+.27*flow);
      vec3 c=mix(lit,u_accent*(.72+u_emit*.28),u_unlit);
      float alpha=u_alpha;
      if(u_points>.5){float d=length(gl_PointCoord-.5);alpha*=1.-smoothstep(.1,.5,d);}
      gl_FragColor=vec4(clamp(c,0.,1.),alpha);
    }`;
  const modules=[
    {title:'AI workflow automation',anchor:'service-automation',color:[.27,.94,.82],type:'box'},
    {title:'RAG & AI assistants',anchor:'service-rag',color:[.42,.64,1],type:'octa'},
    {title:'Full-stack AI applications',anchor:'service-fullstack',color:[.73,.62,1],type:'box'},
    {title:'API & systems integration',anchor:'service-api',color:[1,.75,.43],type:'smallRing'}
  ];
  const project=(vp,pos)=>{let p=transform(vp,pos);return {x:(p[0]/p[3]+1)/2,y:(1-p[1]/p[3])/2,z:p[2]/p[3]};};
  function buildFrame(t,yaw,pitch,active,aspect){
    const vp=compose(perspective(Math.PI*.25,aspect),trs(0,0,-6.55));
    const global=compose(rx(pitch+.06),ry(yaw-.12));
    const draws=[],labels=[];
    const cyan=[.20,.97,.92], ice=[.32,.75,1.];
    const add=(id,m,b,a,e=0,alpha=1,unlit=0)=>draws.push({id,m,b,a,e,alpha,unlit});
    const dark=[.038,.13,.19], steel=[.20,.30,.37];
    const core=compose(global,ry(t*.16),rx(.13),scale(1.02));
    add('sphere',core,[.045,.19,.26],cyan,.015);
    // The glowing wire mesh follows the faceted spherical shell.
    add('wire',compose(core,scale(1.004)),cyan,cyan,.7,.39,1);
    const ringA=compose(global,rz(-.42+t*.10),rx(.87),ry(.1));
    add('ring1',ringA,steel,cyan,.016);
    add('ring1glow',ringA,cyan,cyan,1);
    const ringB=compose(global,rz(1.06-t*.13),rx(-.86),ry(.4));
    add('ring2',ringB,[.13,.21,.31],ice,.018);
    for(let i=0;i<3;i++)add('ring2arc',compose(ringB,rz(i*TAU/3)),ice,ice,.85);
    const ringC=compose(global,rz(.32+t*.065),rx(.16),ry(.86));
    add('ring3',ringC,[.08,.23,.27],cyan,.14);
    for(let i=0;i<4;i++){
      const a=i*TAU/4+t*.16;const node=compose(ringA,rz(a),trs(1.32,0,0),scale(.16,.34,.105));
      add('box',node,[.18,.27,.31],cyan,.05);
      add('box',compose(node,trs(.08,0,.53),scale(.68,.58,.06)),cyan,cyan,.87);
    }
    for(let i=0;i<modules.length;i++){
      const spec=modules[i],theta=.33+i*TAU/4+t*.18;
      const p=[2.02*Math.cos(theta),2.02*Math.sin(theta),.44*Math.sin(theta+.65)];
      const world=transform(global,p).slice(0,3);
      const on=i===active;
      const s=on?1.22:1;
      const pose=compose(global,trs(...p),ry(t*.42+i*.8),rx(.4+i*.3));
      if(spec.type==='box'){
        const size=i===2?[.49,.34,.37]:[.40,.40,.40];
        add('box',compose(pose,scale(...size.map(v=>v*s))),[.08,.16,.21],spec.color,on?.39:.10);
        // Inset illuminated panel and contrasting side edge.
        add('box',compose(pose,trs(0,0,size[2]*s*.509),scale(size[0]*s*.72,size[1]*s*.70,.021)),spec.color,spec.color,on?.9:.44);
        add('box',compose(pose,trs(size[0]*s*.509,0,0),scale(.016,size[1]*s*.70,size[2]*s*.66)),spec.color,spec.color,.30);
      }else if(spec.type==='octa'){
        add('octa',compose(pose,scale(.24*s)),spec.color,spec.color,on?.65:.21);
      }else{
        add('smallRing',compose(pose,scale(s)),[.23,.16,.11],spec.color,on?.37:.12);
        add('smallRingGlow',compose(pose,scale(s)),spec.color,spec.color,.95);
        add('octa',compose(pose,scale(.073*s)),spec.color,spec.color,.65);
      }
      labels.push({...project(vp,world),index:i});
    }
    add('points',compose(global,ry(-t*.065)),cyan,[.30,.78,.88],.5,.58,1);
    return {vp,draws,labels};
  }
  function pick(labels,x,y,width,height){
    let best=-1,distance=Infinity;
    const radius=Math.max(23,Math.min(40,width*.066));
    for(const p of labels){
      const d=Math.hypot((p.x-x)*width,(p.y-y)*height);
      if(p.z<1&&p.z>-1&&d<radius&&d<distance){best=p.index;distance=d;}
    }
    return best;
  }
  function createRenderer(gl){
    function sh(type,source){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(msg||'Shader compilation failed');}
      return shader;
    }
    let v=sh(gl.VERTEX_SHADER,shaderVS), f=sh(gl.FRAGMENT_SHADER,shaderFS), program=gl.createProgram();
    gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Program linking failed');
    gl.useProgram(program);
    const geometry=makeGeometry();
    for(const m of Object.values(geometry)){
      m.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.STATIC_DRAW);m.count=m.v.length/6;
    }
    const loc={};for(const id of ['model','vp','base','accent','emit','alpha','unlit','points','pointSize','pattern'])loc[id]=gl.getUniformLocation(program,'u_'+id);
    const position=gl.getAttribLocation(program,'a_position'),normal=gl.getAttribLocation(program,'a_normal');
    gl.enableVertexAttribArray(position);gl.enableVertexAttribArray(normal);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);gl.disable(gl.CULL_FACE);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Core graphics initialization failed');
    return (frame,w,h,dpr)=>{
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(loc.vp,false,new Float32Array(frame.vp));gl.uniform1f(loc.pointSize,Math.max(1.4,2*dpr));
      // Opaque solids first, then the wire and particles, with occlusion.
      const commands=[...frame.draws.filter(d=>d.alpha===1),...frame.draws.filter(d=>d.alpha!==1)];
      for(const d of commands){
        const m=geometry[d.id];gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
        gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
        gl.uniformMatrix4fv(loc.model,false,new Float32Array(d.m));gl.uniform3fv(loc.base,d.b);gl.uniform3fv(loc.accent,d.a);
        gl.uniform1f(loc.emit,d.e);gl.uniform1f(loc.alpha,d.alpha);gl.uniform1f(loc.unlit,d.unlit);gl.uniform1f(loc.points,m.mode==='POINTS'?1:0);gl.uniform1f(loc.pattern,d.id==='sphere'?1:0);
        gl.depthMask(d.alpha===1);gl.drawArrays(gl[m.mode],0,m.count);
      }
      gl.depthMask(true);
    };
  }
  // Expose the pure scene and shader data only in Node for deterministic tests
  // and the offline render of the matching static illustration.
  if(typeof module==='object'&&module.exports){module.exports={makeGeometry,buildFrame,pick,shaderVS,shaderFS,mul,transform,perspective};return;}
  if(typeof document==='undefined')return;
  // The original project infographic is visible even without JavaScript.
  // A native dialog lets visitors inspect it at full size without leaving the page.
  const imageLink=document.querySelector('#storefront-image-open'),
    imageThumb=document.querySelector('#storefront-image'),
    imageDialog=document.querySelector('#storefront-image-dialog'),
    imageFull=document.querySelector('#storefront-image-full'),
    imageClose=document.querySelector('#storefront-image-close');
  if(imageLink&&imageThumb&&imageDialog&&imageFull&&imageClose&&typeof imageDialog.showModal==='function'){
    imageLink.setAttribute('aria-haspopup','dialog');
    imageLink.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      if(!imageFull.firstElementChild){
        const copy=imageThumb.cloneNode(false);copy.removeAttribute('id');copy.removeAttribute('loading');
        imageFull.appendChild(copy);
      }
      if(!imageDialog.open)imageDialog.showModal();
    });
    imageClose.addEventListener('click',()=>imageDialog.close());
    imageDialog.addEventListener('click',event=>{if(event.target===imageDialog)imageDialog.close();});
    imageDialog.addEventListener('close',()=>imageLink.focus({preventScroll:true}));
  }

})();
