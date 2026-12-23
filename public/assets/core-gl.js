/* The Core as a ray-marched artifact: liquid metal, glass shell and inner light.
   One fragment shader, no library, no textures, no network. moving-core.js owns
   the loop, docking and morph timing; this file only draws what it is given.
   When anything here fails, draw() returns false and the 2D Core takes over. */
(function () {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Shape order matches moving-core: idle, automation, RAG, full-stack, API.
  const accents=[[.45,.96,.86],[.36,1,.79],[.34,.70,1],[.72,.55,1],[1,.70,.36]];
  const second=[[.62,.45,1],[.14,.62,.86],[.40,.38,1],[1,.44,.82],[1,.36,.42]];
  // Resting view of each form, [yaw, pitch] in radians.
  const views=[[.35,.28],[.30,.42],[.62,.40],[.72,.52],[-.10,.30]];
  const levels=[{scale:1,steps:84},{scale:.82,steps:68},{scale:.66,steps:56},{scale:.52,steps:46}];
  // Coarse pointers: fewer pixels, fewer steps and no glass shell.
  const lightLevels=[{scale:1,steps:52},{scale:.84,steps:44},{scale:.7,steps:36}];

  // Decide the quality level from recent frame intervals (milliseconds).
  function nextQuality(level,samples,count=levels.length){
    if(samples.length<18)return level;
    const sorted=[...samples].sort((a,b)=>a-b),median=sorted[sorted.length>>1];
    // Still under about 14 frames a second at the lightest level: use the 2D Core.
    if(median>70&&level===count-1)return -1;
    return median>46?Math.min(count-1,level+1):level;
  }
  // Column-major rotation: yaw about Y, then pitch about X (object to view).
  // Its transpose takes view rays into object space.
  function viewMatrix(yaw,pitch){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    return [cy,sx*sy,-cx*sy, 0,cx,sx, sy,-sx*cy,cx*cy];
  }
  function pose(shape,prev,blend,yaw,pitch,time){
    const a=views[prev]||views[0],b=views[shape]||views[0],mix=i=>a[i]+(b[i]-a[i])*blend;
    // Slow sway keeps each silhouette readable; the pointer and arrows add to it.
    return [mix(0)+yaw*1.5+Math.sin(time*.45)*.42,mix(1)+pitch*1.25+Math.sin(time*.31)*.09];
  }

  const vertexSource='attribute vec2 a_p;void main(){gl_Position=vec4(a_p,0.,1.);}';
  const fragmentSource=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform mat3 u_rot;
uniform float u_time,u_shape,u_prev,u_blend,u_steps,u_compact,u_lite;
uniform vec3 u_accent,u_accent2;

mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sdTorus(vec3 p,float R,float r){return length(vec2(length(p.xz)-R,p.y))-r;}
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdSeg(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 pick(vec2 a,vec2 b){return a.x<b.x?a:b;}

// x: distance, y: material (0 liquid metal, 1 light, 2 dark alloy)
vec2 shapeSeed(vec3 p){
  float t=u_time,thin=1.+u_compact*1.6+u_lite*.55;
  vec3 q=p;q.xz*=spin(t*.22);
  float ripple=sin(4.1*q.x+t*1.3)*sin(4.3*q.y-t*1.1)*sin(3.7*q.z+t*.9)*smoothstep(.04,.3,abs(dot(q,normalize(vec3(.38,.88,.28)))));
  float body=length(q)-.82-.09*ripple*(1.-u_compact*.6)-.016*(1.-u_compact)*sin(11.*q.y+5.*sin(3.*q.x+t));
  vec3 n=normalize(vec3(.38,.88,.28));
  float cut=dot(q,n);
  body=-smin(-body*.82,abs(cut)-.085,.15);
  vec2 d=vec2(body,0.);
  d=pick(d,vec2(length(q)-.60-.025*sin(t*2.2),1.));
  vec3 a=p;a.xy*=spin(.55+t*.17);a.yz*=spin(1.12);
  d=pick(d,vec2(sdTorus(a,1.13,.022*thin),0.));
  vec3 b=p;b.xy*=spin(-.82-t*.11);b.yz*=spin(.55+t*.09);
  d=pick(d,vec2(sdTorus(b,1.28,.011*thin),1.));
  float an=t*.7;
  d=pick(d,vec2(length(a-vec3(cos(an),0.,sin(an))*1.13)-.065,1.));
  return d;
}
// Automation: a living knot that swallows work and passes it on in turn.
vec2 shapeAutomation(vec3 p){
  float t=u_time;
  vec3 q=p.xzy;q.xz*=spin(t*.2);
  float a=atan(q.z,q.x);
  vec2 k=vec2(length(q.xz)-.80,q.y);k*=spin(a*1.5+t*.55);
  k.x=abs(k.x)-.34;
  float swell=pow(.5+.5*sin(a*3.-t*3.4),4.);
  float rib=(1.-u_compact)*.02*sin(a*30.-t*5.);
  float tube=length(k)-.125-.075*swell-rib;
  vec2 d=vec2(tube*.62,0.);
  d=pick(d,vec2((length(k-vec2(.0,.0))-.045-.05*u_compact-.14*pow(swell,3.))*.62,1.));
  // Fine cilia ring that counter-turns around the organism.
  vec2 w=vec2(length(q.xz)-1.28,q.y-.11*sin(a*9.+t*2.));
  d=pick(d,vec2(length(w)-.014-.012*u_compact,3.));
  float core=length(p)-.27-.045*sin(t*3.4)-.035*sin(8.*p.x+t)*sin(8.*p.y)*sin(8.*p.z-t);
  d=pick(d,vec2(core,1.));
  // Three pods handing the work round.
  vec3 o=q;o.xz*=spin(-t*.9);
  float j=6.2831853/3.,oa=mod(atan(o.z,o.x)+j*.5,j)-j*.5,orad=length(o.xz);
  d=pick(d,vec2(length(vec3(orad*cos(oa)-.43,o.y,orad*sin(oa)))-.085,2.));
  return d;
}
// Retrieval: a porous neural seed; a query sweeps through it as a shell of light.
vec2 shapeRetrieval(vec3 p){
  float t=u_time;
  vec3 q=p;q.xz*=spin(t*.2);q.xy*=spin(sin(t*.23)*.3);
  float r=length(q),f=5.6-u_compact*1.6;
  float gyroid=abs(dot(sin(q*f),cos(q.zxy*f)))/f-.026-.018*u_compact;
  float shell=max(r-1.14,.60-r);
  vec2 d=vec2(max(gyroid,shell)*.72,0.);
  float wave=.3+.95*fract(t*.42);
  d=pick(d,vec2(max(gyroid-.016,abs(r-wave)-.05)*.72,1.));
  d=pick(d,vec2(r-.30-.04*sin(t*2.6),1.));
  vec3 a=abs(q);
  d=pick(d,vec2(sdSeg(a,vec3(0.),vec3(.78),.018+u_compact*.02),3.));
  d=pick(d,vec2(length(a-vec3(.80))-.075-.03*u_compact,1.));
  vec3 s=q;s.xy*=spin(1.1);
  d=pick(d,vec2(sdTorus(s,1.30,.008+u_compact*.01),3.));
  return d;
}
float sdHex(vec3 p,float r,float h){vec3 q=abs(p);return max(q.y-h,max(q.x*.866+q.z*.5,q.z)-r);}
// Full-stack: three levitating strata turning against each other on a helix.
vec2 shapeStack(vec3 p){
  float t=u_time;
  vec3 q=p;vec2 d=vec2(1e3,0.);
  for(int i=0;i<3;i++){
    float fi=float(i)-1.;
    vec3 l=q-vec3(0.,fi*(.62+.05*sin(t*1.4)),0.);
    l.xz*=spin(t*(i==1?-.5:.34)+fi*.5);
    float size_=i==1?.98:.72;
    float plate=max(sdHex(l,size_,.085),-sdHex(l,size_-.24,.3));
    d=pick(d,vec2(plate-.012,i==1?2.:0.));
    d=pick(d,vec2(max(sdHex(l,size_-.17,.022),-sdHex(l,size_-.215,.1))-.006-.008*u_compact,1.));
    d=pick(d,vec2(sdHex(l,.17+.03*fi,.06),i==1?1.:0.));
  }
  // Twin helical spine carrying data between the layers.
  float a=atan(q.z,q.x),rad=length(q.xz),turn=a-q.y*4.6+t*1.7;
  float strand=length(vec2(rad-.40,(mod(turn+1.5707963,3.1415927)-1.5707963)*.2))-.026-.02*u_compact;
  d=pick(d,vec2(max(strand*.6,abs(q.y)-1.05),3.));
  float f=fract(t*.5);
  d=pick(d,vec2(length(q-vec3(0.,mix(-1.15,1.15,f),0.))-.11,1.));
  d=pick(d,vec2(sdSeg(q,vec3(0.,-1.12,0.),vec3(0.,1.12,0.),.012),3.));
  return d;
}
// Integration: two organisms reaching into each other until they fuse.
vec2 shapeLink(vec3 p){
  float t=u_time;
  vec3 q=p;q.xy*=spin(.14*sin(t*.7)-.12);
  float side=q.x<0.?-1.:1.;
  float reach=.05*sin(t*1.5);
  vec3 e=vec3(abs(q.x)-reach,q.y,q.z);
  e.yz*=spin(side*t*.42);
  // A hollow bulb with five claws curving toward the partner.
  float bulb=max(length(e-vec3(.98,0.,0.))-.44,-(length(e-vec3(.72,0.,0.))-.36));
  float k=6.2831853/5.,an=mod(atan(e.z,e.y)+k*.5,k)-k*.5,rr=length(e.yz);
  vec3 c=vec3(e.x,rr*cos(an),rr*sin(an));
  float u=clamp((.95-c.x)/.75,0.,1.);
  float claw=length(vec2(c.y-(.40+.24*sin(u*3.14159)-.24*u*u),c.z))-.085*(1.-u*.82);
  claw=max(claw*.75,max(c.x-.98,.2-c.x));
  vec2 d=vec2(smin(bulb,claw,.12),side<0.?0.:2.);
  d=pick(d,vec2(length(e-vec3(.86,0.,0.))-.17,1.));
  d=pick(d,vec2(sdTorus((e-vec3(1.2,0.,0.)).yxz,.36,.017+u_compact*.02),1.));
  // Braided plasma joining them.
  float tw=atan(q.z,q.y)+q.x*5.-t*2.6,br=length(q.yz),m=mod(tw,2.0943951)-1.0471976;
  float wide=.05+.15*(1.-clamp(abs(q.x)/.72,0.,1.));
  float braid=length(vec2(br*cos(m)-wide,br*sin(m)))-.024-.016*u_compact;
  d=pick(d,vec2(max(braid*.6,abs(q.x)-.76),3.));
  d=pick(d,vec2(length(q)-.14-.06*pow(.5+.5*sin(t*3.),3.),1.));
  return d;
}
vec2 shape(float k,vec3 p){
  if(k<.5)return shapeSeed(p);
  if(k<1.5)return shapeAutomation(p);
  if(k<2.5)return shapeRetrieval(p);
  if(k<3.5)return shapeStack(p);
  return shapeLink(p);
}
vec2 map(vec3 p){
  vec2 d=shape(u_shape,p);
  if(u_blend<.999){
    vec2 o=shape(u_prev,p);
    float wave=sin(u_blend*3.14159265);
    d=vec2(mix(o.x,d.x,u_blend)-.035*wave*(.5+.5*sin(12.*p.y+9.*p.x)),u_blend>.5?d.y:o.y);
  }
  return d;
}
vec3 film(float x){return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.64)));}
// Procedural studio the metal reflects, fixed to the viewer.
vec3 env(vec3 r){
  vec3 c=mix(vec3(.010,.016,.035),vec3(.05,.085,.16),smoothstep(-.6,.9,r.y));
  c+=vec3(.95,.98,1.)*(1.-smoothstep(.0,.10,abs(r.y-.62)))*smoothstep(-.3,.5,r.z+r.x*.4)*.66;
  c+=u_accent*(1.-smoothstep(.0,.055,abs(r.y+.18+.14*r.x)))*.75;
  c+=u_accent2*pow(max(0.,dot(r,normalize(vec3(.95,-.1,-.25)))),5.)*1.05;
  c+=u_accent*pow(max(0.,dot(r,normalize(vec3(-.9,.15,.3)))),7.)*.8;
  c+=vec3(1.)*pow(max(0.,dot(r,normalize(vec3(-.45,.72,.55)))),60.)*1.5;
  float az=atan(r.x,r.z);
  c+=vec3(.5,.7,1.)*smoothstep(.96,1.,cos(az*9.))*(1.-smoothstep(.0,.55,abs(r.y)))*.22;
  return c;
}

void main(){
  float half_=min(u_res.x,u_res.y)*.5;
  vec2 uv=(gl_FragCoord.xy-u_res*.5)/half_;
  float radius=length(uv);
  if(radius>1.){gl_FragColor=vec4(0.);return;}
  float px=1.1/half_*.38*(1.+u_lite*.9);
  vec3 ro=vec3(0.,0.,4.7+.055*sin(u_time*1.25)),rd=normalize(vec3(uv*.368,-1.));
  float b=dot(ro,rd),h=b*b-dot(ro,ro)+1.52*1.52;
  vec3 col=vec3(0.);float alpha=0.;
  // Inner energy: light gathered around the centre of the artifact.
  float miss=length(ro-rd*b);
  float aura=exp(-miss*miss*3.2)*.34+exp(-miss*miss*14.)*.22;
  float glow=0.,near=1e3,nearT=0.,hit=0.,mat=0.,t=0.,end=0.,stage=0.,occ=1.;
  mat3 inv=u_rot;
  vec3 oo=ro*inv,od=rd*inv;
  vec3 p=vec3(0.),n=vec3(0.);
  if(h>0.){
    h=sqrt(h);t=-b-h;end=-b+h;
    // One loop marches, then samples the normal and occlusion. Keeping a single
    // call to map() lets drivers build this shader several times faster.
    for(int i=0;i<102;i++){
      vec3 k=vec3(0.);
      if(stage>.5&&stage<4.5)k=stage<1.5?vec3(1.,-1.,-1.):stage<2.5?vec3(-1.,-1.,1.):stage<3.5?vec3(-1.,1.,-1.):vec3(1.);
      vec3 at=stage<.5?oo+od*t:stage<4.5?p+k*.0022:p+n*.13;
      vec2 d=map(at);
      if(stage<.5){
        if(float(i)>=u_steps)break;
        if(d.x<.0016){hit=1.;mat=d.y;p=at;stage=1.;continue;}
        float ratio=d.x/t;
        if(ratio<near){near=ratio;nearT=d.y;}
        float step_=max(d.x*.86,.0035);
        glow+=(d.y>.5&&d.y<1.5?1.:.12)*exp(-d.x*17.)*min(step_,.12);
        t+=step_;
        if(t>end)break;
      }else if(stage<4.5){
        n+=k*d.x;stage+=1.;
        if(stage>4.5)n=normalize(n);
      }else{occ=clamp(d.x/.13,0.,1.);break;}
    }
  }
  if(hit>.5){
    vec3 N=inv*n;
    vec3 V=-rd;
    float ndv=clamp(dot(N,V),0.,1.),fres=pow(1.-ndv,3.);
    float ao=occ*.6+.4;
    vec3 R=reflect(rd,N);
    vec3 iris=film(ndv*1.25+.22*sin(p.y*3.1+u_time*.35)+.12*p.x+.08);
    if(mat<.5){
      col=env(R)*mix(mix(vec3(.9),iris*1.45,.46),u_accent*1.35,.24)*ao;
      col+=iris*(.055+.55*fres)*ao+u_accent*fres*.62;
      float vein=smoothstep(.965,1.,sin(14.*p.y+3.5*sin(p.x*4.+p.z*3.)+u_time*.8));
      float pulse=pow(.5+.5*sin(length(p)*7.+atan(p.z,p.x)*2.-u_time*2.3),4.);
      col+=u_accent*vein*(.10+.75*pulse)*(1.-u_compact*.6);
    }else if(mat>2.5){
      // Quiet filaments: light travels along them.
      float run=.5+.5*sin(length(p)*11.-u_time*4.);
      col=u_accent*(.34+.55*run*run)+u_accent2*fres*.5;
    }else if(mat<1.5){
      col=mix(u_accent,vec3(.93,1.,1.),.22+.55*ndv*ndv)*(1.+.14*sin(u_time*3.+p.y*7.));
      col+=u_accent2*fres*.6;
      // Fewer pixels on phones: a soft limb keeps light edges from stepping.
      col*=1.-u_lite*.6*(1.-smoothstep(0.,.55,ndv));
    }else{
      col=env(R)*.42*ao+vec3(.012,.022,.045)+u_accent*fres*.75+iris*fres*.3;
      col+=u_accent*(1.-smoothstep(.0,.16,abs(sin(9.*p.x+3.*sin(5.*p.y))+sin(8.*p.z))))*pow(.5+.5*sin(length(p)*8.-u_time*2.6),6.)*.55;
      vec3 g=abs(fract(p*5.)-.5);
      col+=u_accent*smoothstep(.47,.5,max(g.x,g.z))*.20*step(.6,abs(n.y));
    }
    col=col/(1.+col*.34);
    alpha=1.;
  }else if(near<px){
    float cover=1.-near/px;
    vec3 edge=nearT>.5&&nearT<1.5?u_accent:mix(u_accent,vec3(.55,.66,.9),.5)*.7;
    col=edge*cover;alpha=cover;
  }
  vec3 light=u_accent*(glow*1.25+aura*(hit>.5?.14:.55))+u_accent2*aura*(hit>.5?0.:.20);
  // Glass shell with a fine graticule, seen front and back.
  float gh=b*b-dot(ro,ro)+1.43*1.43;
  if(gh>0.&&u_compact<.5&&u_lite<.5){
    // The silhouette fades over a few pixels instead of stair-stepping.
    float smooth_=smoothstep(0.,5./half_*.38*3.6,1.43-miss);
    gh=sqrt(gh);
    for(int side=0;side<2;side++){
      float gt=-b+(side==0?-gh:gh);
      if(side==1&&hit>.5)break;
      if(side==0&&hit>.5&&t<gt)break;
      vec3 N=(ro+rd*gt)/1.43;
      float ndv=abs(dot(N,rd));
      float rim=pow(1.-ndv,4.);
      vec3 q=N*inv;
      q.xz*=spin(u_time*.07);
      float lat=(1.-smoothstep(.0,.022,abs(q.y-.34)))+(1.-smoothstep(.0,.016,abs(q.y+.52)));
      float az=atan(q.z,q.x);
      float dash=lat*step(.35,fract(az*7.639))*.5;
      float arc=(1.-smoothstep(.0,.014,abs(q.x*.7+q.y*.2+q.z*.68)))*smoothstep(-.2,.7,q.y)*.45;
      vec3 sheen=film(ndv*1.9+q.y*.3)*.55+u_accent*.55;
      float w=side==0?1.:.38;
      light+=smooth_*w*(sheen*rim*.85+mix(u_accent,vec3(1.),.3)*(dash+arc)*(.22+.5*(1.-ndv)));
      if(side==0){
        vec3 R=reflect(rd,N);
        light+=smooth_*vec3(.9,.96,1.)*pow(max(0.,dot(R,normalize(vec3(-.45,.72,.55)))),90.)*.7;
        light+=smooth_*vec3(.6,.75,1.)*(1.-smoothstep(.0,.07,abs(R.y-.66)))*rim*1.2;
      }
    }
  }
  col+=light;
  float fade=1.-smoothstep(.80,1.,radius);
  alpha=max(alpha,clamp(max(col.r,max(col.g,col.b)),0.,1.));
  if(hit<.5)col*=fade,alpha*=fade;
  gl_FragColor=vec4(min(col,vec3(alpha)),alpha);
}`;

  // The first program knows only the resting form, so it is ready far sooner.
  const seedSource=fragmentSource.slice(0,fragmentSource.indexOf('// Automation:'))+
    'vec2 map(vec3 p){return shapeSeed(p);}\n'+fragmentSource.slice(fragmentSource.indexOf('vec3 film('));

  const api={accents,views,levels,lightLevels,seedSource,nextQuality,viewMatrix,pose,vertexSource,fragmentSource};
  if(typeof module==='object'&&module.exports){module.exports=api;return;}

  // Browser: owns its own canvas, because a canvas keeps its first context type.
  function create({host,before,coarse,onState}){
    const canvas=document.createElement('canvas');
    canvas.className='core-gl';canvas.setAttribute('aria-hidden','true');
    const tiers=coarse?lightLevels:levels;
    let gl=null,parallel=null,active=null,ready=false,dead=false,level=0,samples=[],lastDraw=0,poll=0,generation=0;
    const stats={draws:0,renderer:'',level:()=>level,full:()=>!!active&&active.full};
    function set(state){host.dataset.engine=state;}
    function fail(reason){
      ready=false;dead=true;set('2d');host.dataset.glReason=reason;
      clearTimeout(poll);onState();
    }
    const idle=f=>window.requestIdleCallback?window.requestIdleCallback(f,{timeout:900}):setTimeout(f,120);
    // Never ask for the link result while the driver is still busy, if it can tell us.
    function build(source,full){
      const mine=generation;
      try{
        const program=gl.createProgram();
        const shader=(type,text)=>{const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(program,s);return s;};
        const fragment=(shader(gl.VERTEX_SHADER,vertexSource),shader(gl.FRAGMENT_SHADER,source));
        gl.linkProgram(program);
        // Send the work now: without this it waits in the queue until the status
        // question, which then blocks for the whole compile.
        gl.flush?.();
        const finish=()=>{
          if(dead||mine!==generation||gl.isContextLost())return;
          if(parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)){poll=setTimeout(finish,60);return;}
          if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
            host.dataset.glLog=String(gl.getProgramInfoLog(program)||gl.getShaderInfoLog(fragment)||'link').slice(0,400);
            fail('compile');return;
          }
          use(program,full);
          if(!full)idle(()=>{if(mine===generation)build(fragmentSource,true);});
        };
        // Without the extension the question blocks, so give the driver a head start.
        if(parallel)finish();else poll=setTimeout(finish,full?3200:600);
      }catch(e){fail('compile');}
    }
    function use(program,full){
      gl.useProgram(program);
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const at=gl.getAttribLocation(program,'a_p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
      const loc={};for(const n of ['res','rot','time','shape','prev','blend','steps','compact','lite','accent','accent2'])loc[n]=gl.getUniformLocation(program,'u_'+n);
      active={program,loc,full};delete host.dataset.glReason;
      ready=true;samples=[];lastDraw=0;set('webgl');host.dataset.glProgram=full?'full':'seed';onState();
    }
    function compile(){
      generation++;active=null;
      parallel=gl.getExtension('KHR_parallel_shader_compile');
      build(seedSource,false);
    }
    function start(){
      try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});}catch{gl=null;}
      if(!gl){fail('unavailable');return;}
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      stats.renderer=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
      host.dataset.glRenderer=stats.renderer;
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;generation++;clearTimeout(poll);set('2d');host.dataset.glReason='context-lost';onState();});
      canvas.addEventListener('webglcontextrestored',()=>{if(!dead)compile();});
      before.parentNode.insertBefore(canvas,before);
      compile();
    }
    function draw(s){
      if(!ready||dead||gl.isContextLost())return false;
      // The first program only knows the resting form: a chosen service keeps its
      // own 2D form until the full one is ready.
      const unknown=!active.full&&(s.shape!==0||s.blend<1&&s.prev!==0);
      set(unknown?'2d':'webgl');
      if(unknown)return false;
      const q=tiers[level],ratio=window.devicePixelRatio||devicePixelRatio||1;
      let px;
      // Two fixed buffers for small docks: reallocating while the Core travels stalls frames.
      // Sized for dense phone screens too, so the edge does not break into steps.
      if(s.size<=170)px=coarse?(s.size<=80?144:Math.round(150*Math.min(Math.max(ratio,1.15),2.4))):(s.size<=90?200:320);
      else if(coarse)px=Math.round(clamp(s.size*Math.min(ratio,1.15)*q.scale,150,390));
      else{
        const base=s.size>440?650:370;
        px=Math.round(Math.min(s.size>440?780:488,base*clamp(ratio,1.3,1.6)*q.scale));
      }
      if(canvas.width!==px){canvas.width=px;canvas.height=px;gl.viewport(0,0,px,px);}
      const loc=active.loc;
      const [yaw,pitch]=pose(s.shape,s.prev,s.blend,s.yaw,s.pitch,s.time);
      const a=accents[s.prev],b=accents[s.shape],c=second[s.prev],d=second[s.shape],mix=(x,y)=>x.map((v,i)=>v+(y[i]-v)*s.blend);
      gl.uniform2f(loc.res,px,px);gl.uniformMatrix3fv(loc.rot,false,viewMatrix(yaw,pitch));
      gl.uniform1f(loc.time,s.time);gl.uniform1f(loc.shape,s.shape);gl.uniform1f(loc.prev,s.prev);gl.uniform1f(loc.blend,s.blend);
      gl.uniform1f(loc.steps,s.size<=170?Math.min(56,q.steps):q.steps);gl.uniform1f(loc.compact,clamp((200-s.size)/100,0,1));gl.uniform1f(loc.lite,coarse?1:0);
      gl.uniform3fv(loc.accent,mix(a,b));gl.uniform3fv(loc.accent2,mix(c,d));
      gl.drawArrays(gl.TRIANGLES,0,3);
      stats.draws++;
      // Adapt only at the hero, where the controller draws every frame or two.
      // Other docks are deliberately throttled and would look like a slow GPU.
      if(s.animating&&s.hero&&s.size>200){
        const gap=s.now-lastDraw;
        if(lastDraw&&gap<600)samples.push(gap);
        lastDraw=s.now;
        if(samples.length>=18){
          const next=nextQuality(level,samples,tiers.length);samples=[];
          if(next<0){fail('slow');return false;}
          level=next;host.dataset.glLevel=String(level);
        }
      }else lastDraw=0;
      return true;
    }
    set('2d');
    // Opening a graphics context can stall the main thread once, so wait until
    // the page has painted before asking for it and building the shader.
    let begun=false;
    const begin=()=>{if(!begun){begun=true;setTimeout(start,60);}};
    try{new PerformanceObserver((list,observer)=>{if(list.getEntriesByName('first-contentful-paint').length){observer.disconnect();begin();}}).observe({type:'paint',buffered:true});}catch{}
    setTimeout(begin,2500);
    return {draw,stats};
  }
  window.CoreGL={...api,create};
})();
