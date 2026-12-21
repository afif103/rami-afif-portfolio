/* Persistent, perspective-projected AI Core and local workflow simulation.
   Canvas 2D is the display surface for original world-space geometry.
   No runtime network dependency or visitor data transmission. */
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const services=['AI workflow automation','RAG & AI assistants','Full-stack AI applications','API & systems integration'];
  const colors=[[116,247,218],[134,187,255],[187,164,255],[255,196,119]];
  function spring(current,velocity,target,dt,omega=18){
    if(dt<=0)return [current,velocity];
    if(dt>.13)return [target,0];
    const delta=current-target,b=velocity+omega*delta,e=Math.exp(-omega*dt);
    return [target+(delta+b*dt)*e,(velocity-omega*b*dt)*e];
  }
  function simulate(scenario){
    if(scenario==='valid')return {stock:4,states:['done','done','done','done'],details:['Received','Quantity: 1','5 → 4','Simulated'],message:'Valid order. Stock updated from 5 to 4. Seller notification simulated.'};
    if(scenario==='missing')return {stock:5,states:['done','hold','hold','idle'],details:['Received','Quantity missing','Hold for review','Not sent'],message:'Missing quantity. Hold for review. Stock stays at 5. No notification was sent.'};
    return {stock:5,states:['idle','idle','idle','idle'],details:['Waiting','Waiting','Waiting','Waiting'],message:'Ready. Each run starts with five items. No real orders or notifications are sent.'};
  }
  function makeDraft(service=-1,outcome='idle'){
    const intro=service>=0?'I’d like to discuss '+['AI workflow automation','RAG and AI assistants','full-stack AI applications','API and systems integration'][service]+'.':'I’d like to discuss a project.';
    const example=service>0&&outcome!=='idle'?'\n'+['','I’d like answers grounded in our documents, with a clear response when evidence is missing.','I want buyer and seller views to stay in sync as orders come in.','I need to prevent duplicate events from triggering the same update twice.'][service]:service===0&&outcome==='missing'?'\nWe need to flag missing information before updating inventory.':service===0&&outcome==='valid'?'\nWe’re interested in automating order processing and inventory updates.':'';
    return 'Hi Rami,\n\n'+intro+example+'\n\nProject goal: \nCurrent workflow and tools: \nTimeline: \n\nThanks!';
  }
  const examples=[
    {name:'Trace an order',summary:'Try a Storefront order with a valid quantity, then see what happens when that detail is missing.',prompt:'Order',choices:['Order one item','Quantity missing'],run:'Run order',labels:['Starting stock','Remaining stock'],steps:['Receive','Validate','Update stock','Notify seller'],start:5,ready:'Each sample starts with five items. No real orders or messages are sent.'},
    {name:'Ask a document',summary:'Choose a question and check whether the sample policy supports an answer.',prompt:'Question',source:'Sample policy, §1. Unused items can be returned within 14 days of delivery.',choices:['What is the return window?','Who pays for shipping?'],run:'Find evidence',labels:['Documents','Matching passages'],steps:['Question','Search','Check source','Answer'],start:1,ready:'This example uses a fixed excerpt and two preset questions. It doesn’t call an AI model.'},
    {name:'Two views, one stock count',summary:'Try a buyer checkout and see the seller’s inventory update from the same data.',prompt:'Purchase',choices:['Buy the last item','Buy two with one left'],run:'Check out',labels:['Buyer view','Seller stock'],steps:['Cart','Availability','Payment','Inventory'],start:'Ready',ready:'One item is available at the start of every run. Payment is simulated.'},
    {name:'Receive a webhook',summary:'Try a new event, then try sending the same event twice. Watch how an event ID prevents a duplicate update.',prompt:'Delivery',choices:['Send event A once','Send event A twice'],run:'Send sample',labels:['Deliveries','Updates applied'],steps:['Receive','Check ID','Apply','Confirm'],start:0,ready:'All events stay in this page. No external system receives a request.'}
  ];
  function runExample(service,choice){
    if(choice!=='valid'&&choice!=='missing'){
      const x=examples[service];
      return {...simulate('idle'),stock:[5,0,1,0][service],before:x.start,message:x.ready};
    }
    if(service===0)return {...simulate(choice),before:5};
    const second=choice==='missing',done=['done','done','done','done'];
    if(service===1){
      const source=examples[1].source;
      const quoted=source.match(/within (\d+ days) of delivery/);
      if(second||!quoted)return {stock:0,before:1,states:['done','done','hold','idle'],details:['Shipping','No match','Unsupported','Withheld'],message:'The policy doesn’t say who pays for shipping. Ask for the shipping policy before answering.'};
      return {stock:1,before:1,states:done,details:['Returns','1 match','§1','Supported'],message:'Return unused items within '+quoted[1]+' of delivery. Source — sample policy, §1.'};
    }
    if(service===2){
      const qty=second?2:1,remaining=1-qty;
      if(remaining<0)return {stock:1,before:'Blocked',states:['done','hold','idle','idle'],details:['2 items','Only 1 left','Skipped','Unchanged'],message:'The buyer cannot order two items. No payment is taken and the seller still has one item.'};
      return {stock:remaining,before:'Sold out',states:done,details:['1 item','In stock','Simulated','Updated'],message:'Checkout complete. The buyer now sees “Sold out” and the seller sees zero available.'};
    }
    const ids=second?['A','A']:['A'],applied=new Set(ids).size;
    return {stock:applied,before:ids.length,states:second?['done','hold','done','done']:done,details:[ids.join(' + '),second?'Repeat found':'New',applied+' update','Received'],message:second?'Both deliveries have the same ID. The duplicate is acknowledged and only one update is applied.':'Event A received. One update applied.'};
  }
  const {paintCore,paintBackground}=typeof module==='object'&&module.exports?require('./core-art.js'):window.CoreArt;
  if(typeof module==='object'&&module.exports){module.exports={spring,simulate,makeDraft,paintCore,paintBackground,runExample};return;}
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)], root=document.documentElement,
    host=$('#moving-core'), orb=$('#core-orb'), canvas=$('#core-canvas'), bg=$('#depth-canvas'),
    dialog=$('#command-dialog'), inquiry=$('#inquiry-dialog'), textarea=$('#inquiry-message'), motionButton=$('#background-motion'),
    menuButton=$('#core-menu-open'), visibilityButton=$('#core-visibility'), hero=$('#ai-core'), demo=$('#workflow-demo'),
    reduced=matchMedia('(prefers-reduced-motion: reduce)'), cards=$$('.service'), links=$$('[data-core-module]');
  if(!host||!orb||!dialog||!demo)return;
  let ctx,bgctx;
  try{ctx=canvas.getContext('2d');bgctx=bg.getContext('2d');}catch{}
  const canDialog=typeof dialog.showModal==='function';
  let current=0,shape=0,previousShape=0,morphStart=0,manualYaw=0,manualPitch=0;
  let motion=!reduced.matches, coreHidden=false, selected=-1, hovered=-1, outcome='idle', time=0, yaw=0,pitch=0;
  let mouse={x:.5,y:.5},pointer=null,drag=null,blockClick=false,drop=null,raf=0,last=0,paintAt=0,bgAt=0,dirty=true;
  let dockId='',scrollUntil=0, pose={x:0,y:0,s:0}, velocity={x:0,y:0,s:0}, target=null,transit=null,layoutDirty=true, autoReturn=null, forceDock=null, copySequence=0, runSequence=0, runTimers=[];
  const rect=id=>{const el=$('[data-core-dock="'+id+'"]');return el&&el.getBoundingClientRect();};
  const visible=(r,top,bottom)=>r&&r.width>0&&r.top>=top&&r.bottom<=bottom;
  function chooseDock(){
    const header=$('.header').getBoundingClientRect(),top=Math.max(0,header.bottom),h=innerHeight,w=document.documentElement.clientWidth;
    const hr=rect('hero'),sr=rect('services'),dr=rect('demo'),cr=rect('contact'),rr=rect('rail'),nr=rect('header');
    const options=[['services',sr],['demo',dr],['contact',cr]];
    // Keep the expanded sphere centred in its slot until it passes the header.
    if(hr.bottom>top+hr.height*.52&&hr.top<h-55){
      const pct=clamp((top-hr.top)/(hr.height*.48),0,1);
      const s=hr.width*(1-.78*pct),mid=hr.left+hr.width/2;
      if(!pct)return ['hero',hr];
      const cy=Math.max(top+s*.5+1,hr.top+hr.height*.5);
      return ['hero',{left:mid-s/2,top:cy-s/2,width:s,height:s}];
    }
    if(visible(dr,top+4,h-4))return ['demo',dr];
    if(visible(cr,top+4,h-4))return ['contact',cr];
    if(forceDock&&forceDock!=='header'&&forceDock!=='rail'){
      const forced=options.find(([id,r])=>id===forceDock&&visible(r,top+2,h-3));if(forced)return forced;
    }
    // The entire reserved slot must be visible before the core can occupy it.
    const matches=options.filter(([,r])=>visible(r,top+2,h-4));
    if(matches.length){matches.sort((a,b)=>Math.abs((a[1].top+a[1].bottom)/2-(h+top)/2)-Math.abs((b[1].top+b[1].bottom)/2-(h+top)/2));return matches[0];}
    if(w>=1320&&visible(rr,top+2,h-4))return ['rail',rr];
    return ['header',nr];
  }
  function asPose(r){return {x:r.left+r.width/2,y:r.top+r.height/2,s:Math.max(44,Math.min(r.width,r.height))};}
  function snap(p){pose={...p};velocity={x:0,y:0,s:0};transit=null;}
  function setTarget(next,id,now){
    const prior=dockId;target=next;dockId=id;
    // Keep long scroll jumps from sweeping an oversized graphic across the copy.
    if(prior!==id&&pose.s>160){
      pose.s=124;
      pose.y=clamp(pose.y,96,Math.max(96,innerHeight-65));
    }
    // Moving between safe spaces: a short curved rail path when there is room,
    // otherwise compact crossfade. Explicit pointer drags travel continuously.
    if(!pose.s||!motion||coreHidden||document.hidden){snap(next);return;}
    if(prior!==id){
      const safeRail=innerWidth>=780&&prior&&next.x>innerWidth*.44&&pose.x>innerWidth*.44;
      const close=Math.hypot(pose.x-next.x,pose.y-next.y)<140;
      if(safeRail||close){
        transit={from:{...pose},start:now,kind:safeRail?'rail':'near',to:id};
      }else{
        transit={from:{...pose},start:now,kind:'fade',to:id};
      }
    }
  }
  function syncLayout(now){
    const [id,r]=chooseDock();if(!r||!r.width)return;
    setTarget(asPose(r),id,now);layoutDirty=false;
  }
  function stylePose(p,opacity=1,travel=false){
    const s=Math.max(44,p.s),x=p.x-s/2,y=p.y-s/2;
    const css='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) scale('+(s/100).toFixed(4)+')';
    if(host.style.transform!==css)host.style.transform=css;
    if(host.style.opacity!==String(opacity))host.style.opacity=String(opacity);
    if(host.dataset.dock!==dockId)host.dataset.dock=dockId;
    const size=s<155?'small':'large';
    if(host.dataset.size!==size)host.dataset.size=size;
    if(host.dataset.transit!==String(travel))host.dataset.transit=String(travel);
  }
  function canAnimate(){return motion&&!document.hidden&&!dialog.open&&!inquiry.open&&!$('#storefront-image-dialog').open;}
  function updatePosition(now,dt){
    if(layoutDirty||!target||now<scrollUntil)syncLayout(now);
    if(!target)return;
    if(drag?.moving){stylePose({x:drag.x,y:drag.y,s:drag.size},1);return;}
    if(!motion||dt>.20||!canAnimate()){snap(target);stylePose(pose);return;}
    if(transit){
      const u=clamp((now-transit.start)/480,0,1),e=u===1?1:1-(1+18*u*.48)*Math.exp(-18*u*.48),f=transit.from;
      if(transit.kind==='fade'){
        // Fade and relocate without passing an interactive target over text.
        if(u<.47){pose={x:f.x,y:f.y,s:f.s*(1-.55*e)};stylePose(pose,1-u/.47,true);}
        else{pose={...target,s:target.s*(.78+.22*u)};stylePose(pose,clamp((u-.47)/.53,0,1),true);}
      }else{
        const pathX=transit.kind==='rail'?innerWidth-Math.max(50,(innerWidth-1312)/4):null,
          x=pathX!==null?(1-e)*(1-e)*f.x+2*(1-e)*e*pathX+e*e*target.x:f.x+(target.x-f.x)*e,
          y=f.y+(target.y-f.y)*e-Math.sin(e*Math.PI)*Math.min(38,Math.abs(target.y-f.y)*.08),
          s=f.s+(target.s-f.s)*e;
        pose={x,y,s};stylePose(pose,.88,true);
      }
      if(u===1){snap(target);stylePose(pose);}return;
    }
    for(const k of ['x','y','s']){if(Math.abs(pose[k]-target[k])>2){pose[k]=target[k];velocity[k]=0;}else{[pose[k],velocity[k]]=spring(pose[k],velocity[k],target[k],dt);}}
    stylePose(pose);
  }
  function resizeCanvas(el,cssW,cssH,limit){
    const scale=Math.min(devicePixelRatio||1,1.7,Math.sqrt(limit/(cssW*cssH)));
    const w=Math.max(1,Math.round(cssW*scale)),h=Math.max(1,Math.round(cssH*scale));
    if(el.width!==w)el.width=w;if(el.height!==h)el.height=h;
    return [w,h];
  }
  function renderCore(now){
    if(!ctx||coreHidden)return;
    // Change drawing buffer only across resolution buckets, not every transit frame.
    const scrolling=now<scrollUntil&&!drag?.moving;
    const sz=drag?.moving?drag.size:pose.s,bucket=scrolling?154:sz>440?650:sz>150?370:150;
    const [w]=resizeCanvas(canvas,bucket,bucket,sz>440?740000:238144);
    const px=pointer?clamp((pointer.x-pose.x)/Math.max(200,pose.s),-1,1):0,py=pointer?clamp((pointer.y-pose.y)/Math.max(200,pose.s),-1,1):0;
    yaw+=(manualYaw+px*.53-yaw)*.16;pitch+=(manualPitch+py*.42-pitch)*.16;
    let next=hovered>=0?hovered+1:dockId==='hero'?0:dockId==='demo'?current+1:selected+1;
    if(drag?.moving)next=drop?(drop.matches('[data-core-module]')?+drop.dataset.coreModule:cards.indexOf(drop))+1:0;
    if(next!==shape){previousShape=shape;shape=next;morphStart=now;host.dataset.shape=String(shape);}
    const u=motion?clamp((now-morphStart)/460,0,1):1;
    try{
      paintCore(ctx,w,time,yaw,pitch,shape,previousShape,u*u*(3-2*u),scrolling||sz<=160);
    }catch{ctx=null;host.dataset.render='static';}
  }
  function renderBG(){
    if(!bgctx)return;
    const [w,h]=resizeCanvas(bg,Math.max(1,innerWidth),Math.max(1,innerHeight),1500000);
    const mid=drag?.moving?drag:pose;
    try{paintBackground(bgctx,w,h,time,mouse,{x:(mid.x||innerWidth*.7)*w/innerWidth,y:(mid.y||innerHeight*.4)*h/innerHeight});}catch{bgctx=null;bg.hidden=true;}
  }
  function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
  function tick(now){
    raf=0;if(document.hidden){last=0;return;}
    const dt=last?(now-last)/1000:0;last=now;
    updatePosition(now,dt);
    const animate=canAnimate();
    if(animate)time+=Math.min(.07,dt)*.71;
    if(dirty||animate&&now-paintAt>=(dockId==='hero'?32:52)){renderCore(now);paintAt=now;}
    if(dirty||animate&&now-bgAt>=66){renderBG();bgAt=now;}
    dirty=false;
    if(animate||drag||transit||layoutDirty)schedule();else last=0;
  }
  function invalidate(){layoutDirty=true;dirty=true;if(!motion&&!document.hidden&&!drag?.moving){syncLayout(performance.now());if(target){snap(target);stylePose(pose);}}schedule();}
  function setMotion(on){motion=on;scrollUntil=0;root.dataset.motion=on?'on':'off';motionButton.title=on?'Pause motion':'Enable motion';motionButton.setAttribute('aria-label',motionButton.title);motionButton.setAttribute('aria-pressed',String(on));if(!on){transit=null;pointer=null;mouse={x:.5,y:.5};yaw=pitch=0;if(demo.dataset.result==='running')renderSimulation($('#order-scenario').value);}invalidate();}
  function setHidden(on){coreHidden=on;host.hidden=on;updateHint();root.toggleAttribute('data-orb-hidden',on);visibilityButton.textContent=on?'Show floating Core':'Hide floating Core';visibilityButton.setAttribute('aria-pressed',String(on));invalidate();}
  function clearDrop(){if(drop)drop.removeAttribute('data-drop');drop=null;}
  function select(index){
    if(!Number.isInteger(index)||index<0||index>=services.length)return;
    selected=index;links.forEach((a,i)=>a.dataset.active=String(i===index));cards.forEach((a,i)=>a.dataset.selected=String(i===index));
    $$('.service .service-choice').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));dirty=true;schedule();
  }
  function openDialog(el,trigger){if(!canDialog)return;cancelDrag();if(el!==dialog&&dialog.open)dialog.close();el._returnFocus=trigger||document.activeElement;if(!el.open)el.showModal();invalidate();}
  function closeDialog(el){if(el.open)el.close();}
  function go(anchor){
    const el=$(anchor);if(!el)return;
    closeDialog(dialog);
    el.scrollIntoView({behavior:motion?'smooth':'instant',block:'start'});
    if(location.hash!==anchor){try{history.pushState(null,'',anchor);}catch{location.hash=anchor;}}
    autoReturn?.(); autoReturn=null;
    let active=true;const timer=setTimeout(()=>{if(active){el.setAttribute('tabindex','-1');el.focus({preventScroll:true});}},motion?520:0);
    autoReturn=()=>{active=false;clearTimeout(timer);};invalidate();
  }
  function setExample(index){
    current=index;select(index);
    const data=examples[index],sel=$('#order-scenario');
    demo.dataset.example=String(index);
    demo.style.setProperty('--tone','rgb('+colors[index].join(',')+')');
    $('#workflow-title').textContent=data.name;$('#demo-summary').textContent=data.summary;
    $('#sample-document').textContent=data.source||'';$('#sample-document').hidden=!data.source;
    $('.workflow-input label').textContent=data.prompt;
    [...sel.options].forEach((o,i)=>o.textContent=data.choices[i]);sel.value='valid';
    $('#run-order').textContent=data.run;$('#before-title').textContent=data.labels[0];$('#after-title').textContent=data.labels[1];
    $$('.trace strong').forEach((e,i)=>e.textContent=data.steps[i]);
    renderSimulation('idle');invalidate();
  }
  function activate(index,fromList=false){
    cancelDrag();closeDialog(dialog);setExample(index);
    const r=demo.getBoundingClientRect();
    if(!fromList||r.top<$('.header').offsetHeight||r.bottom>innerHeight+60)go(innerWidth>1000&&innerHeight>=835?'#services':'#workflow-demo');
  }
  function resetCore(){
    cancelDrag();hovered=-1;setExample(0);forceDock=null;time=0;yaw=pitch=manualYaw=manualPitch=0;
    links.forEach(a=>a.dataset.active='false');setHidden(false);closeDialog(dialog);go('#top');
  }
  function targetAt(x,y){
    for(const e of [...links,...cards]){
      const r=e.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&y>$('.header').getBoundingClientRect().bottom)return e;
    }return null;
  }
  function cancelDrag(){
    if(!drag)return;
    const id=drag.id,was=drag.moving;drag=null;clearDrop();host.dataset.dragging='false';
    if(orb.hasPointerCapture?.(id))try{orb.releasePointerCapture(id);}catch{}
    if(was){blockClick=true;setTimeout(()=>blockClick=false,120);if(target)snap(target);}
    invalidate();
  }
  orb.addEventListener('keydown',e=>{
    if(e.key==='Home')manualYaw=manualPitch=0;
    else if(e.key==='ArrowLeft')manualYaw-=.22;
    else if(e.key==='ArrowRight')manualYaw+=.22;
    else if(e.key==='ArrowUp')manualPitch-=.18;
    else if(e.key==='ArrowDown')manualPitch+=.18;
    else return;
    if(!motion){yaw=manualYaw;pitch=manualPitch;}
    e.preventDefault();dirty=true;schedule();
  });
  orb.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.pointerType==='touch'||!e.isPrimary||coreHidden||dialog.open||inquiry.open)return;
    drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,moving:false,size:Math.min(110,Math.max(74,pose.s*.28))};
    orb.setPointerCapture?.(e.pointerId);
  });
  orb.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moving&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<8)return;
    drag.moving=true;host.dataset.dragging='true';drag.x=e.clientX;drag.y=e.clientY;
    const next=targetAt(e.clientX,e.clientY);if(next!==drop){clearDrop();drop=next;if(drop)drop.dataset.drop='true';}
    dirty=true;schedule();
  });
  orb.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const next=drag.moving?targetAt(e.clientX,e.clientY):null,was=drag.moving;
    cancelDrag();if(was&&next)activate(next.matches('[data-core-module]')?Number(next.dataset.coreModule):cards.indexOf(next));
  });
  orb.addEventListener('lostpointercapture',cancelDrag);orb.addEventListener('pointercancel',cancelDrag);
  orb.addEventListener('click',()=>{if(!blockClick)openDialog(dialog,orb);});
  window.addEventListener('blur',()=>{cancelDrag();pointer=null;});
  for(const ev of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(ev,()=>{if(autoReturn){autoReturn();autoReturn=null;}},{passive:true});
  window.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!motion)return;pointer={x:e.clientX,y:e.clientY};mouse={x:e.clientX/innerWidth,y:e.clientY/innerHeight};},{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer=null;});
  window.addEventListener('scroll',()=>{if(drag)cancelDrag();forceDock=null;
    if(canAnimate()){scrollUntil=performance.now()+100;layoutDirty=true;schedule();}
    else invalidate();},{passive:true});
  window.addEventListener('resize',()=>{cancelDrag();invalidate();},{passive:true});
  window.visualViewport?.addEventListener('resize',invalidate,{passive:true});
  window.addEventListener('hashchange',invalidate);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelDrag();if(raf)cancelAnimationFrame(raf);raf=0;last=0;}else invalidate();});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){e.preventDefault();cancelDrag();}});
  reduced.addEventListener?.('change',e=>setMotion(!e.matches));
  for(const [i,a] of links.entries()){
    a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();hovered=-1;activate(i);});
    a.addEventListener('pointerenter',()=>{hovered=i;dirty=true;schedule();});a.addEventListener('pointerleave',()=>{hovered=-1;dirty=true;schedule();});
    a.addEventListener('focus',()=>{hovered=i;dirty=true;schedule();});a.addEventListener('blur',()=>{hovered=-1;dirty=true;schedule();});
  }
  for(const [i,a] of cards.entries()){
    a.addEventListener('pointerenter',()=>{hovered=i;dirty=true;schedule();});a.addEventListener('pointerleave',()=>{hovered=-1;dirty=true;schedule();});
  }
  for(const b of $$('[data-service-choice]')){b.hidden=false;b.addEventListener('click',()=>activate(Number(b.dataset.serviceChoice),!!b.closest('.service')));}
  function clearRun(){runSequence++;for(const id of runTimers)clearTimeout(id);runTimers=[];$('#run-order').disabled=false;}
  function renderSimulation(scenario){
    clearRun();outcome=scenario;const result=runExample(current,scenario);demo.dataset.result=scenario;$('#start-value').textContent=result.before;$('#remaining-stock').textContent=result.stock;
    $$('.trace li').forEach((li,i)=>{li.dataset.state=result.states[i];li.querySelector('small').textContent=result.details[i];});
    $('#workflow-result').textContent=result.message;dirty=true;schedule();
  }
  $('#run-order').addEventListener('click',()=>{
    select(current);const scenario=$('#order-scenario').value;renderSimulation('idle');
    if(!motion){renderSimulation(scenario);return;}
    const seq=runSequence,result=runExample(current,scenario);$('#run-order').disabled=true;
    $('#workflow-result').textContent='Running sample…';demo.dataset.result='running';
    const stages=$$('.trace li');
    stages.forEach((li,i)=>{
      runTimers.push(setTimeout(()=>{
        if(seq!==runSequence)return;
        li.dataset.state=result.states[i];li.querySelector('small').textContent=result.details[i];
        if(i===2){$('#remaining-stock').textContent=result.stock;$('#start-value').textContent=result.before;}
        if(i===3)renderSimulation(scenario);
      },130+i*210));
    });
  });
  $('#reset-order').addEventListener('click',()=>{$('#order-scenario').value='valid';renderSimulation('idle');});
  $('#order-scenario').addEventListener('change',()=>renderSimulation('idle'));
  $('#trace-entry').addEventListener('click',()=>activate(0));
  function updateEmail(){const v=textarea.value;$('#inquiry-email').href='mailto:rami.afif88@gmail.com?subject='+encodeURIComponent('Project inquiry')+'&body='+encodeURIComponent(v);}
  function openInquiry(service=-1,scenario='idle'){
    if(!canDialog){go('#contact');return;}
    if(service>=0)select(service);
    textarea.value=makeDraft(service,scenario);$('#copy-result').textContent='';updateEmail();openDialog(inquiry,document.activeElement);
  }
  $('#similar-project').addEventListener('click',()=>openInquiry(current,outcome));
  $('#draft-inquiry').addEventListener('click',()=>openInquiry(outcome==='idle'?-1:current,outcome));
  textarea.addEventListener('input',updateEmail);
  $('#copy-inquiry').addEventListener('click',async()=>{
    const seq=++copySequence, value=textarea.value;
    try{await navigator.clipboard.writeText(value);if(seq===copySequence)$('#copy-result').textContent='Message copied.';}
    catch{textarea.focus();textarea.select();$('#copy-result').textContent='Select and copy the message using your device.';}
  });
  menuButton.addEventListener('click',()=>openDialog(dialog,menuButton));
  visibilityButton.addEventListener('click',()=>{setHidden(!coreHidden);});
  $('#core-home').addEventListener('click',resetCore);$('#core-reset').addEventListener('click',resetCore);
  for(const b of $$('[data-close]'))b.addEventListener('click',()=>closeDialog($('#'+b.dataset.close)));
  for(const a of $$('[data-menu-link]'))a.addEventListener('click',()=>closeDialog(dialog));
  for(const el of [dialog,inquiry]){
    el.addEventListener('close',()=>{copySequence++;const prior=el._returnFocus;if(!dialog.open&&!inquiry.open){if(prior?.isConnected&&!prior.closest('dialog')&&!prior.hidden&&prior.getClientRects().length)prior.focus({preventScroll:true});else menuButton.focus({preventScroll:true});}invalidate();});
    el.addEventListener('click',e=>{if(e.target===el){const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();}});
  }
  const imageDialog=$('#storefront-image-dialog');imageDialog.addEventListener('close',invalidate);
  if('MutationObserver' in window)new MutationObserver(invalidate).observe(imageDialog,{attributes:true,attributeFilter:['open']});
  if('ResizeObserver' in window)new ResizeObserver(invalidate).observe(document.body);
  motionButton.addEventListener('click',()=>setMotion(!motion));motionButton.hidden=false;
  menuButton.hidden=!canDialog;$('#draft-inquiry').hidden=!canDialog;$('#similar-project').hidden=!canDialog;
  demo.hidden=false;$('#trace-entry').hidden=false;$('#core-reset').hidden=false;
  root.setAttribute('data-core-ready','');host.hidden=false;hero.dataset.mode=ctx?'interactive':'still';
  host.dataset.render=ctx?'canvas':'static';if(!canDialog){orb.setAttribute('aria-label','Go to services');orb.removeAttribute('aria-haspopup');orb.addEventListener('click',()=>go('#services'));}
  bg.hidden=!bgctx;
  const coarse=matchMedia('(pointer: coarse)');
  function updateHint(){$('#core-hint').textContent=coreHidden?'Choose a service':coarse.matches?'Tap a service to try it':'Drag the Core to a service';}
  coarse.addEventListener?.('change',updateHint);updateHint();
  const navLinks=$$('nav a');
  function highlightNav(){
    const pos=innerHeight*.38;
    navLinks.forEach(a=>{const r=$(a.hash).getBoundingClientRect();if(r.top<=pos&&r.bottom>=pos)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  }
  addEventListener('scroll',highlightNav,{passive:true});highlightNav();
  setMotion(!reduced.matches);setExample(0);links.forEach(a=>a.dataset.active='false');
})();
