/* Virtual guide beside the About portrait: prepared answers, shown as text and,
   when the answer has a recorded clip, played after a tap. The clip is the only
   thing it requests, and only on that tap. Nothing stored, nothing played
   without a tap, and no stand-in voice when a clip fails. */
(() => {
  'use strict';
  // The answers and the matching live in guide-answers.js; showing and playing
  // them is kept apart, here.
  const data=typeof module==='object'&&module.exports?require('./guide-answers.js'):window.GuideAnswers;
  if(!data)return;
  const {answers,fallback,match}=data;
  const findAnswer=key=>key==='fallback'?fallback:Object.hasOwn(answers,key)?answers[key]:null;
  // A clip that neither plays on nor ends for this long is given up.
  const STALL=8000;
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
  if(typeof module==='object'&&module.exports){module.exports={answers,fallback,findAnswer,createPlayer,STALL};return;}

  const $=s=>document.querySelector(s),guide=$('#guide'),portrait=$('.about-portrait');
  if(!guide||!portrait)return;
  const opener=$('#guide-open'),panel=$('#guide-panel'),closer=$('#guide-close'),note=$('#guide-voice-note'),
    answer=$('#guide-answer'),controls=$('#guide-controls'),stopButton=$('#guide-stop'),muteButton=$('#guide-mute'),
    questions=[...guide.querySelectorAll('[data-guide-question]')],
    mainGroup=$('#guide-main'),nextGroup=$('#guide-next'),nextButtons=[...guide.querySelectorAll('[data-guide-next]')],
    draft=$('#guide-draft'),count=$('#guide-count'),form=$('#guide-form'),input=$('#guide-input'),
    asked=$('#guide-asked'),askedWords=$('#guide-asked-words'),heroLink=$('.guide-link');
  // The background measures the words again when they move.
  const wordsMoved=()=>dispatchEvent(new Event('wordsmoved'));
  // The Core's pulse is CSS only; this attribute says when. It shows only while
  // the live Core is between the hands and motion is on (see guide.css).
  const pulse=on=>{for(const at of [portrait,panel])on?at.setAttribute('data-voice','gentle'):at.removeAttribute('data-voice');};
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
  function showControls(available=player.available){
    const show=available&&spoken;
    if(!show&&controls.contains(document.activeElement))(used&&used!==input&&!used.hidden?used:panel).focus({preventScroll:true});
    controls.hidden=!show;
  }
  function showVoice(available){
    note.hidden=!available;
    showControls(available);
    wordsMoved();
  }
  // spoken: what is on screen is an answer a clip can read. missed: the typed
  // words that got no answer, held only until the next question.
  let used=null,spoken=false,missed='';
  const player=createPlayer({Audio:window.Audio,
    on:{
      voice:showVoice,
      start(){pulse(true);},
      end(reason){showSpeaking(false);pulse(false);if(reason==='failed')announce(true);}
    }});
  // Keep the hands and the answer (before one, the panel) on screen together,
  // hands first. The questions sit below the answer, so more of them never push
  // it away from the hands.
  function reveal(typing){
    const slot=$('.hands-dock'),frame=$('.about-portrait-image');
    let top=slot?.getBoundingClientRect().width?slot.getBoundingClientRect().top:null;
    if(top===null){const r=frame.getBoundingClientRect();top=r.top+r.height*.45;}
    const end=!controls.hidden?controls:answer.textContent?answer:panel;
    // What can be tapped next comes along too, when there is room under the hands.
    const at=document.activeElement,asked=Math.max(questions.includes(at)?at.getBoundingClientRect().bottom:0,
      !draft.hidden?draft.getBoundingClientRect().bottom:!nextGroup.hidden?nextGroup.getBoundingClientRect().bottom:0);
    const head=$('.header').getBoundingClientRect().bottom,bottom=Math.max(end.getBoundingClientRect().bottom,asked)+8;
    let by=Math.min(Math.max(0,bottom-innerHeight+8),top-head-8);
    // After typing, the box, their words and the start of the answer come first.
    // Suggested questions come along whole, even if the hands give up some room.
    if(typing){
      const least=Math.max(answer.getBoundingClientRect().top+56,nextGroup.hidden?0:nextGroup.getBoundingClientRect().bottom+8)-innerHeight;
      by=Math.min(Math.max(by,least),form.getBoundingClientRect().top-head-8);
    }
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
  function open(){
    spent();unglow();heroLink?.classList.remove('guide-pulse');
    panel.hidden=false;opener.hidden=true;opener.setAttribute('aria-expanded','true');
    wordsMoved();wave();reveal();
    // Focus the panel, not the box, so that no phone keyboard pops up unasked.
    panel.focus({preventScroll:true});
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
    spoken=false;missed='';answer.textContent='';count.textContent='';asked.hidden=true;askedWords.textContent='';draft.hidden=true;mainGroup.hidden=false;offer([]);
  }
  function close(){
    player.stop();unwave();
    // Back to the button, without pulling the page there from somewhere else.
    const box=guide.getBoundingClientRect(),seen=box.bottom>0&&box.top<innerHeight;
    clear();input.value='';controls.hidden=true;panel.hidden=true;opener.hidden=false;opener.setAttribute('aria-expanded','false');
    wordsMoved();opener.focus({preventScroll:!seen});
  }
  // Shows a prepared answer and, inside the tap, plays its clip.
  function say(found,next,clip=found.clip){
    player.stop();clear();
    // Play first: the result says whether a screen reader should read the text.
    const result=player.play(clip);
    spoken=true;
    answer.setAttribute('aria-live',result==='silent'?'polite':'off');
    answer.textContent=found.text;
    offer(next);showSpeaking(result!=='silent');showControls();
  }
  const settled=typing=>{wordsMoved();reveal(typing);};
  // A button may name its own clip; otherwise the answer's clip is played.
  function ask(button,key){
    const found=findAnswer(key);
    if(!found)return;
    used=button;
    say(found,found.next,button.dataset.guideClip||found.clip);settled();
  }
  // Uncertain: questions to choose from, and nothing is spoken.
  function choose(ids){
    player.stop();clear();
    answer.setAttribute('aria-live','polite');answer.textContent='Did you mean…?';
    // The suggestions stand in for the main questions, so nothing shows twice.
    mainGroup.hidden=true;offer(ids);showControls();
    const shown=nextButtons.filter(button=>!button.hidden).length;
    count.textContent=shown+(shown===1?' suggestion':' suggestions');
  }
  // Nothing to offer: the fallback, as text only.
  function unknown(){
    player.stop();clear();
    answer.setAttribute('aria-live','polite');answer.textContent=fallback.text;showControls();
  }
  // Typed words are matched here and go nowhere. The last question is shown back
  // to the person who typed it, as plain text, and is never spoken.
  function typed(event){
    event.preventDefault();
    const words=input.value.trim();
    if(!words)return input.focus();
    const result=match(words);
    used=input;
    // Only a question's own label answers; anything else is silent until a tap.
    if(result.type==='label'){const found=findAnswer(result.id);say(found,found.next);}
    else{
      if(result.type==='suggest')choose(result.ids);else unknown();
      // None of the buttons may fit: the words can go into a message instead.
      missed=words;draft.hidden=$('#draft-inquiry')?.hidden!==false;
    }
    input.value='';askedWords.textContent=words;asked.hidden=false;
    // On touch, let the keyboard go so that the answer can be seen, and leave
    // focus on what can be tapped next rather than nowhere.
    if(window.matchMedia?.('(pointer: coarse)').matches)
      (!nextGroup.hidden?nextButtons[0]:!draft.hidden?draft:!controls.hidden?stopButton:panel).focus({preventScroll:true});
    settled(true);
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
    if(panel.hidden)open();
    else{reveal();panel.focus({preventScroll:true});}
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
  for(const button of questions)button.addEventListener('click',()=>ask(button,button.dataset.guideQuestion));
  for(const button of nextButtons)button.addEventListener('click',()=>{
    const id=button.dataset.guideNext;
    ask(button,id);
    // The buttons now name other questions: put focus back on the first, or,
    // with none to follow, among the main questions.
    (nextGroup.hidden?questions.find(q=>q.dataset.guideQuestion===id)||questions[0]:nextButtons[0]).focus({preventScroll:true});
  });
  form.addEventListener('submit',typed);
  draft.addEventListener('click',toDraft);
  stopButton.addEventListener('click',()=>player.stop());
  muteButton.addEventListener('click',()=>{
    player.setMuted(!player.muted);muteButton.textContent=player.muted?'Unmute':'Mute';
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||panel.hidden||document.querySelector('dialog[open]'))return;
    // Only from inside the guide: elsewhere the key is not about it.
    if(!guide.contains(document.activeElement))return;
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
