/* The world behind the page: one continuous flight through six places, one per
   section. Small local WebGL, no library, no textures, no network. Scrolling is
   never intercepted; the camera only follows it. Without WebGL the static CSS
   backdrops in world.css remain. */
(function () {
  'use strict';
  const {sin:S,cos:C,PI,min,max}=Math,T=2*PI;
  const clamp=(v,a,b)=>max(a,min(b,v));
  const SPACING=46,FOCAL=1.6,BACK=9,ROAD=46;
  // Section id, station along the flight, horizontal focus of the view (clip space).
  const places=[['top',0,.46],['services',1,0],['projects',2,0],['about',3,-.48],['experience',4,.56],['skills',4.5,.5],['contact',5,0]];

  // Each section holds its place while it is being read; travel happens between.
  function keysFrom(sections,vh){
    let last=-Infinity;
    return sections.map((s,i)=>{
      const from=max(i?s.top-vh*.3:0,last+1),to=max(from,s.top+s.height-vh*.8);
      last=to;return {from,to,station:s.station,focus:s.focus};
    });
  }
  function viewAt(scroll,keys){
    if(!keys.length)return {station:0,focus:0};
    for(let i=0;i<keys.length;i++){
      const k=keys[i];
      if(scroll<=k.to){
        if(scroll>=k.from||!i)return {station:k.station,focus:k.focus};
        const p=keys[i-1],u=clamp((scroll-p.to)/(k.from-p.to),0,1),e=u*u*(3-2*u);
        return {station:p.station+(k.station-p.station)*e,focus:p.focus+(k.focus-p.focus)*e};
      }
    }
    const z=keys[keys.length-1];return {station:z.station,focus:z.focus};
  }
  // With motion off the whole view, side focus included, comes from the nearest
  // place; 'rest' is the scroll position that place is framed for.
  function stillView(scroll,keys,maxScroll){
    const {station}=viewAt(scroll,keys);let n=0;
    keys.forEach((k,i)=>{if(Math.abs(k.station-station)<Math.abs(keys[n].station-station))n=i;});
    const k=keys[n]||{station:0,focus:0,from:0};
    return {station:k.station,focus:k.focus,rest:n&&n===keys.length-1?maxScroll:min(k.from,maxScroll)};
  }
  // One step of quality control from the median frame interval of a window. Two
  // slow windows step down (a still picture at the end); a long fast run gives one
  // step back, once, so that it cannot oscillate.
  function nextQuality(q,median,coarse,count){
    let {level,bad,good,still,raised}=q;
    if(still)return q;
    if(median>(level<count-1?(coarse?40:36):46)){
      good=0;
      if(++bad>=2){bad=0;if(level<count-1)level++;else still=true;}
    }else if(median<(coarse?22:20)){
      bad=0;
      if(++good>=6&&level&&!raised){level--;raised=true;good=0;}
    }else bad=good=0;
    return {level,bad,good,still,raised};
  }
  // A still picture forced by a slow spell may be tried again, at the lightest level.
  const retry=q=>q.still?{...q,still:false,bad:0,good:0}:q;
  // Two triangles per line of words: page position, then offset from the centre of
  // the box and its half size, so the fragment stage never sees page coordinates.
  function capData(texts,soft,viewWidth){
    const data=[];
    for(const [l,t,r,b] of texts){
      if(l>=viewWidth)continue;
      const cx=(l+r)/2,cy=(t+b)/2,hw=(r-l)/2+8,hh=(b-t)/2+4,x=hw+soft,y=hh+soft;
      for(const [ox,oy] of [[-x,-y],[x,-y],[x,y],[-x,-y],[x,y],[-x,y]])data.push(cx+ox,cy+oy,ox,oy,hw,hh);
    }
    return data;
  }
  const cameraZ=station=>BACK-station*SPACING;
  // Narrow screens: an upright ellipse whose inner edge clears every line of the
  // contact block. base is the radius the round portal would have, in pixels.
  function portalFit(rects,viewWidth,base,floor=1e9){
    const cx=viewWidth/2,top=min(...rects.map(r=>r[1])),bottom=max(...rects.map(r=>r[3])),cy=(top+bottom)/2;
    const reach=r=>max(cx-r[0],r[2]-cx),rise=r=>max(cy-r[1],r[3]-cy);
    // Room for the ring's own points and breathing beside the longest line.
    let a=max(min(cx+4,max(base,...rects.map(r=>reach(r)+10))),min(cx,max(...rects.map(reach))+34));
    let b=max(base,...rects.map(r=>rise(r)/Math.sqrt(1-min(.9,(reach(r)/a)**2))+22));
    // The lower arc has to close above the footer; where it would not, the sides
    // open out instead, past the screen edge if need be.
    const limit=max((bottom-top)/2+30,floor-cy);
    if(b>limit){b=limit;a=max(a,...rects.map(r=>reach(r)/Math.sqrt(1-min(.92,(rise(r)/b)**2))+8));}
    return {a,b,cy};
  }
  // The single gate for anything that moves.
  const mayMove=s=>!!(s.motion&&!s.reduced&&!s.hidden&&!s.dialog&&!s.still);

  /* ---------- geometry ---------- */
  const hues={mint:[.45,.96,.86],sky:[.44,.70,1],violet:[.70,.52,1],amber:[1,.72,.40],rose:[1,.45,.78],white:[.86,.94,1]};
  // Vertex: x,y,z, r,g,b,a, kind, phase, size
  function build(density){
    let seed=7;
    const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const points=[],lines=[],tris=[];
    const push=(list,p,col,a,kind=0,phase=0,size=1)=>list.push(p[0],p[1],p[2],col[0],col[1],col[2],a,kind,phase,size);
    const line=(p,q,col,a,kind,ph=0,ph2=ph)=>{push(lines,p,col,a,kind,ph);push(lines,q,col,a,kind,ph2);};
    const path=(n,f,col,a,kind=0,phase)=>{for(let i=0;i<n;i++)line(f(i/n),f((i+1)/n),col,a,kind,phase?phase(i/n):0,phase?phase((i+1)/n):0);};
    const count=n=>max(8,Math.round(n*density));
    const at=(station,x,y,z)=>[x,y,z-station*SPACING];
    const cols=[hues.mint,hues.sky,hues.violet,hues.white];

    // Star dust along the whole route, clear of the central reading tube.
    for(let i=0;i<count(3600);i++){
      const a=rnd()*T,r=3.5+Math.pow(rnd(),.7)*24,z=14-rnd()*(SPACING*5+40);
      push(points,[C(a)*r*1.35,S(a)*r*.8,z],cols[i&3],.25+rnd()*.65,5,rnd()*T,.6+rnd()*rnd()*2.6);
    }
    // Soft nebula light that gives every place its own colour.
    const nebula=[[hues.sky,hues.violet],[hues.mint,hues.sky],[hues.violet,hues.sky],[hues.sky,hues.mint],[hues.amber,hues.violet],[hues.mint,hues.violet]];
    nebula.forEach((pair,s)=>{for(let i=0;i<7;i++){
      const side=i&1?1:-1;
      push(points,at(s,side*(6+rnd()*9),(rnd()-.5)*11,-6-rnd()*14),pair[i%2],.07+rnd()*.07,6,rnd()*T,70+rnd()*110);
    }});

    // 0. Deep space: a megastructure of orbit rings around the artifact.
    [[6.2,1.15,.35,hues.mint,.75],[7.6,-.55,1.05,hues.violet,.6],[9.8,.25,-.45,hues.sky,.55],[13.5,-1.0,-.2,hues.sky,.3]].forEach(([r,tx,tz,col,a],k)=>{
      const ring=(u,rad)=>{const t=u*T,x=C(t)*rad,y=S(t)*rad*C(1.15+tx*.18),z=S(t)*rad*S(1.15+tx*.18);return at(0,x*C(tz)-y*S(tz),x*S(tz)+y*C(tz),z-3);};
      path(count(220),u=>ring(u,r),col,a,3,u=>u*3+k*.3);
      path(count(220),u=>ring(u,r*1.035),col,a*.35);
      for(let i=0;i<count(96);i++){const u=i/count(96);line(ring(u,r*1.035),ring(u,r*(i%8?1.065:1.13)),col,a*.6);}
      for(let i=0;i<count(150);i++){const u=rnd();push(points,ring(u,r+(rnd()-.5)*.5),col,.85,3,u*3+k*.3,1.2+rnd()*2.4);}
    });
    // A distant world, lit on one edge.
    for(let i=0;i<count(2200);i++){
      const u=rnd()*2-1,t=rnd()*T,r=Math.sqrt(1-u*u),n=[r*C(t),u,r*S(t)];
      const lit=max(0,n[0]*-.55+n[1]*.75+n[2]*.3);
      push(points,at(0,15+n[0]*6.5,-9+n[1]*6.5,-18+n[2]*6.5),lit>.55?hues.mint:hues.sky,.1+lit*.85,0,0,1+lit*1.6);
    }

    // 1. Energy chamber: hexagonal ribs, live conduits and a reactor.
    const hex=(i,r,z)=>{const a=T*i/6+PI/6;return at(1,C(a)*r*1.3,S(a)*r*.82,z);};
    for(let f=0;f<11;f++){
      const z=6-f*2.6;
      for(let i=0;i<6;i++){
        const a=hex(i,7.6,z),b=hex(i+1,7.6,z),c=hex(i,8.3,z),d=hex(i+1,8.3,z);
        line(a,b,f%3?hues.sky:hues.mint,f%3?.34:.8,3,f*.21);line(c,d,hues.violet,.25);line(a,c,hues.mint,.5);
        if(!(f%3))for(const p of [a,b,c,a,c,d])push(tris,p,hues.mint,.05,0,0);
        push(points,a,hues.white,.9,3,f*.21,3.4);
      }
    }
    for(let i=0;i<6;i++)for(const [r,a] of [[7.6,.85],[8.3,.4]]){
      path(count(80),u=>hex(i,r,6-u*26),i%2?hues.mint:hues.sky,a,3,u=>u*4+i*.37);
    }
    for(let k=0;k<6;k++){
      const r=1.2+k*.85;
      for(let i=0;i<6;i++)line(at(1,C(T*i/6)*r,S(T*i/6)*r,-19-k*.3),at(1,C(T*(i+1)/6)*r,S(T*(i+1)/6)*r,-19-k*.3),k%2?hues.violet:hues.mint,.8-k*.09,k%2?1:2,0);
    }
    for(let i=0;i<count(520);i++){
      const u=rnd(),e=i%6,a=hex(e,6.6+rnd(),6-u*26);
      push(points,a,i%5?hues.mint:hues.white,.7,3,u*4+e*.37+rnd()*.3,1.4+rnd()*3);
    }

    // 2. Hologram hall: standing panes of light above a mirrored floor.
    for(let side=-1;side<=1;side+=2)for(let k=0;k<6;k++){
      const x=side*(8.6+(k%2)*1.3),z=4-k*4.2,y=(k%3)*.6-.5,w=2.2,h=3.4,col=[hues.violet,hues.sky,hues.mint][k%3];
      const p=(u,v,d=0)=>at(2,x-side*u*w*.55-side*d,y+v*h,z-u*w*.8);
      const quad=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
      for(const [u,v] of quad)push(tris,p(u,v),col,v>0?.035:.14,0,k);
      for(let d=0;d<2;d++){const a=d?.3:.9;line(p(-1,-1,d*.45),p(1,-1,d*.45),col,a);line(p(1,-1,d*.45),p(1,1,d*.45),col,a);line(p(1,1,d*.45),p(-1,1,d*.45),col,a);line(p(-1,1,d*.45),p(-1,-1,d*.45),col,a);}
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])line(p(u,v),p(u,v,.45),col,.7);
      for(let r=0;r<9;r++){const v=.72-r*.17,len=.25+rnd()*1.4;line(p(-.8,v),p(-.8+len,v),r%4?col:hues.white,r%4?.45:.75,3,r*.13+k*.2);}
      path(36,u=>p(-.8+u*1.6,-.78+.3*S(u*7+k)*u),hues.mint,.7,3,u=>u+k*.2);
      line(p(0,-1),at(2,x-side*.2,-5.6,z-.5),col,.3);
      path(28,u=>at(2,x+C(u*T)*1.3,-5.6,z-.6+S(u*T)*1.3),col,.55,3,u=>u+k*.1);
    }
    for(let i=-7;i<=7;i++)line(at(2,i*2.1,-5.7,12),at(2,i*2.1,-5.7,-30),hues.violet,.28,0);
    for(let k=0;k<20;k++)line(at(2,-15,-5.7,10-k*2.1),at(2,15,-5.7,10-k*2.1),hues.sky,.22,3,k*.12);

    // 3. Projection space: an emitter floor, a dome and rising light.
    for(let k=1;k<=9;k++)path(count(96),u=>at(3,C(u*T)*k*.95,-4.9,S(u*T)*k*.95-2),k%3?hues.sky:hues.mint,k%3?.32:.75,3,u=>u*2+k*.17);
    for(let i=0;i<36;i++){const a=T*i/36;line(at(3,C(a)*2.8,-4.9,S(a)*2.8-2),at(3,C(a)*8.6,-4.9,S(a)*8.6-2),hues.sky,.2,0);}
    for(let i=0;i<14;i++){
      const a=T*i/14;
      path(count(40),u=>{const e=u*PI/2;return at(3,C(a)*C(e)*10,-4.9+S(e)*10,S(a)*C(e)*10-4);},hues.violet,.28,3,u=>u*2+i*.1);
    }
    for(let i=0;i<count(900);i++){const a=rnd()*T,r=1+rnd()*5.5;push(points,at(3,C(a)*r,-4.9,S(a)*r-2),i%3?hues.sky:hues.mint,.75,7,rnd()*9.4,1+rnd()*2.6);}

    // 4. A path of light through time, with a gate for every stretch of it.
    const bend=z=>S(z*.17)*3.2;
    const road=(x,u)=>{const z=12-u*ROAD;return at(4,bend(z)+x,-4.2+S(z*.11)*.5,z);};
    const roadFrom=[points.length,lines.length,tris.length];
    for(const [x,a,col] of [[-2.6,1,hues.amber],[2.6,1,hues.violet],[-3.4,.55,hues.violet],[3.4,.55,hues.amber],[-.9,.5,hues.white],[0,.8,hues.white],[.9,.5,hues.white]])path(count(200),u=>road(x,u),col,a,3,u=>u*9+x*.2);
    for(let k=0;k<116;k++)line(road(-2.6,k/116),road(2.6,k/116),hues.amber,.34,3,k*.16);
    for(let k=0;k<58;k++){
      const u=k/58,v=(k+1)/58;
      for(const [x,w,col] of [[-2.6,1.1,hues.amber],[2.6,-1.1,hues.violet]])
        for(const p of [road(x,u),road(x+w,u),road(x,v),road(x,v),road(x+w,u),road(x+w,v)])push(tris,p,col,.16,0,0);
    }
    // The far end dies away gradually.
    [points,lines,tris].forEach((list,n)=>{for(let i=roadFrom[n];i<list.length;i+=10){
      const u=(12-list[i+2]-4*SPACING)/ROAD,f=clamp((u-.55)/.42,0,1);list[i+6]*=1-f*f*(3-2*f);
    }});
    // Two strands of time climbing beside the reader.
    for(const [station,side] of [[4,1],[4.5,1],[4.5,-1]]){
      const helix=(u,k)=>{const a=u*15+k*PI;return at(station,side*7.3+C(a)*1.15,-7+u*14,-2.5+S(a)*1.15);};
      for(const k of [0,1])path(count(150),u=>helix(u,k),k?hues.violet:hues.amber,.95,3,u=>-u*5+k*.5);
      for(let i=0;i<44;i++){line(helix(i/44,0),helix(i/44,1),hues.amber,.4,3,-i*.12);push(points,helix(i/44,i&1),hues.white,.9,3,-i*.12,3.2);}
    }
    for(let g=0;g<8;g++){
      const u=(g+.6)/9,z=12-u*ROAD,col=g%2?hues.violet:hues.amber;
      for(const [r,a] of [[6.4,.95],[6.55,.6],[7.2,.35]])path(count(72),v=>at(4,bend(z)+C(v*PI)*r*1.15,-4.2+S(v*PI)*r,z),col,a,3,v=>v+g*.2);
      // Crossbars of the far gates would rule a straight line across the view.
      const near=u<.55?1:0;
      for(const s of [-1,1]){push(points,at(4,bend(z)+s*7.4,-4.2,z),hues.white,near,3,g*.2,6);line(at(4,bend(z)+s*1.5,-4.2,z),at(4,bend(z)+s*7.4,-4.2,z),col,.45*near);}
    }
    for(let i=0;i<count(1500);i++){const u=rnd(),x=(rnd()-.5)*3.4;push(points,road(x,u),i%3?hues.amber:hues.white,.95,8,rnd(),1.6+rnd()*3.6);}

    // 5. The portal.
    for(let i=0;i<count(5200);i++){
      const a=rnd()*T,band=Math.pow(rnd(),2.2),r=4.9+band*3.6+(rnd()-.5)*.25;
      push(points,at(5,C(a)*r,S(a)*r,-band*5+(rnd()-.5)*.6),band<.12?hues.white:band<.45?hues.mint:i%2?hues.violet:hues.sky,.95-band*.55,4,rnd(),1.2+rnd()*rnd()*4.2);
    }
    for(const [r,a,col,z] of [[4.7,1,hues.mint,0],[4.85,.55,hues.white,0],[5.3,.7,hues.sky,-.5],[6.3,.5,hues.violet,-1.4],[7.7,.36,hues.rose,-2.6],[9.4,.26,hues.violet,-4]]){
      path(count(180),u=>at(5,C(u*T)*r,S(u*T)*r,z),col,a,3,u=>u*3+r);
      for(let i=0;i<72;i+=r>5?1:2){const t=T*i/72;line(at(5,C(t)*r,S(t)*r,z),at(5,C(t)*(r+(i%6?.18:.5)),S(t)*(r+(i%6?.18:.5)),z),col,a*.55,r>6?1:2);}
    }
    for(let i=0;i<48;i++){const t=T*i/48+rnd()*.1,r=5.2+rnd();line(at(5,C(t)*r,S(t)*r,-.5),at(5,C(t)*(r+4+rnd()*4),S(t)*(r+4+rnd()*4),-9),i%2?hues.sky:hues.mint,.4,3,i*.13,i*.13+1.6);}
    for(let i=0;i<7;i++)push(points,at(5,(rnd()-.5)*3,(rnd()-.5)*3,-6),i%2?hues.mint:hues.violet,.1,6,i,190);

    for(let i=0;i<22;i++){const t=T*i/22;push(points,at(5,C(t)*5.1,S(t)*5.1,-1),i%2?hues.mint:hues.sky,.085,4,i/22,95);}
    // Built last, so the random positions of every place stay as they were.
    // Passage to the chamber: a living throat whose petalled lips breathe, with
    // light running down its veins. Seen only from close by (kind 9).
    const throat=(u,d)=>{const t=u*T+d*.11,r=6.4+.9*Math.pow(S(t*3+d*.5),2)-d*.05;return [C(t)*r*1.25,S(t)*r*.86,-18-d];};
    for(let k=0;k<9;k++){
      const d=k*2.4,col=k%3?hues.mint:hues.violet;
      path(count(150),u=>throat(u,d),col,k%3?.5:.85,9,u=>u*3+k*.4);
      path(count(150),u=>{const q=throat(u,d+.35);return [q[0]*1.09,q[1]*1.09,q[2]];},hues.sky,.22,9);
    }
    for(let v=0;v<12;v++){
      const vein=u=>{const d=u*19.2;return throat(v/12+S(u*9+v)*.025,d);};
      path(count(64),vein,v%3?hues.mint:hues.white,v%3?.6:.8,9,u=>u*5+v*.23);
    }
    for(let i=0;i<count(700);i++){const d=rnd()*20,q=throat(rnd(),d),g=.88+rnd()*.2;push(points,[q[0]*g,q[1]*g,q[2]],i%4?hues.mint:hues.white,.85,9,rnd()*5,1.4+rnd()*3.4);}

    // Passage to the path of light: the ribs of something vast and alive.
    for(let k=0;k<8;k++){
      const z=-148-k*3.2,grow=1+.14*S(k*1.3),col=k%2?hues.amber:hues.violet;
      for(const side of [-1,1]){
        const rib=(u,o)=>{const a=PI/2-u*2.55;return [side*(C(a)*(8.2+o)*grow+.25),S(a)*(5.6+o)*grow,z-S(u*PI)*1.6-u*1.2];};
        path(count(52),u=>rib(u,0),col,.9,9,u=>u*2.4+k*.31);
        path(count(52),u=>rib(u,.42*S(u*PI)),col,.45,9,u=>u*2.4+k*.31);
        for(let i=1;i<9;i++)line(rib(i/9,0),rib(i/9,.42*S(i/9*PI)),hues.white,.34,9,k*.3+i*.2);
        push(points,rib(1,0),hues.white,1,9,k*.31,5);
      }
      push(points,[0,5.6*grow+.25,z],hues.amber,1,9,k*.31,6.5);
      if(k<7)line([0,5.6*grow,z],[0,5.6*(1+.14*S((k+1)*1.3)),z-3.2],hues.amber,.8,9,k*.31,(k+1)*.31);
    }
    for(let i=0;i<count(500);i++){const a=rnd()*T,r=5+rnd()*4;push(points,[C(a)*r*1.3,S(a)*r*.8,-146-rnd()*28],i%3?hues.amber:hues.violet,.7,9,rnd()*5,1.2+rnd()*2.8);}

    return {points:new Float32Array(points),lines:new Float32Array(lines),tris:new Float32Array(tris)};
  }

  const vertexSource=`
attribute vec3 a_pos;attribute vec4 a_col;attribute vec3 a_fx;
uniform vec3 u_cam;uniform vec2 u_focus,u_off;uniform float u_gain,u_gate;
uniform float u_time,u_aspect,u_scale,u_far,u_travel;
uniform vec2 u_portal,u_floor,u_touch;
varying vec4 v_col;varying float v_soft;
void main(){
  vec3 p=a_pos;float kind=a_fx.x,ph=a_fx.y,size=a_fx.z,glow=1.,soft=0.;
  if(kind>.5&&kind<2.5){float a=u_time*(kind<1.5?.16:-.11),c=cos(a),s=sin(a);p.xy=mat2(c,s,-s,c)*p.xy;}
  else if(kind<3.5&&kind>2.5){float f=fract(ph-u_time*.22);glow=.45+2.1*pow(1.-f,9.);}
  else if(kind<4.5&&kind>3.5){
    vec3 home=vec3(0.,0.,-${5*SPACING}.),q=p-home;float r=length(q.xy),a=atan(q.y,q.x)+u_time*(.9-r*.075)+ph*.1;
    float breathe=1.+.025*sin(u_time*1.7+ph*6.28);
    p.xy=vec2(cos(a),sin(a))*r*breathe;glow=.75+.6*pow(.5+.5*sin(a*3.-r*2.4+u_time*1.3),3.);
  }else if(kind<5.5&&kind>4.5){p.x+=sin(u_time*.13+ph)*.35;p.y+=cos(u_time*.11+ph*1.7)*.35;glow=.75+.45*sin(u_time*1.4+ph*5.);}
  else if(kind<6.5&&kind>5.5){p.x+=sin(u_time*.07+ph)*.8;p.y+=cos(u_time*.05+ph)*.6;soft=1.;}
  else if(kind>8.5){
    // Living tissue: it breathes in a slow wave and light runs along it.
    float a=atan(p.y,p.x*.8),b=sin(u_time*1.15+p.z*.42+a*2.);p.xy*=(1.+.045*b)*clamp(u_aspect*.9,.56,1.);
    glow=(.6+1.5*pow(1.-fract(ph-u_time*.24),6.)+.12*b)*(u_aspect<.9?1.7:1.3);
  }
  else if(kind<7.5&&kind>6.5){float h=mod(ph+u_time*.55,9.4);p.y+=h;glow=1.-h/9.4;}
  else if(kind<8.5&&kind>7.5){float base=-${4*SPACING}.,z=p.z-base,n=mod(12.-z+u_time*1.6+ph*.01,${ROAD}.);float nz=12.-n;p.x+=sin(nz*.17)*3.2-sin(z*.17)*3.2;p.y+=sin(nz*.11)*.5-sin(z*.11)*.5+.08;p.z=base+nz;glow=1.2*(1.-smoothstep(${(ROAD*.55).toFixed(1)},${ROAD}.,n));}
  // Everything past the end of the road belongs to the portal.
  float gate=step(a_pos.z,-${5*SPACING-6}.);
  p.xy*=mix(vec2(1.),u_portal,gate);
  vec3 v=p-u_cam;float depth=-v.z;
  float fog=(1.-smoothstep(u_far*.45,u_far,depth))*smoothstep(.6,3.2,depth);
  gl_Position=vec4(v.x*${FOCAL}/u_aspect+mix(u_focus.x,u_gate,gate)*depth,v.y*${FOCAL}+u_focus.y*depth,0.,depth);
  gl_Position.xy+=u_off*depth;
  // Narrow screens put the words in the middle of the portal: no haze there.
  if(soft>.5&&u_aspect<.9)glow*=1.-gate;
  // The portal dies away above the footer.
  glow*=mix(1.,smoothstep(u_floor.x,u_floor.y,gl_Position.y/max(depth,.2)),gate);
  // Passages show only on the way, so the places keep their own view.
  if(kind>8.5)glow*=u_travel*(1.-smoothstep(20.,32.,depth));
  // Light answers the pointer where it passes.
  vec2 near=(gl_Position.xy/max(depth,.2)-u_touch)*vec2(u_aspect,1.);
  glow*=1.+.9*exp(-dot(near,near)*14.);
  if(depth<.2)gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=clamp((soft>.5?size*9./depth:size*13./depth)*u_scale,1.,soft>.5?900.:16.*u_scale);
  v_col=vec4(a_col.rgb,a_col.a*fog*glow*u_gain);v_soft=soft;
}`;
  const fragmentSource=`
precision mediump float;
varying vec4 v_col;varying float v_soft;
uniform float u_point;
void main(){
  float a=v_col.a;
  if(u_point>.5){
    float d=length(gl_PointCoord-.5)*2.;
    a*=v_soft>.5?pow(max(0.,1.-d),2.2):1.-smoothstep(.15,1.,d);
  }
  a=min(a,1.);
  gl_FragColor=vec4(v_col.rgb*a,a);
}`;
  // Caps brightness behind text so words always stay readable.
  const capVertex=`
attribute vec2 a_at,a_off,a_half;uniform vec2 u_view;uniform float u_scroll,u_soft;
varying vec2 v_off,v_half;varying float v_round;
void main(){
  v_off=a_off/u_soft;v_half=a_half/u_soft;v_round=min(16.,min(a_half.x,a_half.y))/u_soft;
  gl_Position=vec4(a_at.x/u_view.x*2.-1.,1.-(a_at.y-u_scroll)/u_view.y*2.,0.,1.);
}`;
  const capFragment=`
precision mediump float;
varying vec2 v_off,v_half;varying float v_round;
void main(){
  float d=length(max(abs(v_off)-v_half+v_round,0.))-v_round;
  gl_FragColor=vec4(mix(vec3(.075,.095,.16),vec3(1.),smoothstep(0.,1.,d)),1.);
}`;
  // Shows the held picture of a still place without drawing the scene again.
  const holdVertex='attribute vec2 a_at;varying vec2 v_uv;void main(){v_uv=a_at*.5+.5;gl_Position=vec4(a_at,0.,1.);}';
  const holdFragment='precision mediump float;varying vec2 v_uv;uniform sampler2D u_tex;void main(){gl_FragColor=texture2D(u_tex,v_uv);}';

  const api={places,keysFrom,viewAt,stillView,nextQuality,retry,capData,portalFit,capVertex,capFragment,cameraZ,mayMove,build,SPACING,vertexSource,fragmentSource};
  if(typeof module==='object'&&module.exports){module.exports=api;return;}
  window.World=api;

  /* ---------- browser ---------- */
  const root=document.documentElement,holder=document.querySelector('.depth-background');
  if(!holder)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)').matches||innerWidth<700;
  const canvas=document.createElement('canvas');canvas.className='world-gl';canvas.setAttribute('aria-hidden','true');
  // Pixel ratio per quality level; phones start lighter in pixels and detail.
  const ratios=coarse?[1.15,.9,.66]:[1.15,.9,.7],density=coarse?.42:1;
  // Where the pointer is, eased; far off screen when there is none.
  let pointer=null,sway=[0,0],touch=[9,9];
  const stats={draws:0,scenes:0,level:0,station:0,focus:0,still:false,quiet:0};api.stats=stats;
  let quality={level:0,bad:0,good:0,still:false,raised:false},hold=null,held='';
  let gl=null,main=null,cap=null,buffers=null,minmax=null,boxBuffer=null,keys=[],texts=[],portalY=0,portalX=0,portalScale=[1,1],footerTop=1e7;
  let raf=0,last=0,drawn=0,time=4,shown=null,dirty=true,samples=[],ready=false,width=0,height=0,blank=false,generation=0,retried=false,wasOff=false;
  const dialogs=[...document.querySelectorAll('dialog')];
  const state=()=>({motion:root.dataset.motion!=='off',reduced:reduced.matches,hidden:document.hidden,dialog:dialogs.some(d=>d.open),still:stats.still});

  function measure(){
    const vh=innerHeight,y=scrollY;
    // "Try my projects" is read from the first place: the flight holds there to its end.
    const tries=document.getElementById('try');
    keys=keysFrom(places.map(([id,station,focus])=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),end=id==='top'&&tries?tries.getBoundingClientRect().bottom+vh*.15:r.top+r.height;return {top:r.top+y,height:end-r.top,station,focus:coarse||innerWidth<900?0:focus};}),vh);
    // Line boxes of the page's words, in document coordinates.
    texts=[];
    const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),range=document.createRange();
    let node;
    while((node=walk.nextNode())){
      const el=node.parentElement;
      if(!node.textContent.trim()||el.closest('dialog,script,.header,.moving-core,.skip,[hidden]'))continue;
      range.selectNodeContents(node);
      for(const r of range.getClientRects())if(r.width>3&&r.height>3)texts.push([r.left,r.top+y,r.right,r.bottom+y]);
    }
    // The portal centres on the words and the call to action together.
    const b=(document.querySelector('#contact>div')||document.getElementById('contact')).getBoundingClientRect();
    portalX=b.left+b.width/2;portalY=b.top+y+b.height/2;
    const aspect=innerWidth/vh,ppu=FOCAL*vh/(2*BACK),round=clamp(aspect*.95,.55,1);
    portalScale=[round,round];
    if(innerWidth<=900){
      const rects=[],range2=document.createRange();
      for(const e of document.querySelectorAll('#contact>div p,#contact>div h2,#contact>div .button,#contact>div a:not(.button)')){
        // The call to action has its gate around it, and the eyebrow a drawn mark
        // beside its word, so both are measured as boxes.
        const pad=e.matches('.button')?[24,14]:e.matches('.eyebrow')?[4,2]:null;
        if(pad){const r=e.getBoundingClientRect();if(r.width)rects.push([r.left-pad[0],r.top+y-pad[1],r.right+pad[0],r.bottom+y+pad[1]]);continue;}
        range2.selectNodeContents(e);
        for(const r of range2.getClientRects())if(r.width>3)rects.push([r.left,r.top+y,r.right,r.bottom+y]);
      }
      if(rects.length){const foot0=document.querySelector('.footer span'),floor=foot0?foot0.getBoundingClientRect().top+y-50:1e9;
        const fit=portalFit(rects,innerWidth,4.7*round*ppu,floor);portalScale=[fit.a/(4.7*ppu),fit.b/(4.7*ppu)];portalY=fit.cy;}
    }
    const foot=document.querySelector('.footer span');
    footerTop=foot?foot.getBoundingClientRect().top+y:1e7;
    held='';upload();
  }
  // One static buffer in page coordinates; the shader applies the scroll.
  function upload(){
    const data=capData(texts,coarse?38:46,innerWidth);
    stats.quiet=data.length/36;
    gl.bindBuffer(gl.ARRAY_BUFFER,boxBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  }
  function size(){
    const ratio=min(devicePixelRatio||1,ratios[stats.level]);
    const scale=min(ratio,Math.sqrt((coarse?418000:2300000)/(innerWidth*innerHeight)));
    width=max(2,Math.round(innerWidth*scale));height=max(2,Math.round(innerHeight*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;blank=true;}
  }
  function program(vs,fs){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);}
    gl.linkProgram(p);gl.flush?.();return p;
  }
  function locations(p,uniforms,attributes){
    const out={program:p};
    for(const n of uniforms)out[n]=gl.getUniformLocation(p,'u_'+n);
    for(const n of attributes)out[n]=gl.getAttribLocation(p,'a_'+n);
    return out;
  }
  function fail(reason){
    ready=false;generation++;stats.reason=reason;delete root.dataset.world;canvas.hidden=true;
    if(raf)cancelAnimationFrame(raf);raf=0;dispatchEvent(new Event('resize'));
  }
  function setup(){
    const mine=++generation,stale=()=>mine!==generation||gl.isContextLost();
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    const a=program(vertexSource,fragmentSource),b=program(capVertex,capFragment),c=program(holdVertex,holdFragment);
    const finish=()=>{
      if(stale())return;
      if(parallel&&![a,b,c].every(p=>gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR))){setTimeout(finish,50);return;}
      if(![a,b,c].every(p=>gl.getProgramParameter(p,gl.LINK_STATUS))){fail('compile');return;}
      main=locations(a,['cam','focus','off','gain','time','aspect','scale','far','portal','floor','touch','travel','gate','point'],['pos','col','fx']);
      cap=locations(b,['view','soft','scroll'],['at','off','half']);
      const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const [n,v] of [['MIN_FILTER','NEAREST'],['MAG_FILTER','NEAREST'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+n],gl[v]);
      const corners=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      hold={...locations(c,['tex'],['at']),texture,corners};held='';
      minmax=gl.getExtension('EXT_blend_minmax');
      idle(()=>{
        if(stale())return;
        const data=build(density);buffers={};
        for(const k in data){const id=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,id);gl.bufferData(gl.ARRAY_BUFFER,data[k],gl.STATIC_DRAW);buffers[k]={id,count:data[k].length/10};}
        boxBuffer=gl.createBuffer();
        idle(()=>{if(stale())return;measure();size();ready=true;dirty=true;if(mayMove(state()))canvas.className='world-gl enter';canvas.hidden=false;root.dataset.world='on';schedule();});
      });
    };
    setTimeout(finish,parallel?30:400);
  }
  const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:400}):setTimeout(f,30);
  function quiet(){
    if(!stats.quiet)return;
    gl.useProgram(cap.program);gl.uniform2f(cap.view,innerWidth,innerHeight);gl.uniform1f(cap.soft,coarse?38:46);gl.uniform1f(cap.scroll,scrollY);
    gl.bindBuffer(gl.ARRAY_BUFFER,boxBuffer);
    gl.enableVertexAttribArray(cap.at);gl.vertexAttribPointer(cap.at,2,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(cap.off);gl.vertexAttribPointer(cap.off,2,gl.FLOAT,false,24,8);
    gl.enableVertexAttribArray(cap.half);gl.vertexAttribPointer(cap.half,2,gl.FLOAT,false,24,16);
    if(minmax){gl.blendEquation(minmax.MIN_EXT);gl.blendFunc(gl.ONE,gl.ONE);}
    else gl.blendFunc(gl.ZERO,gl.SRC_COLOR);
    gl.drawArrays(gl.TRIANGLES,0,stats.quiet*6);
    gl.blendEquation(gl.FUNC_ADD);
    for(const n of ['at','off','half'])gl.disableVertexAttribArray(cap[n]);
  }
  // A still picture is drawn once per place; scrolling only copies it back and
  // moves the caps with the words.
  function present(view,moving){
    const key=moving?'':[view.station,view.focus,width,height].join();
    if(key&&key===held){
      gl.viewport(0,0,width,height);gl.disable(gl.BLEND);gl.useProgram(hold.program);
      gl.bindTexture(gl.TEXTURE_2D,hold.texture);gl.bindBuffer(gl.ARRAY_BUFFER,hold.corners);
      gl.enableVertexAttribArray(hold.at);gl.vertexAttribPointer(hold.at,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(hold.at);gl.enable(gl.BLEND);
    }else{
      render(view);
      if(key){gl.bindTexture(gl.TEXTURE_2D,hold.texture);gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,width,height,0);}
      held=key;
    }
    quiet();stats.draws++;
  }
  function render(view){
    const h=innerHeight,aspect=innerWidth/h,z=cameraZ(view.station);
    // At the portal the view centres on the call to action.
    const near=clamp(view.station-4.2,0,.8)/.8;
    const fx=view.focus*(1-near)+clamp(portalX/innerWidth*2-1,-.6,.6)*near;
    const top=view.rest??scrollY,fy=clamp(1-(portalY-top)/h*2,-.5,.5)*near;
    gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(main.program);
    gl.uniform3f(main.cam,S(view.station*1.9)*.5+sway[0]*.7*(1-near),C(view.station*1.3)*.25+sway[1]*.4*(1-near),z);
    gl.uniform2f(main.touch,touch[0],touch[1]);
    const part=clamp((Math.abs(view.station-Math.round(view.station))-.02)/.22,0,1);
    gl.uniform1f(main.travel,part*part*(3-2*part));
    const centred=clamp((view.station-4.5)/.2,0,1),over=clamp(portalX/innerWidth*2-1,-.6,.6);
    gl.uniform1f(main.gate,fx+(over-fx)*centred);
    gl.uniform2f(main.focus,fx,fy);gl.uniform1f(main.time,time);gl.uniform1f(main.aspect,aspect);
    gl.uniform1f(main.scale,height/900*(coarse?1.5:1.1));gl.uniform1f(main.far,42);
    // Narrow screens shrink the portal so that it stays in frame.
    gl.uniform2f(main.portal,portalScale[0]*(.45+.55*near),portalScale[1]*(.45+.55*near));
    const floor=near?-3+(4-2*(footerTop-4-top)/h)*near:-3;
    gl.uniform2f(main.floor,floor,floor+72/h);
    for(const k of ['tris','lines','points']){
      const b=buffers[k];gl.bindBuffer(gl.ARRAY_BUFFER,b.id);
      for(const [n,c,o] of [['pos',3,0],['col',4,12],['fx',3,28]]){gl.enableVertexAttribArray(main[n]);gl.vertexAttribPointer(main[n],c,gl.FLOAT,false,40,o);}
      gl.uniform1f(main.point,k==='points'?1:0);
      const mode=k==='tris'?gl.TRIANGLES:k==='lines'?gl.LINES:gl.POINTS;
      // A faint second and third pass gives thin light its bloom.
      // Phones have multisampling and fewer pixels: one clean, brighter line.
      const passes=k!=='lines'?[[0,0,1]]:coarse?[[0,0,1.4]]:stats.level<2?[[0,0,1],[1,1,.42],[-1,-1,.42]]:[[0,0,1]];
      for(const [ox,oy,gain] of passes){
        gl.uniform2f(main.off,ox*2.4/width,oy*2.4/height);gl.uniform1f(main.gain,gain);
        gl.drawArrays(mode,0,b.count);
      }
    }
    for(const n of ['pos','col','fx'])gl.disableVertexAttribArray(main[n]);
    stats.scenes++;stats.station=view.station;stats.focus=fx;
  }
  function adapt(gap){
    if(gap>600)return;
    samples.push(gap);if(samples.length<30)return;
    const median=[...samples].sort((a,b)=>a-b)[15];samples=[];
    const next=nextQuality(quality,median,coarse,ratios.length),changed=next.level!==quality.level||next.still!==quality.still;
    if(!changed){quality=next;return;}
    apply(next);
    if(next.still&&!retried){retried=true;setTimeout(tryAgain,20000);}
  }
  function apply(next){
    quality=next;stats.level=next.level;stats.still=next.still;size();held='';
    root.dataset.worldLevel=stats.still?'still':String(stats.level);
  }
  function tryAgain(){if(ready&&quality.still){samples=[];last=0;apply(retry(quality));redraw();}}
  function motionChanged(){
    const off=root.dataset.motion==='off';
    if(wasOff&&!off)tryAgain();
    wasOff=off;redraw();
  }
  function frame(now){
    raf=0;if(!ready||document.hidden){last=0;return;}
    const s=state(),moving=mayMove(s),dt=last?min(.1,(now-last)/1000):0;
    if(moving&&last)adapt(now-last);
    last=now;
    if(s.dialog){if(blank&&shown){present(shown,true);blank=false;}last=0;return;}
    const target=moving?viewAt(scrollY,keys):stillView(scrollY,keys,max(0,(root.scrollHeight||1e9)-innerHeight));
    // Motion off: a still scene for whichever place is being read.
    if(!moving||!shown)shown=target;
    else{
      const k=1-Math.exp(-dt*7);
      shown={station:shown.station+(target.station-shown.station)*k,focus:shown.focus+(target.focus-shown.focus)*k};
      time+=dt;
      const to=pointer?[pointer[0],pointer[1]]:[0,0],e=1-Math.exp(-dt*3);
      sway=[sway[0]+(to[0]-sway[0])*e,sway[1]+(to[1]-sway[1])*e];
      touch=pointer?[touch[0]>8?to[0]:touch[0]+(to[0]-touch[0])*e*2,touch[1]>8?to[1]:touch[1]+(to[1]-touch[1])*e*2]:[9,9];
    }
    // Motion off: no response to the pointer either.
    if(!moving){sway=[0,0];touch=[9,9];}
    const travelling=Math.abs(target.station-shown.station)>.002;
    // Travel is drawn at up to 60 frames a second (30 on phones), idle motion at about half that.
    if(!moving&&dirty||moving&&now-drawn>=(travelling||dirty?(coarse?32:15):(coarse?40:30))){present(shown,moving);drawn=now;dirty=false;blank=false;}
    if(moving)schedule();else last=0;
  }
  function schedule(){if(!raf&&ready&&!document.hidden)raf=requestAnimationFrame(frame);}
  const redraw=()=>{dirty=true;schedule();};
  let pending=0;
  const relayout=()=>{clearTimeout(pending);pending=setTimeout(()=>{if(ready){measure();size();redraw();}},120);};
  function start(){
    try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,failIfMajorPerformanceCaveat:true});}catch{gl=null;}
    if(!gl){stats.reason='unavailable';return;}
    canvas.hidden=true;holder.appendChild(canvas);
    canvas.addEventListener('animationend',()=>{canvas.className='world-gl';});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('context-lost');});
    canvas.addEventListener('webglcontextrestored',()=>{delete stats.reason;setup();});
    addEventListener('scroll',redraw,{passive:true});
    addEventListener('pointermove',e=>{if(e.pointerType!=='touch')pointer=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];},{passive:true});
    addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer=null;});
    addEventListener('resize',relayout,{passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}else redraw();});
    if('MutationObserver' in window){
      const watch=new MutationObserver(redraw);
      new MutationObserver(motionChanged).observe(root,{attributes:true,attributeFilter:['data-motion']});
      for(const d of dialogs)watch.observe(d,{attributes:true,attributeFilter:['open']});
    }
    reduced.addEventListener?.('change',redraw);
    addEventListener('wordsmoved',relayout);
    if('ResizeObserver' in window)new ResizeObserver(relayout).observe(document.body);
    document.fonts?.ready.then(relayout);
    setup();
  }
  // After the page has painted and the browser is idle, so words come first.
  // Wait for the Core's full shader too: asking for a second context while the
  // graphics process is still compiling would stall the page.
  let begun=false,waited=0;
  const afterCore=()=>{
    const core=document.getElementById('moving-core');
    if(!core||core.dataset.glProgram==='full'||core.dataset.glReason||(waited+=200)>5000)idle(start);
    else setTimeout(afterCore,200);
  };
  const begin=()=>{if(!begun){begun=true;setTimeout(afterCore,250);}};
  try{new PerformanceObserver((list,o)=>{if(list.getEntriesByName('first-contentful-paint').length){o.disconnect();begin();}}).observe({type:'paint',buffered:true});}catch{}
  setTimeout(begin,2500);
})();
