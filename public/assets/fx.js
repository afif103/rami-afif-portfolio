/* Holographic panels and the start-up sweep. Decorative only: injected nodes are
   hidden from assistive technology, never take pointer events and hold no text. */
(() => {
  'use strict';
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
  const moving=()=>root.dataset.motion!=='off'&&!reduced.matches&&!document.querySelector('dialog[open]');
  // Switch on the larger decorative layers once the page has painted its content.
  let lit=false;
  const light=()=>{if(!lit){lit=true;setTimeout(()=>root.classList.add('hud'),80);}};
  try{new PerformanceObserver((list,observer)=>{if(list.getEntriesByName('first-contentful-paint').length){observer.disconnect();light();}}).observe({type:'paint',buffered:true});}catch{light();}
  setTimeout(light,2000);
  const panels=[...document.querySelectorAll('.tilt-card,.skill')];
  let active=null,box=null;
  function rest(){
    if(!active)return;
    active.style.transform='';active=null;box=null;
  }
  // Largest tilt in degrees. Text panels stay nearly flat so type remains crisp.
  const reach=el=>el.matches('.about-portrait')?9:el.matches('.project-small')?4.5:el.matches('.featured')?1.6:el.matches('.skill')?3:0;
  for(const el of panels){
    el.setAttribute('data-holo','');
    const layer=document.createElement('span');layer.className='holo';layer.setAttribute('aria-hidden','true');el.appendChild(layer);
    el.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||!fine.matches||!moving()){rest();return;}
      // Measure once per visit so the tilt cannot feed back into itself.
      if(active!==el){rest();active=el;box=el.getBoundingClientRect();}
      const x=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)),y=Math.max(0,Math.min(1,(e.clientY-box.top)/box.height));
      layer.style.setProperty('--mx',(x*100).toFixed(1)+'%');layer.style.setProperty('--my',(y*100).toFixed(1)+'%');
      const max=reach(el);
      if(max)el.style.transform='perspective(1100px) rotateX('+((.5-y)*max).toFixed(2)+'deg) rotateY('+((x-.5)*max).toFixed(2)+'deg)';
    },{passive:true});
    el.addEventListener('pointerleave',()=>{if(active===el)rest();});
  }
  addEventListener('scroll',rest,{passive:true});addEventListener('resize',rest,{passive:true});
  addEventListener('blur',rest);

  // Depth built from empty layers: rear panes, projectors and the gate.
  function layer(host,name,parts=0){
    const el=document.createElement('span');el.className=name;el.setAttribute('aria-hidden','true');
    for(let i=0;i<parts;i++)el.appendChild(document.createElement('i'));
    host.appendChild(el);return el;
  }
  const decks=[];
  for(const el of document.querySelectorAll('.project.featured,.project-small,.about-portrait')){decks.push(layer(el,'deck'));layer(el,'emit');}
  const call=document.getElementById('draft-inquiry');if(call){
    const frame=document.createElement('span');frame.className='gate-wrap';
    call.before(frame);frame.appendChild(call);layer(frame,'gate',3);
  }
  // Blueprint lines around the portrait. Every path stops short of the outline of
  // his head and shoulders, so they read as passing behind him without a mask,
  // which would be repainted on every scroll.
  const stage=document.querySelector('.hands-stage'),portrait=stage?.closest('.about-portrait');
  if(stage){
    const d=(path,cls='')=>'<path class="draw '+cls+'" pathLength="1" d="'+path+'"/>';
    const node=(x,y,cls='')=>'<circle class="node '+cls+'" cx="'+x+'" cy="'+y+'" r="5"/>';
    const holder=document.createElement('div');
    holder.innerHTML='<svg class="hands-lines" viewBox="0 0 1122 1402" aria-hidden="true" focusable="false">'+
      d('M561 80a340 340 0 0 1 340 340 340 340 0 0 1-40 160')+d('M561 80a340 340 0 0 0-340 340 340 340 0 0 0 40 160','v')+
      d('M561 44a376 376 0 0 1 326 188','faint extra')+d('M235 232a376 376 0 0 1 200-172','faint v extra')+
      d('M0 318H168L236 386H386')+d('M1122 262H968L902 328H736','v')+
      d('M0 706H116L196 626H318','v extra')+d('M1122 668H1022L946 592H790','extra')+
      d('M86 0V210L150 274','faint')+d('M1040 0V150L962 228','faint v')+
      d('M40 462h96m-96 26h62m-62 26h80','faint extra')+d('M986 444h96m-62 26h62m-80 26h80','faint v extra')+
      d('M0 1310H150L232 1228','faint extra')+d('M1122 1340H996L910 1254','faint v extra')+
      node(168,318)+node(968,262)+node(116,706,'extra')+node(1022,668,'extra')+node(150,274)+node(962,228)+
      '</svg>';
    stage.appendChild(holder.firstChild);
    portrait.dataset.seen='false';
    if('IntersectionObserver' in window)new IntersectionObserver(list=>{for(const e of list){
      if(e.intersectionRatio>.35)portrait.dataset.seen='true';else if(!e.isIntersecting)portrait.dataset.seen='false';
    }},{threshold:[0,.4]}).observe(portrait);
    else portrait.dataset.seen='true';
    portrait.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch'||!moving())return;
      const r=portrait.getBoundingClientRect();lean=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));later();
    },{passive:true});
    portrait.addEventListener('pointerleave',()=>{lean=0;later();});
  }
  // Parallax of the rear panes and the lit stretch of the path through time.
  const steps=[...document.querySelectorAll('.experience-list .experience')];
  let queued=false,lean=0,shift='';
  function follow(){
    queued=false;
    const h=innerHeight,still=!moving();
    const boxes=decks.map(d=>d.parentNode.getBoundingClientRect());
    decks.forEach((d,i)=>{const r=boxes[i];
      // Off-screen panes are left alone, so scrolling restyles only what shows.
      if(r.bottom<-50||r.top>h+50)return;
      const value=still?'0':String(Math.round(Math.max(-14,Math.min(14,(r.top+r.height/2-h/2)*.03))));
      if(d.dataset.par!==value){d.dataset.par=value;d.style.setProperty('--par',value);}});
    // Lines and Core drift a few pixels apart; he stays put between them.
    const at=stage&&stage.getBoundingClientRect();
    if(at&&at.bottom>0&&at.top<h){
      const x=still?0:Math.round(lean*(innerWidth<761?0:4)),y=still?0:Math.round(Math.max(-1,Math.min(1,(at.top+at.height/2-h/2)/h))*5);
      if(shift!==x+','+y){shift=x+','+y;
        // Set on the two movers only, so nothing else is restyled.
        const lines=stage.querySelector('.hands-lines'),slot=stage.querySelector('.hands-dock');
        lines.style.translate=x+'px '+y+'px';slot.style.translate=-Math.round(x*.6)+'px '+-Math.round(y*.5)+'px';
      }
    }
    const tops=steps.map(s=>s.getBoundingClientRect().top);
    steps.forEach((s,i)=>s.toggleAttribute('data-lit',still||tops[i]<h*.74));
  }
  const later=()=>{if(!queued){queued=true;requestAnimationFrame(follow);}};
  addEventListener('scroll',later,{passive:true});addEventListener('resize',later,{passive:true});later();
  let boot=null,timer=0;
  function endBoot(){clearTimeout(timer);boot?.remove();boot=null;}
  function startBoot(){
    if(!moving()||document.hidden)return;
    try{
      if(sessionStorage.getItem('core-boot'))return;
      sessionStorage.setItem('core-boot','1');
    }catch{return;}
    boot=document.createElement('div');boot.className='boot';boot.setAttribute('aria-hidden','true');
    boot.innerHTML='<i></i><i></i><i></i>';document.body.appendChild(boot);
    timer=setTimeout(endBoot,1200);
  }
  function guard(){if(!moving()){rest();endBoot();}later();}
  if('MutationObserver' in window){
    const watch=new MutationObserver(guard);
    watch.observe(root,{attributes:true,attributeFilter:['data-motion']});
    for(const d of document.querySelectorAll('dialog'))watch.observe(d,{attributes:true,attributeFilter:['open']});
  }
  reduced.addEventListener?.('change',guard);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){rest();endBoot();}});
  startBoot();
})();
