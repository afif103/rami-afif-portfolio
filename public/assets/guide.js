/* Virtual guide beside the About portrait and, from a button in the corner of
   the screen, wherever the visitor has scrolled to: one panel and one
   conversation, moved between the two. Prepared answers, shown as a chat that
   lasts while the page is open and, when the answer has a recorded clip, played
   after a tap or a sent message. The clip is the only thing it requests, and
   only then. Nothing stored, nothing played unasked, and no stand-in voice when
   a clip fails. */
(() => {
  'use strict';
  // The answers and the matching live in guide-answers.js; showing and playing
  // them is kept apart, here.
  const data=typeof module==='object'&&module.exports?require('./guide-answers.js'):window.GuideAnswers;
  if(!data)return;
  const {answers,fallback,unsure,match}=data;
  const findAnswer=key=>key==='fallback'?fallback:Object.hasOwn(answers,key)?answers[key]:null;
  // A clip that neither plays on nor ends for this long is given up.
  const STALL=8000;
  // Earlier turns kept on screen.
  const KEEP=30;
  // One audio element, made on the first tap that needs it.
  // on: voice(available), start(), end(reason: 'end', 'stopped' or 'failed').
  function createPlayer({Audio,on={},
    timers={set:(f,ms)=>setTimeout(f,ms),clear:id=>clearTimeout(id)}}){
    let audio=null,muted=false,run=0,active=false,available=!!Audio,watch=null;
    const unwatch=()=>{if(watch!==null)timers.clear(watch);watch=null;};
    const emit=(name,value)=>on[name]?.(value);
    const setAvailable=value=>{if(value!==available){available=value;emit('voice',value);}};
    function finish(reason){
      if(!active)return;
      active=false;run++;unwatch();
      if(reason!=='end')try{audio.pause();}catch{}
      if(reason==='failed')setAvailable(false);
      emit('end',reason);
    }
    const stop=()=>finish('stopped');
    // Call inside the tap: phones allow play() only from one.
    function play(url){
      stop();
      if(!Audio||!url||muted)return 'silent';
      // A clip that failed before gets another try.
      setAvailable(true);
      const mine=++run;
      active=true;
      const current=()=>mine===run&&active;
      // The watchdog: started by the tap, put off each time the clip moves.
      const rearm=()=>{if(!current())return;unwatch();watch=timers.set(()=>{if(current())finish('failed');},STALL);};
      rearm();
      try{
        if(!audio)audio=new Audio();
        audio.onplaying=()=>{if(current()){rearm();emit('start');}};
        audio.ontimeupdate=rearm;
        audio.onended=()=>{if(current())finish('end');};
        audio.onerror=()=>{if(current())finish('failed');};
        // Paused from outside the page (headset, media keys, a phone call).
        audio.onpause=()=>{if(current()&&audio.paused&&!audio.ended)finish('stopped');};
        audio.src=url;
        const started=audio.play();
        started?.catch(()=>{if(current())finish('failed');});
      }catch{finish('failed');}
      return active?'speaking':'silent';
    }
    return {
      play,stop,
      setMuted(value){muted=!!value;if(muted)stop();},
      get muted(){return muted;},
      get speaking(){return active;},
      get available(){return available;}
    };
  }
  if(typeof module==='object'&&module.exports){module.exports={answers,fallback,unsure,findAnswer,createPlayer,STALL,KEEP};return;}

  const $=s=>document.querySelector(s),guide=$('#guide'),portrait=$('.about-portrait');
  if(!guide||!portrait)return;
  const opener=$('#guide-open'),panel=$('#guide-panel'),closer=$('#guide-close'),note=$('#guide-voice-note'),
    answer=$('#guide-answer'),controls=$('#guide-controls'),stopButton=$('#guide-stop'),muteButton=$('#guide-mute'),
    questions=[...guide.querySelectorAll('[data-guide-question]')],
    mainGroup=$('#guide-main'),nextGroup=$('#guide-next'),nextButtons=[...guide.querySelectorAll('[data-guide-next]')],
    draft=$('#guide-draft'),count=$('#guide-count'),form=$('#guide-form'),input=$('#guide-input'),
    // The conversation: earlier turns, then the newest, scrolled inside itself.
    log=$('#guide-log'),thread=$('#guide-thread'),turnModel=$('#guide-turn'),
    asked=$('#guide-asked'),askedWords=$('#guide-asked-words'),heroLink=$('.guide-link'),
    // The corner of the screen: a button, and the panel's other home.
    dock=$('#guide-dock'),fab=$('#guide-fab');
  let floating=false,talking=false;
  // The background measures the words again when they move.
  const wordsMoved=()=>dispatchEvent(new Event('wordsmoved'));
  // The Core's pulse is CSS only; this attribute says when. It shows only while
  // the live Core is between the hands and motion is on (see guide.css).
  // The Core's pulse belongs to About: none while the panel is in the corner.
  const mark=(at,on)=>on?at.setAttribute('data-voice','gentle'):at.removeAttribute('data-voice');
  const pulse=on=>{talking=on;mark(panel,on);mark(portrait,on&&!floating);};
  const moving=()=>document.documentElement.dataset.motion==='on';
  // One wave of light per opening, from the Core through the rings into the
  // panel. It waits until the rings are on screen; the styles do the rest.
  let waveWatch=null,liveWatch=null,waveWait=null;
  const lights=[guide,portrait];
  const unstage=()=>{waveWatch?.disconnect();liveWatch?.disconnect();waveWatch=liveWatch=null;clearTimeout(waveWait);};
  const unwave=()=>{unstage();for(const at of lights)at.removeAttribute('data-wave');};
  function wave(){
    unwave();
    if(!moving()||!window.IntersectionObserver)return;
    waveWatch=new IntersectionObserver(seen=>{
      if(!seen.some(e=>e.isIntersecting))return;
      waveWatch.disconnect();
      // It starts from the Core, so give the live one a moment to arrive.
      const go=()=>{unstage();if(moving())for(const at of lights)at.setAttribute('data-wave','');};
      if(portrait.hasAttribute('data-live'))return go();
      liveWatch=new MutationObserver(()=>{if(portrait.hasAttribute('data-live'))go();});
      liveWatch.observe(portrait,{attributes:true,attributeFilter:['data-live']});
      waveWait=setTimeout(go,1500);
    },{threshold:.9});
    waveWatch.observe($('.about-portrait .emit')||$('.about-portrait-image'));
  }
  // The panel's edge is the last to light, so its end is the end of the wave.
  for(const type of ['animationend','animationcancel'])panel.addEventListener(type,e=>{if(e.animationName==='guide-arrive')unwave();});
  // Read by a screen reader only when the clip is not reading it.
  function announce(on){
    const text=answer.textContent;
    answer.setAttribute('aria-live',on?'polite':'off');
    if(on&&text){answer.textContent='';answer.textContent=text;}
  }
  function showSpeaking(on){stopButton.setAttribute('aria-disabled',String(!on));}
  // Stop and Mute belong to an answer: none before one, none without a voice.
  // Muted, they stay, so that Unmute can always be reached.
  function showControls(available=player.available){
    const show=(available||player.muted)&&spoken;
    if(!show&&controls.contains(document.activeElement))(used&&used!==input&&!used.hidden&&!used.closest?.('[hidden]')?used:panel).focus({preventScroll:true});
    controls.hidden=!show;
  }
  function showVoice(available){
    note.hidden=!available;
    showControls(available);
    wordsMoved();
  }
  // spoken: there is an answer a clip can read. missed: the typed words that
  // got no answer, held only until the next question. heard: the newest clip.
  // older: the clip under way repeats an earlier turn, not the newest answer.
  let used=null,spoken=false,missed='',heard='',heardName='',older=false;
  const player=createPlayer({Audio:window.Audio,
    on:{
      // A failed repeat of an earlier turn leaves the controls and label alone.
      voice(available){showVoice(available||older);},
      start(){pulse(true);},
      end(reason){showSpeaking(false);pulse(false);if(reason==='failed'&&!older)announce(true);}
    }});
  // Where latest() left the log, and where the reader is since: still there, at
  // the end, or somewhere they scrolled to themselves.
  let placed=0,reading='turn';
  log?.addEventListener('scroll',()=>{
    reading=Math.abs(log.scrollTop-placed)<4?'turn':log.scrollHeight-log.clientHeight-log.scrollTop<4?'end':'away';
  },{passive:true});
  // The newest turn: the visitor's words at the top of the log if it is long,
  // otherwise everything down to the newest answer and what can be tapped next.
  function latest(){
    if(!log||asked.hidden)return;
    let top=asked.offsetTop-6;
    // Unsure: in a short conversation the first suggestion matters more than
    // the words above it.
    const first=nextButtons[0];
    if(heard===unsure.clip&&!nextGroup.hidden)top=Math.max(top,first.offsetTop+first.offsetHeight+4-log.clientHeight);
    log.scrollTop=Math.max(0,top);
    placed=log.scrollTop;reading='turn';
  }
  // In About: bring the hands and the panel on screen together, hands first.
  // After a question the box to type in comes first, but the visitor's words
  // are never pushed off the top.
  function reveal(after){
    latest();
    const slot=$('.hands-dock'),frame=$('.about-portrait-image');
    let top=slot?.getBoundingClientRect().width?slot.getBoundingClientRect().top:null;
    if(top===null){const r=frame.getBoundingClientRect();top=r.top+r.height*.45;}
    const head=$('.header').getBoundingClientRect().bottom,bottom=panel.getBoundingClientRect().bottom+8;
    let by=Math.min(Math.max(0,bottom-innerHeight+8),top-head-8);
    if(after)by=Math.min(Math.max(0,bottom-innerHeight),Math.max(asked.getBoundingClientRect().top,log.getBoundingClientRect().top)-head-8);
    if(Math.abs(by)>1)window.scrollBy({top:by,behavior:document.documentElement.dataset.motion==='off'?'instant':'smooth'});
  }
  // The button glows the first time it scrolls into view, once per page load.
  // Opening the guide, or motion being off at that moment, uses the chance up.
  let watcher=null;
  const unglow=()=>opener.classList.remove('guide-glow');
  const spent=()=>{watcher?.disconnect();watcher=null;};
  // Cancelled covers motion being paused mid-glow: it must not start again.
  opener.addEventListener('animationend',unglow);
  opener.addEventListener('animationcancel',unglow);
  // Opens in About, bringing the conversation home if it is in the corner.
  function open(){
    runs=2;spent();unglow();heroLink?.classList.remove('guide-pulse');
    if(floating){leaveCorner();mark(portrait,talking);}
    panel.hidden=false;opener.hidden=true;opener.setAttribute('aria-expanded','true');
    // With a conversation already, the box to type in comes into view.
    wordsMoved();wave();reveal(asked.hidden===false);
    // Focus the panel, not the box, so that no phone keyboard pops up unasked.
    panel.focus({preventScroll:true});
    place();
  }
  // A change of height above the screen is taken out of the scroll, so that
  // nothing in view moves. Measured, as the browser may have done some of it.
  function steady(change){
    const after=$('#experience'),root=document.documentElement;
    if(!after||guide.getBoundingClientRect().top>=0)return change();
    const was=root.style.overflowAnchor;root.style.overflowAnchor='none';
    const before=after.getBoundingClientRect().top;change();
    const by=after.getBoundingClientRect().top-before;
    if(by)window.scrollBy({top:by,behavior:'instant'});
    root.style.overflowAnchor=was;
  }
  // The same panel in the corner. It scrolls only to keep the view where it was.
  function openCorner(){
    runs=2;spent();unglow();heroLink?.classList.remove('guide-pulse');unwave();
    const move=()=>{
      // Open in About and scrolled past: About gets its button back.
      if(!panel.hidden){opener.hidden=false;opener.setAttribute('aria-expanded','false');}
      dock.appendChild(panel);panel.hidden=false;
    };
    floating=true;mark(portrait,false);
    if(panel.hidden)move();else steady(move);
    fab.hidden=true;fab.setAttribute('aria-expanded','true');
    fitKeyboard();wordsMoved();
    panel.focus({preventScroll:true});
    latest();
  }
  function leaveCorner(){
    floating=false;guide.appendChild(panel);fab.setAttribute('aria-expanded','false');fitKeyboard();
  }
  // A phone keyboard covers the bottom of the page: the panel sits above it.
  function fitKeyboard(){
    const view=window.visualViewport;
    if(!dock||!view)return;
    const up=floating&&view.scale<1.01;
    dock.style.setProperty('--under',up?Math.max(0,innerHeight-view.height-view.offsetTop)+'px':'0px');
    if(up)dock.style.setProperty('--seen',view.height+'px');else dock.style.removeProperty('--seen');
  }
  // What the corner button must not take a tap from: the page's controls and the
  // floating Core.
  // The small honest line under each project card is kept readable the same way,
  // and for it any overlap counts: a few hidden words change what it says.
  const CONTROLS='main a,main button,main select,main input,.try-action small,.footer a,#core-orb';
  const box=at=>at.getBoundingClientRect();
  // The button's one soft glow. It is used up once seen; cut short, it may run
  // one more time. Opening the guide uses it up too.
  let runs=0;
  // Its place, size and words are the stylesheet's alone. Over a control it only
  // fades and lets the tap through (not with the keyboard on it: see guide.css).
  // The Core takes taps inside its circle only; a graze of its rim does not count.
  const round=(a,b)=>{
    const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;
    return Math.hypot(Math.max(a.left-x,x-a.right,0),Math.max(a.top-y,y-a.bottom,0))<(b.right-b.left)/2-3;
  };
  // A control counts when the button is over its centre or over more than a
  // third of it: a corner of a wide row or a big picture does not.
  const covers=(a,b)=>{
    const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
    if(w<=0||h<=0)return false;
    const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;
    return (x>=a.left&&x<=a.right&&y>=a.top&&y<=a.bottom)||w*h>b.width*b.height/3;
  };
  const touches=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
  // The small project links under the cards are treated like that line.
  const whole=at=>at.tagName==='SMALL'||!!at.matches?.('.try-link');
  const under=()=>{
    const a=box(fab);
    return a.width>0&&[...document.querySelectorAll(CONTROLS)].some(at=>{
      const b=box(at);
      return b.width>0&&(at.id==='core-orb'?round(a,b):whole(at)?touches(a,b):covers(a,b))&&getComputedStyle(at).visibility!=='hidden';
    });
  };
  // Over those a faint button still hides words: it is marked, and on a phone
  // the styles take it off the screen altogether.
  const onLine=()=>{
    const a=box(fab);
    return [...document.querySelectorAll(CONTROLS)].some(at=>whole(at)&&box(at).width>0&&touches(a,box(at)));
  };
  // Fade first; a tap goes through only once the fade is over.
  const FADE=160;
  let through=0;
  function fade(on){
    if(on===fab.classList.contains('guide-under'))return;
    clearTimeout(through);
    if(on){fab.classList.add('guide-under');through=setTimeout(()=>fab.classList.add('guide-through'),FADE);}
    else{fab.classList.remove('guide-under');fab.classList.remove('guide-through');fab.classList.remove('guide-clear');}
  }
  // Is About's own copy of the guide (the panel or its button) about half on
  // screen, or filling half of the screen?
  const aboutSeen=()=>{
    const about=box(panel.hidden?opener:panel),head=box($('.header')).bottom;
    const seen=Math.min(about.bottom,innerHeight)-Math.max(about.top,head);
    return seen>0&&seen>=Math.min(about.bottom-about.top,innerHeight-head)/2;
  };
  // rest: the page has stopped. Only then does the button fade; while the page
  // moves it can only come back, so it never flickers.
  function place(rest){
    if(!dock)return;
    if(floating){fab.hidden=true;return;}
    const home=panel.hidden?opener:panel;
    if(aboutSeen()){
      // About has its own: the keyboard goes there rather than nowhere.
      if(document.activeElement===fab)home.focus({preventScroll:true});
      fab.hidden=true;return;
    }
    if(fab.hidden){fab.hidden=false;fade(false);}
    const faded=fab.classList.contains('guide-under'),now=(rest||faded)&&under();
    if(faded&&!now)fade(false);
    if(rest&&now)fade(true);
    if(now)fab.classList[onLine()?'add':'remove']('guide-clear');
    if(rest&&!now&&runs<2&&!document.hidden&&moving()&&!fab.classList.contains('guide-beckon')){runs++;fab.classList.add('guide-beckon');}
  }
  // Up to three follow-up or "Did you mean" buttons, in buttons already there.
  function offer(ids){
    // Never a question that is already on screen among the main ones.
    if(!mainGroup.hidden)ids=ids.filter(id=>!questions.some(q=>q.dataset.guideQuestion===id));
    nextButtons.forEach((button,i)=>{
      const found=findAnswer(ids[i]);
      button.hidden=!found;button.dataset.guideNext=found?ids[i]:'';button.textContent=found?found.question:'';
    });
    nextGroup.hidden=!ids.length;
  }
  function clear(){
    answer.textContent='';count.textContent='';draft.hidden=true;mainGroup.hidden=false;offer([]);
  }
  // The turn on screen joins the earlier ones, with a button to hear it again.
  function keep(){
    if(!thread||!answer.textContent)return;
    const old=turnModel.content.firstElementChild.cloneNode(true);
    old.querySelector('.guide-asked span:last-child').textContent=askedWords.textContent;
    old.querySelector('.guide-reply span').textContent=answer.textContent;
    const again=old.querySelector('.guide-replay');
    again.dataset.clip=heard;
    again.setAttribute('aria-label','Play this answer again: '+heardName);
    again.addEventListener('click',()=>{used=again;older=true;showSpeaking(player.play(again.dataset.clip)!=='silent');});
    // "One of these questions" has none under it later: no repeating that.
    if(heard===unsure.clip)again.remove();
    thread.appendChild(old);
    while(thread.children.length>KEEP)thread.firstElementChild.remove();
  }
  // A new turn: the visitor's words, typed or tapped, as plain text.
  function turn(words){
    player.stop();keep();clear();missed='';
    askedWords.textContent=words;asked.hidden=false;
  }
  function close(){
    player.stop();unwave();
    const corner=floating;
    if(corner)leaveCorner();
    // Back to the button, without pulling the page there from somewhere else.
    const box=guide.getBoundingClientRect(),seen=box.bottom>0&&box.top<innerHeight;
    input.value='';panel.hidden=true;opener.hidden=false;opener.setAttribute('aria-expanded','false');
    wordsMoved();
    // Opened from the corner: back there, or to About's button if that is what
    // is on screen now.
    if(!corner)opener.focus({preventScroll:!seen});
    else if(aboutSeen())opener.focus({preventScroll:true});
    else{fab.hidden=false;fab.focus({preventScroll:true});}
    place(true);
  }
  // Shows a prepared answer and, inside the tap, plays its clip.
  function say(found,next,clip=found.clip){
    // Play first: the result says whether a screen reader should read the text.
    older=false;
    const result=player.play(clip);
    spoken=true;heard=clip;heardName=found.question||found.text;
    answer.setAttribute('aria-live',result==='silent'?'polite':'off');
    answer.textContent=found.text;
    // The follow-ups stand in for the main questions under the newest answer.
    mainGroup.hidden=next.length>0;offer(next);
    showSpeaking(result!=='silent');showControls();
  }
  const settled=()=>{wordsMoved();floating?latest():reveal(true);};
  // A button may name its own clip; otherwise the answer's clip is played.
  function ask(button,key){
    const found=findAnswer(key);
    if(!found)return;
    used=button;
    turn(found.question);say(found,found.next,button.dataset.guideClip||found.clip);settled();
  }
  // Uncertain: questions to choose from, and the guide says so.
  function choose(ids){
    say(unsure,[]);
    // The suggestions stand in for the main questions, so nothing shows twice.
    mainGroup.hidden=true;offer(ids);
    const shown=nextButtons.filter(button=>!button.hidden).length;
    count.textContent=shown+(shown===1?' suggestion':' suggestions');
  }
  // Nothing to offer: the fallback.
  const unknown=()=>say(fallback,[]);
  // Typed words are matched here and go nowhere. The last question is shown back
  // to the person who typed it, as plain text, and is never spoken.
  function typed(event){
    event.preventDefault();
    const words=input.value.trim();
    if(!words)return input.focus();
    const result=match(words);
    used=input;
    turn(words);
    // Only a question's label or a known way of asking it answers.
    if(result.type==='label'||result.type==='alias'){const found=findAnswer(result.id);say(found,found.next);}
    else{
      if(result.type==='suggest')choose(result.ids);else unknown();
      // None of the buttons may fit: the words can go into a message instead.
      missed=words;draft.hidden=$('#draft-inquiry')?.hidden!==false;
    }
    input.value='';
    // On touch, let the keyboard go so that the answer can be seen, and leave
    // focus on what can be tapped next rather than nowhere.
    if(window.matchMedia?.('(pointer: coarse)').matches)
      (!nextGroup.hidden?nextButtons[0]:!draft.hidden?draft:!controls.hidden?stopButton:panel).focus({preventScroll:true});
    settled();
  }
  // Puts the words into the site's own message draft, for the visitor to check.
  function toDraft(){
    const opening=$('#draft-inquiry'),message=$('#inquiry-message'),words=missed;
    if(!opening||!message||!words)return;
    player.stop();
    opening.click();
    const line='My question: '+words;
    message.value=message.value.includes('\n\nThanks!')?message.value.replace('\n\nThanks!',()=>'\n'+line+'\n\nThanks!'):message.value+'\n'+line;
    message.dispatchEvent(new Event('input',{bubbles:true}));
  }
  // The links on the first screen and in the Core menu are plain #about links;
  // with the script they open the guide as well.
  function arrive(){
    if(panel.hidden||floating)open();
    else{reveal(asked.hidden===false);panel.focus({preventScroll:true});}
  }
  for(const link of document.querySelectorAll('[data-guide-link]'))link.addEventListener('click',e=>{
    if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    try{if(location.hash!=='#about')history.pushState(null,'','#about');}catch{}
    // In the menu, wait for the dialog to close and hand focus back first.
    const dialog=link.closest('dialog');
    if(dialog)dialog.addEventListener('close',arrive,{once:true});else arrive();
  });
  opener.addEventListener('click',open);
  closer.addEventListener('click',close);
  for(const button of questions)button.addEventListener('click',()=>{
    ask(button,button.dataset.guideQuestion);
    // The main questions have stepped aside: the keyboard goes to what took
    // their place, not nowhere.
    if(!nextGroup.hidden)nextButtons[0].focus({preventScroll:true});
  });
  for(const button of nextButtons)button.addEventListener('click',()=>{
    const id=button.dataset.guideNext;
    ask(button,id);
    // The buttons now name other questions: put focus back on the first, or,
    // with none to follow, among the main questions.
    (nextGroup.hidden?questions.find(q=>q.dataset.guideQuestion===id)||questions[0]:nextButtons[0]).focus({preventScroll:true});
  });
  // A held Enter acts once: focus moves to the next button, in the panel or back
  // on the one that opens it, which must not be pressed by the repeats.
  for(const at of [panel,opener,fab])at?.addEventListener('keydown',e=>{if(e.repeat&&e.key==='Enter')e.preventDefault();});
  form.addEventListener('submit',typed);
  draft.addEventListener('click',toDraft);
  stopButton.addEventListener('click',()=>player.stop());
  muteButton.addEventListener('click',()=>{
    player.setMuted(!player.muted);muteButton.textContent=player.muted?'Unmute':'Mute';
    // Muted, there is nothing to repeat: the replay buttons are put away.
    if(player.muted)panel.setAttribute('data-muted','');else panel.removeAttribute('data-muted');
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||panel.hidden||document.querySelector('dialog[open]'))return;
    // Only from inside the guide: elsewhere the key is not about it.
    if(!guide.contains(document.activeElement)&&!panel.contains(document.activeElement))return;
    e.preventDefault();close();
  });
  const quiet=()=>player.stop();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();});
  addEventListener('pagehide',quiet);
  // The guide hushes when any dialog opens, whoever opens it.
  new MutationObserver(changes=>{if(changes.some(c=>c.target.matches('dialog[open]')))quiet();})
    .observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  showVoice(player.available);showSpeaking(false);
  guide.hidden=false;wordsMoved();
  if(dock){
    dock.hidden=false;fab.addEventListener('click',openCorner);
    // Focus stays on the button after Escape, and the keyboard's full-strength
    // look with it: a mouse or a finger on the page lets the fade work again.
    const pointing=()=>fab.classList.add('guide-mouse'),keys=()=>fab.classList.remove('guide-mouse');
    for(const type of ['wheel','pointerdown','touchstart'])addEventListener(type,pointing,{passive:true});
    addEventListener('keydown',keys);
    fab.addEventListener('animationend',e=>{if(e.animationName==='guide-beckon')runs=2;fab.classList.remove('guide-beckon');});
    // Cut short: seen if it had reached full light.
    fab.addEventListener('animationcancel',e=>{if(e.elapsedTime>=.9)runs=2;fab.classList.remove('guide-beckon');});
    // A look in the next frame, and a settled one when things have been still.
    let due=false,settle=0;
    const look=()=>{if(!due){due=true;setTimeout(()=>{due=false;place();},16);}};
    const rest=()=>{clearTimeout(settle);settle=setTimeout(()=>{settle=0;place(true);},180);};
    const later=()=>{look();rest();};
    for(const type of ['scroll','focusin','click','hashchange','wordsmoved','resize','load'])addEventListener(type,later,{passive:true});
    document.addEventListener('close',later,true);
    document.fonts?.ready.then(later);
    if(window.ResizeObserver)new window.ResizeObserver(later).observe($('#main'));
    addEventListener('resize',fitKeyboard);
    for(const type of ['resize','scroll'])window.visualViewport?.addEventListener(type,fitKeyboard);
    // A change of visible height keeps the newest turn and its first suggestion
    // in sight, or the end if the reader was there; scrolled away, they stay put.
    window.visualViewport?.addEventListener('resize',()=>{
      if(!floating)return;
      if(reading==='turn')latest();else if(reading==='end')log.scrollTop=log.scrollHeight;
    });
    const core=$('#moving-core');
    if(core)new MutationObserver(()=>{look();if(!settle)rest();}).observe(core,{attributes:true,attributeFilter:['data-dock','hidden','data-size','style']});
    place(true);later();
  }
  // The dot on the first screen pulses until the guide is opened; nothing of the
  // guide moves while it is off screen.
  heroLink?.classList.add('guide-pulse');
  if(window.IntersectionObserver){
    const near=new IntersectionObserver(seen=>{for(const e of seen)e.target.toggleAttribute('data-onscreen',e.isIntersecting);});
    for(const at of [heroLink,panel])if(at)near.observe(at);
    watcher=new IntersectionObserver(seen=>{
      if(!seen.some(e=>e.isIntersecting))return;
      spent();
      if(document.documentElement.dataset.motion==='on')opener.classList.add('guide-glow');
    },{threshold:.9});
    watcher.observe(opener);
  }
})();
