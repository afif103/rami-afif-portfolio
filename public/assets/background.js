/* Original perspective-projected 3D depth field. Canvas 2D draws projected
   world-space lattice, fragments and particles; no extra WebGL context,
   library, CDN, API or network is required. */
(() => {
  'use strict';
  const TAU=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function makeScene(){
    let seed=316177;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const particles=Array.from({length:95},()=>({x:(random()*2-1)*2.9,y:(random()*2-1)*2.8,z:random()*1.6-.8,r:.35+random()*.95,phase:random()*TAU,cyan:random()>.36}));
    const fragments=Array.from({length:10},(_,i)=>({side:i%2?1:-1,x:.78+random()*.29,y:(random()*2-1)*2.45,z:random()*1.05-.36,size:.075+random()*.095,phase:random()*TAU}));
    return {particles,fragments};
  }
  function project(point,w,h,yaw,pitch){
    const [x,y,z]=point,c=Math.cos(yaw),s=Math.sin(yaw),q=Math.cos(pitch),r=Math.sin(pitch);
    const a=x*c+z*s,b=z*c-x*s;
    const yy=y*q-b*r,zz=y*r+b*q;
    const depth=4.55-zz,focal=h*.91;
    const scale=focal/Math.max(1.25,depth);
    return {x:w*.5+a*scale,y:h*.5+yy*scale,z:zz,scale};
  }
  function buildFrame(scene,w,h,time=0,px=0,py=0,scroll=0){
    const aspect=w/h,yaw=clamp(px,-1,1)*.115,pitch=clamp(py,-1,1)*.075;
    const drift=scroll*.0014, frame={lattices:[],particles:[],fragments:[]};
    const v=p=>project(p,w,h,yaw,pitch);
    for(const side of [-1,1]){
      const rows=19,cols=5,points=[];
      for(let i=0;i<rows;i++){
        const u=i/(rows-1), wave=time*.22+drift*.5+side*.8;
        for(let j=0;j<cols;j++){
          const t=j/(cols-1),angle=u*TAU*1.14+wave+t*1.5;
          const x=side*aspect*(1.28+t*1.25+.24*Math.sin(angle)+.16*Math.cos(u*8-wave));
          const y=(u-.5)*5.75+.17*Math.sin(angle+t*2)+.10*Math.sin(drift+side);
          const z=.28+.46*Math.cos(angle)+.21*Math.sin(t*4-u*4);
          points.push(v([x,y,z]));
        }
      }
      frame.lattices.push({side,rows,cols,points,pulse:((time*.14+side*.22+1)%1)});
    }
    for(const p of scene.particles){
      const wob=time*.18+p.phase;
      const a=v([p.x*aspect*.89+.035*Math.sin(wob+drift),p.y+.05*Math.cos(wob*.7+drift),p.z+.1*Math.sin(wob)]);
      frame.particles.push({...a,r:p.r,cyan:p.cyan,glow:.65+.35*Math.sin(wob)});
    }
    for(const f of scene.fragments){
      const wob=time*.21+f.phase;
      const cx=f.side*f.x*aspect*2.1+.08*Math.sin(wob),cy=f.y+.12*Math.cos(wob+drift*.3),cz=f.z;
      const vertices=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(([x,y,z])=>{
        const s=f.size,a=wob*.75, b=f.phase*.8;
        const X=x*Math.cos(a)+z*Math.sin(a),Z=z*Math.cos(a)-x*Math.sin(a);
        return v([cx+s*(X*Math.cos(b)-y*Math.sin(b)),cy+s*(X*Math.sin(b)+y*Math.cos(b)),cz+s*Z]);
      });
      frame.fragments.push({side:f.side,vertices});
    }
    return frame;
  }
  function drawFrame(ctx,w,h,frame){
    ctx.clearRect(0,0,w,h);
    const isMobile=w<650;
    const edge=p=>{const d=Math.abs(p.x-w*.5)/(w*.5);return .25+.75*clamp((d-.14)/.76,0,1);};
    function line(a,b,color,opacity,width=1){
      ctx.strokeStyle='rgba('+color+','+(opacity*Math.min(edge(a),edge(b))).toFixed(3)+')';
      ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    for(const ribbon of frame.lattices){
      const {rows,cols,points,side,pulse}=ribbon,c=side<0?'97,153,233':'100,225,213';
      const at=(i,j)=>points[i*cols+j];
      // Open triangulated ribbons, with occasional translucent facets.
      for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){
        const a=at(i,j),b=at(i+1,j),d=at(i,j+1),e=at(i+1,j+1);
        if((i+j)%5===0){
          ctx.fillStyle='rgba('+c+','+(.047*edge(a)).toFixed(3)+')';
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(e.x,e.y);ctx.closePath();ctx.fill();
        }
        line(a,b,c,j===0?.38:.19, j===0?1.2:.75);line(a,d,c,.16,.75);
        if((i+j)%2===0)line(a,e,c,.135,.7);
      }
      for(let i=0;i<rows;i++){
        const p=at(i,(i*3)%cols);if(i%2===0){
          ctx.fillStyle='rgba('+c+','+(.56*edge(p)).toFixed(3)+')';
          ctx.beginPath();ctx.arc(p.x,p.y,isMobile?1.2:1.65,0,TAU);ctx.fill();
        }
      }
      // Light packets trace the actual projected mesh edges.
      for(let k=0;k<2;k++){
        const u=((pulse+k*.48)%1)*(rows-1),i=Math.min(rows-2,Math.floor(u)),f=u-i;
        const a=at(i,k*2),b=at(i+1,k*2),p={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
        const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,12);
        glow.addColorStop(0,'rgba('+c+','+(.38*edge(p)).toFixed(3)+')');
        glow.addColorStop(1,'rgba('+c+',0)');
        ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,12,0,TAU);ctx.fill();
        ctx.fillStyle='rgba('+c+','+(.8*edge(p)).toFixed(3)+')';ctx.beginPath();ctx.arc(p.x,p.y,2,0,TAU);ctx.fill();
      }
    }
    for(const p of frame.particles){
      const alpha=(.10+.19*clamp((p.z+.8)/1.6,0,1))*edge(p)*p.glow;
      ctx.fillStyle='rgba('+(p.cyan?'131,244,229':'129,177,248')+','+alpha.toFixed(3)+')';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*clamp(p.scale/(h*.20),.8,1.5),0,TAU);ctx.fill();
    }
    const edges=[[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[2,5],[3,4],[3,5]];
    for(const f of frame.fragments){
      const c=f.side<0?'126,170,249':'111,237,220';
      for(const [i,j] of edges)line(f.vertices[i],f.vertices[j],c,.43,.9);
    }
  }
  if(typeof module==='object'&&module.exports){module.exports={makeScene,project,buildFrame,drawFrame};return;}
  if(typeof document==='undefined')return;
  const canvas=document.querySelector('#depth-canvas'),button=document.querySelector('#background-motion');
  if(!canvas||!button)return;
  let ctx;
  try{ctx=canvas.getContext('2d');}catch{return;}
  if(!ctx)return;
  const scene=makeScene(), media=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false,raf=0,last=0,t=0,x=0,y=0,tx=0,ty=0,scroll=0,w=1,h=1,dpr=1,failed=false;
  function render(){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    drawFrame(ctx,w,h,buildFrame(scene,w,h,t,x,y,scroll));
  }
  function cancel(){if(raf){cancelAnimationFrame(raf);raf=0;}last=0;}
  function fallback(){active=false;failed=true;cancel();canvas.hidden=true;button.hidden=true;}
  function resize(){
    if(failed)return;
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight);
    dpr=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2000000/(w*h)));
    const pw=Math.max(1,Math.round(w*dpr)),ph=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
    try{render();}catch{fallback();}
  }
  function schedule(){if(active&&!document.hidden&&!raf&&!failed)raf=requestAnimationFrame(tick);}
  function tick(now){
    raf=0;if(!active||document.hidden||failed)return;
    // Cap background rendering to ~30 fps; maintain a time-based motion rate.
    if(last&&now-last<33){schedule();return;}
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;t+=dt;
    x+=(tx-x)*.14;y+=(ty-y)*.14;scroll+=(window.scrollY-scroll)*.14;
    try{render();}catch{fallback();return;}schedule();
  }
  function setActive(on){
    if(failed)return;
    active=on;button.setAttribute('aria-pressed',String(on));
    button.textContent=on?'Pause background motion':'Enable background motion';
    if(on){last=0;schedule();}
    else{cancel();x=y=tx=ty=0;scroll=window.scrollY;try{render();}catch{fallback();}}
  }
  try{
    canvas.hidden=false;resize();if(failed)return;button.hidden=false;
    window.addEventListener('pointermove',event=>{
      if(!active||event.pointerType==='touch')return;
      tx=clamp(event.clientX/Math.max(1,w)*2-1,-1,1);ty=clamp(event.clientY/Math.max(1,h)*2-1,-1,1);
    },{passive:true});
    document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0;});
    window.addEventListener('blur',()=>{tx=ty=0;});
    window.addEventListener('resize',resize,{passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();else schedule();});
    media.addEventListener?.('change',e=>{if(e.matches)setActive(false);});
    button.addEventListener('click',()=>setActive(!active));
    setActive(!media.matches);
  }catch{fallback();}
})();
