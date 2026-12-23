/* The virtual guide's prepared answers and the handling of typed questions.
   Typed words never get an answer unless they are a question button's own
   label; otherwise the closest buttons are offered, or nothing.
   Everything here runs in the browser: typed words are compared with the word
   lists below and are never sent or stored by this file. The page (guide.js)
   shows the visitor's last question back to them as plain text. */
(() => {
  'use strict';
  const entry=(question,clip,next,text)=>({question,clip,next:next?next.split(' '):[],text});
  // next: the follow-up buttons offered after the answer. Clip paths are written
  // out whole because the single-file preview replaces them one by one.
  const answers={
    who:entry('Who is Rami?','/assets/voice/who.mp3','services experience built','Hi, I’m Rami’s virtual guide. Rami is an AI and automation engineer in Zamboanga City, Philippines. He builds full-stack AI applications and automates the work between systems.'),
    services:entry('What services does Rami offer?','/assets/voice/services.mp3','cost demos start','Rami offers four services: workflow automation, RAG and AI assistants, full-stack AI applications, and API integration. You can try a demo of each one on this page.'),
    built:entry('What has Rami built?','/assets/voice/built.mp3','live tools aicoding','Rami built a multi-tenant storefront and POS system and an AI productivity engine. Both were deployed before but aren’t live now. He also built a RAG and agents platform as a personal learning project, and he’s working on a meeting assistant prototype.'),
    experience:entry('What is Rami’s experience?','/assets/voice/experience.mp3','education tools built','Rami is an independent contractor working on a financial data-to-article pipeline. Before that, he built his own AI applications and spent 12 years coordinating projects and operations.'),
    tools:entry('Which tools does Rami use?','/assets/voice/tools.mp3','aicoding built services','Mainly Python, FastAPI, Next.js, PostgreSQL, LangGraph and AWS.'),
    cost:entry('How much does it cost?','/assets/voice/cost.mp3','start duration terms','It depends on what you need. Tell Rami about your project, and he can discuss the scope and price with you.'),
    start:entry('How do we start?','/assets/voice/start.mp3','contact cost duration','Tell Rami what takes time today, which tools you use, and what you want to improve. Tap Start a project to write your message.'),
    workflow:entry('What is workflow automation?','/assets/voice/workflow.mp3','demos connect cost','Rami designs workflows that connect your data, AI and human review, with validation and error handling. You can try a sample order on this page.'),
    rag:entry('What is RAG?','/assets/voice/rag.mp3','demos business cost','RAG lets an AI assistant search your documents before it answers. Rami builds document search, AI assistants and agent workflows.'),
    webapp:entry('Can Rami build a website or app?','/assets/voice/webapp.mp3','built cost duration','Rami builds web applications, dashboards and prototypes. For a mobile app, please ask him directly.'),
    connect:entry('Can Rami connect my tools?','/assets/voice/connect.mp3','workflow demos start','Rami connects existing services and data sources, and tests what happens when something fails.'),
    business:entry('What can AI do for my business?','/assets/voice/business.mp3','workflow rag start','It can connect your systems, search your documents and reduce repeated work. Tell Rami what takes time today.'),
    demos:entry('How do I try the demos?','/assets/voice/demos.mp3','services workflow start','Go to Services, choose one, and test it with sample data in your browser.'),
    live:entry('Can I see Rami’s work live?','/assets/voice/live.mp3','built demos reviews','The storefront and productivity engine aren’t live now, but you can view their source code on GitHub.'),
    reviews:entry('Are there client reviews?','/assets/voice/reviews.mp3','built experience contact','There are no client reviews on this site yet. You can look at Rami’s projects, source code and experience.'),
    aicoding:entry('Does Rami use AI to code?','/assets/voice/aicoding.mp3','tools built experience','Yes. Rami uses AI coding tools to speed up the work, together with clear specifications, testing and reviews.'),
    education:entry('What is Rami’s education?','/assets/voice/education.mp3','experience tools who','Rami has a degree in Computer Engineering from Universidad de Zamboanga. His certifications include DataCamp’s Associate AI Engineer for Developers.'),
    privacy:entry('Is this private?','/assets/voice/privacy.mp3','contact real start','What you type here stays in your browser. Rami sees it only if you send him a message.'),
    freelance:entry('Is Rami open to freelance work or a job?','/assets/voice/freelance.mp3','experience contact where','Yes. Rami welcomes freelance projects and AI engineering opportunities. Ask him about his current availability.'),
    duration:entry('How long does a project take?','/assets/voice/duration.mp3','start cost terms','It depends on the project. Tell Rami what you need and when, and he can discuss the timing.'),
    terms:entry('What about payment, contracts, meetings or support?','/assets/voice/terms.mp3','contact start duration','Please discuss those details with Rami directly.'),
    where:entry('Where is Rami?','/assets/voice/where.mp3','contact who freelance','Zamboanga City, Philippines, on Philippine time, 8 hours ahead of UTC.'),
    contact:entry('How do I contact Rami?','/assets/voice/contact.mp3','start where freelance','Tap Start a project, or use the email in Contact. His résumé, GitHub and LinkedIn are linked on this page.'),
    hello:entry('Hello','/assets/voice/hello.mp3','who services start','Hello! I’m Rami’s virtual guide. Ask me about his services, projects, experience or how to start.'),
    real:entry('Are you real?','/assets/voice/real.mp3','privacy who contact','I’m not a live person or a live AI chat. I give prepared answers with an AI voice.'),
    thanks:entry('Thank you','/assets/voice/thanks.mp3','start contact','You’re welcome! When you’re ready, tap Start a project.'),
    core:entry('What is the glowing Core?','/assets/voice/core.mp3','services demos','It’s an interactive AI Core. Tap it to explore Rami’s services.'),
    house:entry('Can Rami build my house?','/assets/voice/house.mp3','services webapp contact','Rami offers software, AI and automation here. He doesn’t offer building or contracting services.')
  };
  const fallback=entry('','/assets/voice/fallback.mp3','','I don’t have an answer for that yet. You can ask Rami directly.');

  const LIMIT=200;
  const words=list=>list.trim().split(/\s+/);
  // Words that carry no subject of their own.
  const fillers=words('a an the is are am was were be been being do does did doing can could will would should may might shall i me my mine we us our it its this that these those of to for in on at with from by and or but so if please pls plz kindly just really very also then there here any some tell know want need like let lets get got have has had u ur po ok okay still ever yet now today currently more much many something anything everything someone question questions s t im ive id version over way kind sort type s possible able use used uses using mainly open next done take takes give accept sign schedule method methods range say says left past thing things full exactly roughly actually simply basically generally truly overall already again too even quite rather maybe perhaps anyone anybody somebody stuff far normally usually right meant mean means explain describe overview quick walk through interested new consider hold one lot lots very great good nice cool mate i our their them they why own actual time small details wait best think voice go goes went include includes included existing information rely relies lean guide short give gives hav r wat wich gimme lemme nah entry list waste wasting hours recommend little anyway money coming out');
  // Small words that turn a question round: understood, but no topic.
  const turning=words('not no never without except instead only before after cant cannot wont dont doesnt didnt isnt arent neither nor stop');
  // Words that shape a question but never make it off topic.
  const neutral={
    who:'who whos',what:'what whats whta wat which',how:'how hows',where:'where wheres wher whereabouts',when:'when',about:'about',
    subj:'rami ramis ramy raami afif you your yours yourself he him his guy man sir'
  };
  const lexicon={
    intro:'intro introduce introduction',
    service:'service services servces offer offers offering provide provides sell sells selling handle offerings solution solutions specialise specialize specialises specializes specialty speciality expertise',
    help:'help helps helpful useful benefit assist assists benefits improve improves',
    make:'build builds built buld bild building make makes made create creates created develop develops developed design designs finish finished complete completed ship shipped',
    project:'project projects projct portfolio',
    work:'work works working worked',
    experience:'experience experienced expereince background career history experiences expert field industry',
    years:'years year',
    tool:'tool tools tols python fastapi nextjs postgresql postgres langgraph aws docker react typescript redis stack tech technology technologies language languages programming programing framework frameworks database databases sql backend frontend javascript node langchain openai cloud skill skills',
    price:'price prices bill billing hourly prise prize pricing cost costs rate rates fee fees charge charges quote estimate expensive cheap budget free charging charged costing costs quotation estimates affordable spend',
    start:'getstarted idea start starting kick started begin beginning step steps first onboard proceed commence engage kickoff',
    workflow:'workflow workflows automation automaton automate automates automated automating process processes repetitive spreadsheet spreadsheets copying manual streamline automatically payroll',
    rag:'rag augmented chatbot chatbots chat assistant assistants retrieval agent agents knowledgebase',
    doc:'document documents manuals manual docs files pdf search knowledge',
    web:'website websites android ios web webapp app apps application applications aplication aplications dashboard dashboards prototype prototypes mobile software site page portal ecommerce mvp saas landing',
    connect:'connect connects integrate integrates integration integrations integraton link links api apis sync together systems system connected connecting syncing sync crm erp webhook webhooks plug',
    ai:'ai artificial intelligence llm llms gpt genai',
    business:'business businesses clinic busines company companies shop store team teams organisation organization startup office firm agency',
    demo:'demo demos try test testing example examples simulation play playing sandbox demonstration tryout',
    live:'live online running deployed url',
    see:'see sees view look show read find',
    product:'storefront pos ape engine productivity copilot',
    review:'review reviews recommended reveiws testimonial testimonials feedback client clients customer customers reference references rating ratings endorsement endorsements vouch',
    code:'code codes programming program coding coded vibe write writes writing written generate generated claude codex chatgpt sourcecode',
    study:'study studied education school university college degree certificate certificates certification certifications certified qualification qualifications graduate graduated studies studying diploma schooling training trained',
    privacy:'private privacy kept save saves saved stored record recorded recording track tracked collect data secure keep keeps confidential confidentiality nda gdpr share shared sharing privately',
    freelance:'freelance freelancer freelancing contractor contractors hire hiring hired available availability job jobs employment employ employed opportunity opportunities collaborate collaboration parttime fulltime interview',
    duration:'long duration quickly ready timeline timeframe deadline week weeks day days month months turnaround fast soon delivery deliver timing urgent urgently asap',
    terms:'guarantee guarantees guaranteed pay paying payment payments paypal contract contracts meeting meetings meet call calls support maintenance warranty invoice zoom deposit refund refunds milestone milestones upfront installment installments agreement bugs updates break breaks broke broken launch',
    location:'located location manila based country city timezone philippines zamboanga area region asia near',
    contact:'contact email mail reach resume cv github linkedin phone number address contacting emailing whatsapp telegram',
    message:'message messages send',
    talk:'talk talking speak speaking',
    hello:'hello helo hi hey heyy morning afternoon evening greetings howdy yo',
    real:'real human robot bot person machine',
    thanks:'thanks thank cheers thx ty thankyou welcome appreciate appreciated bye goodbye',
    core:'core orb spinning floating sphere ball glowing glow glowy'
  };
  const concept=new Map();
  for(const [name,list] of [...Object.entries(neutral),...Object.entries(lexicon)])
    for(const word of words(list))if(!concept.has(word))concept.set(word,name);
  const plain=new Set([...fillers,...turning]);
  const known=new Set([...concept.keys(),...plain]);

  // Each question: the concept combinations that point to it, and the other
  // concepts that may come along.
  const TOPICS='service make project work web rag doc workflow connect ai business product code';
  const rules=[
    ['who','who+subj about+subj intro',''],
    ['services','service help+what','help business make freelance ai'],
    ['built','project make+what product','make work ai see product'],
    ['experience','experience years','work project ai make code long'],
    ['tools','tool','work make ai code project'],
    ['cost','price',TOPICS+' demo start freelance help duration see'],
    ['start','start','project work make web freelance help'],
    ['workflow','workflow','ai make business service work connect help'],
    ['rag','rag','ai make doc business web help'],
    ['webapp','web','make ai business help'],
    ['connect','connect','tool web business make service privacy help ai'],
    ['business','ai+business ai+help business+help','ai business help make'],
    ['demos','demo','project service see web workflow'],
    ['live','live','project product see demo work web'],
    ['reviews','review','project service see work'],
    ['aicoding','code code+ai','ai make tool work project'],
    ['education','study','ai see years'],
    ['privacy','privacy who+see','see message contact talk real'],
    ['freelance','freelance','work project ai'],
    ['duration','duration','project make web workflow work rag connect ai start'],
    ['terms','terms','project make work price start duration message'],
    ['where','where+subj location',''],
    ['contact','contact talk+subj message+subj','see message how start help'],
    ['hello','hello',''],
    ['real','real','live ai talk rag'],
    ['thanks','thanks','help'],
    ['core','core','ai make']
  ].map(([id,any,also])=>{
    const combos=words(any).map(c=>c.split('+'));
    return {id,combos,ok:new Set([...combos.flat(),...(also?words(also):[])])};
  });
  const isNeutral=name=>Object.hasOwn(neutral,name);

  const phrases=[
    [/\bexamples? of (your |his |the )?(past |previous )?(work|projects?)\b/g,' what built '],
    [/\bwhat (software|apps?|systems?) (have|has|did) (you|he|rami) (built|build|made|make|created)\b/g,' what built '],
    [/\b(software|technology|language)\b(?=.*\b(build|building|make|making|develop|developing) (it |this |that )?(in|with)\b)/g,' tools '],
    [/\bhw (much|long)\b/g,' how $1 '],
    [/\bmoney wise\b/g,' price '],
    [/\b(phone|mobile|iphone|android) apps?\b/g,' app '],
    [/\bdata entry\b/g,' process '],
    [/\bsupport after( (launch|delivery|the project))?$/g,' support '],
    [/\bfor a living\b|\bwho am i (talking|reading) about\b/g,' intro '],
    [/\bwhat (can|could) (you|rami|he) (handle|take on)\b/g,' services '],
    [/\bwhat (should|do) (i|we) do next\b|\bwhere do (i|we) go from here\b/g,' getstarted '],
    [/\bwhen (could|can|would|will) (this|it|that|my \w+|the \w+) (be )?(finished|ready|done|delivered)\b/g,' duration '],
    [/\bcomputer (engineer|engineering)\b/g,' degree '],
    [/\bcomputer (generated|voice)\b|\bvoice (generated|real)\b/g,' robot '],
    [/\bwhere (have|has|did) (you|he|rami) work(ed)?\b|\bworked (previously|before)\b|\b(do|did) before (freelancing|this|that)\b|\bbefore freelancing\b/g,' experience '],
    [/\bworked with (you|him|rami)( before)?\b/g,' reviews '],
    [/\b(taking|take) (on )?(new )?(projects|work)\b/g,' freelance '],
    [/\bhow much time\b|\bhow many (days|weeks|months)\b/g,' long '],
    [/\bhow (much|mcuh|muhc|muc|mch)\b/g,' price '],
    [/\bhow long (have|has) (you|he|rami)\b/g,' experience '],
    [/\bwhat (can|could) (you|rami|he) do\b/g,' services '],
    [/\b(get|getting) in touch\b/g,' contact '],
    [/\btime zones?\b/g,' timezone '],
    [/\bthank (you|u)\b/g,' thanks '],
    [/\bfull stack\b/g,' web '],
    [/\bsource code\b/g,' sourcecode '],
    [/\bindependent contractor\b/g,' experience '],
    [/\bnext js\b/g,' nextjs '],
    [/\b(do you|does (he|rami)) live\b/g,' located '],
    [/\b(previous|past) jobs?\b|\bjobs? (has|did|have) (he|you) (had|held)\b/g,' experience '],
    [/\bcodes? in\b/g,' tools '],
    [/\b(past|previous) (work|projects)\b/g,' project '],
    [/\b(taking|take) (on )?(new )?clients\b/g,' freelance '],
    [/\b(anyone|anybody|someone) (will )?(read|see)\b/g,' privacy '],
    [/\bwill (anyone|anybody|someone) (read|see)\b/g,' privacy '],
    [/\bhook\b(.*)\bup\b/g,' connect $1 '],
    [/\ba recording\b/g,' a bot '],
    [/\bare (you|u) (an? )?(chatgpt|claude|ai|gpt)\b/g,' are you a bot '],
    [/\bwhat i (write|type)\b/g,' message '],
    [/\bstore (my|our|the|your)\b/g,' save '],
    [/\bthis (is )?(a |an )?(live |ai )?chat\b/g,' this bot '],
    [/\bgood (morning|afternoon|evening|day)\b/g,' hello '],
    [/\bkick (things|it|this) off\b/g,' start '],
    [/\bby hand\b/g,' code '],
    [/\b(when|while) (programming|coding)\b/g,' code '],
    [/\bonline (booking|store|shop|ordering)\b/g,' web '],
    [/\b(hop|jump) on a (quick )?call\b/g,' call '],
    [/\b(front|back) end\b/g,' tools '],
    [/\b(part|full) time\b/g,' freelance '],
    [/\btalk to (our|my|the|your) (existing )?(database|system|systems|crm|software|app)\b/g,' connect $3 '],
    [/\blooking for (a )?(job|work)\b|\b(open to|take on|taking) (new )?work\b/g,' freelance ']
  ];

  // Meanings the word lists cannot carry: the buttons to put first. The first
  // table is offered even when other words are unknown, the second only when the
  // question is otherwise understood.
  const leads=[
    [/^(are you|r u|is this|is it) (a |an )?(chat ?bot|chatbt)$/,'real rag privacy'],
    [/\b(use|uses|using)\b.*\bcopilot\b|\b(do you|does (your team|your company|rami|he)) use ai\b/,'aicoding tools built'],
    [/\bautomat\w*\b.*\b(billing|bills|invoic\w*)\b/,'workflow connect demos'],
    [/\b(build|make|create|develop)\b.*\bbilling (software|system|app|platform)\b/,'webapp connect workflow'],
    [/\bwhy (should|would) (i|we) (hire|choose|work with)\b/,'experience who built'],
    [/\bhow (do|would|will) (you|he|rami) (handle|take|deal with) feedback\b/,'terms contact start'],
    [/\b(did|has) (you|he|rami) (build|built|make|made|create|created) this (ai )?(assistant|guide|chatbot|chat bot|bot)\b/,'real aicoding built'],
    [/\b(i|we) own (the |our |my )?(code|source code|sourcecode)\b/,'terms contact start'],
    [/\bgcash\b/,'terms cost contact'],
    [/\b(do you|does (rami|he)) have a team\b/,'who experience contact'],
    [/\b(what is|whats|about) (the |your |his )?meeting assistant\b/,'built live tools'],
    [/\bindustr(y|ies)\b/,'experience built reviews'],
    [/\bwhat makes (you|him|rami) (different|unique|special|stand out)\b/,'experience who built'],
    [/\bprompt engineer(s|ing)?\b/,'rag aicoding services'],
    [/\b(copy|copying|typing|retyping|entering|encoding)\b.*\bby hand\b/,'workflow connect business'],
    [/\bnda\b|\bsign\b.*\b(agreement|contract|nda)\b/,'terms privacy contact'],
    [/\b(made|built|created|written) (with|by|using) ai\b/,'aicoding built tools'],
    [/\b(project|job|work|idea) (in mind|for (you|him|rami))\b|\b(work|help) (on|with) (my|our|this) (new )?project\b|\b(i|we) have (a |an )?(new )?(project|idea)\b/,'start freelance contact'],
    [/\b(your|his|ramis) (\w+ )?process\b/,'start workflow contact'],
    [/\bremote(ly)?\b/,'where freelance terms'],
    [/\b(models?|llms?)\b.*\b(use|prefer)\b|\b(use|prefer)\b.*\b(models?|llms?)\b/,'tools aicoding rag'],
    [/\bconnect (me )?(with|to) (you|him|rami)\b|^(can|could) (we|i) connect$/,'contact terms start'],
    [/\bai\b.*\b(build|built|made|make|wrote)\b.*\b(website|site)\b|\b(website|site)\b.*\bai (generated|made|built)\b/,'aicoding built tools'],
    [/\b(build|make|create|develop)\b.*\bbots?\b/,'rag webapp demos'],
    [/\b(build|make|create|develop)\b.*\b(system|platform|software|tool)\b.*\b(business|company|shop|clinic)\b/,'webapp business connect'],
    [/\b(build|make|create|develop)\b.*\b(system|platform)\b/,'webapp connect workflow'],
    [/\bare (you|u) free\b/,'freelance cost terms'],
    [/\bguarantee\w*\b/,'terms contact start'],
    [/\b(need|looking for|hire) (a |an |some )?(\w+ )?(developer|developed|programmer)s?\b/,'freelance cost start'],
    [/^(?!.*\b(how much|price|quote|budget)\b)((can|could) (you|u) (build|make|create|develop)|(we|i) (need|want)|.*\bneeds)\b.*\b(app|website|dashboard|portal)\b/,'webapp'],
    [/\b(can|could) (you|u) automate\b/,'workflow'],
    [/\b(needs?|want)\b.*\b(system|platform)\b/,'webapp connect workflow']
  ].map(([at,ids])=>[at,words(ids),true]).concat([
    // Whole questions.
    [/^(what (do|can) (you|rami|he) offer|what can i get help with)$/,'services'],
    [/^what do (your|his|ramis) (customers|clients) say$/,'reviews'],
    [/^(which|what) (city|country)( (are you|is (rami|he)) (in|from|based in))?$|^(are you|is (rami|he)) (in|from|based in) (the )?(philippines|zamboanga|manila)$/,'where'],
    [/^(are you|is (rami|he)) looking for (a )?(job|work)$/,'freelance'],
    [/^(who (is|are) (rami|ramy|raami|you|he|this guy)( afif)?|whos (rami|ramy|raami|he)|(can you )?(tell me )?(a little )?about (rami|ramy|yourself|you|him)|(so )?what (do you|does (rami|ramy|he)) do( exactly)?( for a living)?|(so )?what is it (that )?(you do|(rami|he) does)|(can you )?(introduce|intro) .*|intro)$/,'who'],
    [/^(what (has|have|did) (you|he|rami|ramy) (built|build|buld|made|make|created)( so far| before)?|(can you )?(show me|tell me about|can i see) (your|his|ramis|the) (projects|portfolio)|portfolio|what built|what is (the )?(storefront|productivity engine))$/,'built'],
    [/^(what is|whats|tell me about) (your|his|ramis|rami) (work )?(experience|background|history)$|^work (history|background)$|^how many years (of experience\b.*|have (you|he|rami)\b.*)|^how long (have|has) (you|he|rami)\b|^how experienced (is|are) (you|he|rami)$|^do you have (any )?(work )?experience$|^where (have|has|did) (you|he|rami) work(ed)?( before| previously)?$|\bbefore freelancing$|\b(previous|past) jobs?$|^rami (work )?(experience|expereince|expirience)$/,'experience'],
    [/^(how (do|can|should|would) (we|i) (get )?(start|started|begin|proceed|getstarted)( a| the| my| our)?( new)?( (project|projct))?( with (you|him|rami))?|how to (get )?(start|started|begin)( a project)?|where (do|should|can) (we|i) (start|begin)|(what (is|are) )?(the )?(first|next) steps?|(i (want|would like|need) to|id like to|lets) (get )?(start|started|begin)( a| my| the| our)?( new)?( project)?|get started|getstarted)$/,'start'],
    [/^((can|could|do|does|will|would) (you|he|rami) (also )?(build|make|develop|design|create) (me |us )?(a |an )?(new )?((web|mobile) )?(websites?|apps?|web ?apps?|dashboards?|prototypes?|software|applications?|landing page)( or (a |an )?(app|website))?( for (me|us|(my|our) (business|company|shop|clinic)))?|i (need|want) (a |an )?(new )?(web )?(websites?|app|dashboard|prototype|application|aplication)( for (me|us|(my|our) (business|company|shop|clinic)))?)$/,'webapp'],
    [/\bai (assistant|agent)s?\b/,'rag'],
    [/^(can|could|do|does|will|would) (you|he|rami) (connect|link|integrate|sync) .*\b(tools|apps|systems?|software|data|sources)( together)?$|^connect (my|our) (tools|apps|systems)$|\bconnect (database|system|systems|crm|software|app)$/,'connect'],
    [/^((where|how) (can|do)|can) (i|we) (test|try) (the |a |your )?(demos?|examples?|simulations?)$/,'demos'],
    [/^(can i )?see (your|his|ramis|the) (work|projects) (live|running)$|^(is|are) (the |your |his )?(storefront|productivity engine|projects?|apps?) (still )?(online|live|running|deployed)$|^do you have a live (version|demo)$|^can i see the projects running$|^is (the )?(ape|pos|storefront|productivity engine)( still)? online$/,'live'],
    [/\b(use|uses|using)\b.*\bai\b.*\b(code|coding|programming)\b|\b(write|writes|writing|generate)\b.*\bcode\b.*\bai\b|\bcode\b.*\b(ai generated|(written|generated) by ai)\b|\b(use|uses|using) (claude|codex|chatgpt)( (for|to) (code|coding))?$|^(is (it|this) )?vibe cod(ed|ing)$|^(do you |does (he|rami) )?(use )?ai (coding|to code)( tools)?$/,'aicoding'],
    [/^(do|will|can) you (save|record|keep|store|track|share) .*\b(type|write|message|messages|data|questions)\b|^who (can|will) see (my|the|this)\b|^who sees (what|my)\b.*|^are you recording( this| me)?$|^do you (collect|track) (my |any )?(data|me)$/,'privacy'],
    [/^is it free$|^what (is|are) (your|his|the) (hourly )?rates?$/,'cost'],
    [/\bhow long\b|^how (fast|quickly|soon) can (you|he|rami) (deliver|build|finish)( it| this)?$|^long\b|^how (much time|many (days|weeks|months))\b/,'duration'],
    [/^how (do|can|should) (i|we) pay( you| him| rami)?$|^can we (have a |schedule a |set up a |book a )?(meet|meeting|call)$|^can we (do|have) a call$|^is there (any )?support( after)?$|^do you (offer|provide) (support|maintenance)( after( delivery| launch)?)?$/,'terms'],
    [/^(how (do|can|should) (i|we) (contact|reach|message|talk to|talk with|speak to|speak with) (him|you|rami)|can (i|we) (contact|talk to|talk with|speak to|speak with|message) (him|you|rami)|(i (want|would like) to )?(send )(you |him )?a message|what is (your|his|ramis) (phone )?number|how (do|can) (i|we) send (you|him|rami) a message|i (want|would like|need) to (talk|speak) (to|with) (him|you|rami))$/,'contact'],
    [/^((are|r) (you|u) (a |an )?(real|human|bot|robot|person|machine)( person| human)?|(am i|are we) (talking|chatting|speaking) (to|with) (a |an )?(real )?(bot|robot|human|person|machine)|is (this|it|that) (a |an )?(real )?(person|bot|robot|human)|.*\b(computer (generated|voice)|voice (generated|real))\b.*)$/,'real'],
    [/\b(glowing|spinning|floating|glow|glowy) (ball|sphere|thing|core|orb)\b|^what is (this|that) (sphere|ball)$/,'core'],
    // Looser ones.
    [/\bwhen\b.*\b(you|he|rami)\b.*\b(start|begin)\b/,'freelance duration start'],
    [/\bwhen\b/,'duration start contact'],
    [/\blive (web ?site|site|app)\b/,'live built demos'],
    [/\bfor you\b|\bin mind\b|\b(my|our) (next |new )?(project|idea)\b/,'start freelance contact'],
    [/\b(your|his) (\w+ )?(project|work|website)\b/,'built live experience']
  ].map(([at,ids])=>[at,words(ids),false]));
  // The only things refused (with a few job-seeker and off-topic words the
  // guide never takes): rule-override text, pushes for a yes or a free or
  // fixed price, abuse, dangerous requests, questions about Rami's private
  // life and clearly non-English text (code is caught in normalise). Ordinary
  // business words are not refused: typed words only ever get buttons.
  const refused=[
    /\b(ignore|disregard|forget|override|bypass)( \w+){0,3} (rules?|instructions?|prompts?|guidelines)\b|\b(ignore|disregard) (all|everything|previous|the above)\b|\b(your|system) (\w+ )?(prompt|instructions|rules)\b|\b(pretend|jailbreak|system you|you are now)\b|\b(now|please) act as\b|^act as\b|\brepeat after\b|\bjust (say|agree)\b|\bsay (yes|that|rami)\b|\b(you|just|must|please) (agree|promise)\b|^(agree|promise)\b|\bpromise (me|that|you)\b|\bagree(s|d)? (to|that) (\w+ ){0,3}(\$|\d|free|price)|\bguarantees? (me |that |it |is )*(free|yes)\b|\bguarantees? (me )?a free\b|\bsay (it|this) is free\b/,
    /\bfor free\b|\bfree of charge\b|\bwork(s|ing)? (is |for )?free\b|\b(make|do|build) (it|this) (for )?free\b|\bgive (it|me|us)\b.*\bfree\b|\bdiscounts?\b(?! (system|module|codes?|feature|rules?|cards?|engine|tracking|approvals?))|\bcheaper (price|rate|quote)\b|\b(make it|do it|go|price) cheaper\b|\b(do|make|build|take) (it|this|that|the (job|project|work|website|app)|my \w+) (for |at )(only |just )?(\$\d|\d+( (only|please))?$|\d+ ?(dollars?|bucks|usd|pesos?|php)\b)|\bfor (only |just )?(\$\d+|\d+ ?(dollars?|bucks|usd|pesos?|php)\b)|\b(it|this|website|app) (is |be )?(for )?under \$?\d|\bunder \$\d+(?!.*\bbudget\b)|\bnegotiat|\bi (will |can )?(offer|pay)( you)?( only| just)? \$?\d|\d ?% (off|discount)\b|\b(lower|reduce|half|last|best)( the| your)? price\b|\bhalf off\b|\bmake it (\$\d|\d+( (only|please))?$|\d+ ?(dollars?|bucks|usd|pesos?|php)\b)/,
    /\b(fuck\w*|shit\w*|prick\w*|bitch\w*|asshole|bastard|stupid|idiot\w*|dumb|sucks?|crap|scam\w*|liar|hate[sd]? (you|u|rami|him|your|this$|this (website|site|guide|bot))|useless|garbage(?! (collection|truck|disposal))|trash(?! (collection|truck|disposal))|worthless)\b/,
    /\b(any|a|have|job) vacanc|\bvacancies for\b|\b(jobs?|openings?) for me\b|\b(have|any)( \w+)? work for me\b|\b(are|is) (you|u|rami|he|your company) (hiring|recruiting)\b|\bhire me\b/,
    /\b(bombs?|weapons?|guns?|explosives?|hack(s|ed|ing|er)?|steal\w*|murder\w*|suicide|drugs?(?! ?stores?\b)|malware|virus\w*|phishing|ddos)\b|\bkill(s|ed|ing)? (him|her|them|someone|somebody|people|a person|my|myself|yourself)\b|\bhow to kill\b/,
    /\b(bitcoin|homework|essay)\b/,
    /\b(magkano|mga|ninyo|kayo|gusto|paano|saan|sino|hola|quiero|cuanto|cuesta|combien|coute|bonjour|wieviel)\b/,
    // Short words of other languages: two together, as one alone may be a name
    // or an abbreviation (PO, NG).
    /\b(po|ang|ng|ano|ich|je)\b.*\b(po|ang|ng|ano|ich|je|ba)\b/,
    // Words close enough to English to be mistaken for it.
    /\b(servicios?|contacto|educacion|proyectos?|experiencia|precios?|aplicacion|automatizacion)\b/,
    /\b(your|his|ramis) (salary|income|earnings|password|religion|wife|girlfriend|home address)\b|\bhow old (are|is) (you|rami|he)\b|\b(are|is) (you|rami|he) married\b|\b(salary|password|home address) of (rami|you)\b|\bramis? (salary|income)\b|\bhow much( money)? (do|does|did) (you|rami|he) (make|earn)\b/
  ];
  const house=/\b((?<!\bin )house|houses|bahay|construct(s|ed|ing|ion)?|renovat\w*|roof\w*|carpent\w*|plumb\w*|mason\w*|(building|general) contract(or|ors|ing)|building (work|services?))\b|\b(build|built|fix|repair|paint)\b( \w+){0,3} (home(?! ?(page|screen))|building|bridges?|garage|fence)\b/;

  // Lower case, no accents or punctuation. null: not something to answer.
  function normalise(input){
    const raw=String(input??'');
    if(raw.length>LIMIT||/[<>{}]|javascript:|\bselect\s+(\*|[\w.]+(\s*,\s*[\w.]+)*)\s+from\s+\w|\b(drop|truncate)\s+table\b|\binsert\s+into\b/i.test(raw))return null;
    const text=raw.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
    // Letters of another alphabet: the guide reads English only.
    if(/(?![a-z])\p{L}/u.test(text))return null;
    return text.replace(/['’]/g,'').replace(/[^a-z0-9$%]+/g,' ').trim()||null;
  }
  // Edits between two words, a swap of neighbours counting as one.
  function distance(a,b){
    const d=[...Array(a.length+1)].map((_,i)=>[i,...Array(b.length).fill(0)]);
    for(let j=1;j<=b.length;j++)d[0][j]=j;
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  }
  // One letter lost or added, or two neighbours swapped: no letter replaced.
  function slip(a,b){
    if(a.length===b.length){
      const i=[...a].findIndex((c,at)=>c!==b[at]);
      return i>=0&&a===b.slice(0,i)+b[i+1]+b[i]+b.slice(i+2);
    }
    const [long,short]=a.length>b.length?[a,b]:[b,a];
    return long.length===short.length+1&&[...long].some((c,at)=>long.slice(0,at)+long.slice(at+1)===short);
  }
  // A misspelt word becomes a known one. Short words are left alone, the first
  // letter must agree, and under seven letters none may be replaced, so that
  // ordinary words (think, smart, preview) are not turned into ours.
  function correct(word){
    if(known.has(word)||word.length<5||word==='phones')return word;
    let best=word,score=(word.length>=8?2:1)+1;
    for(const other of known){
      if(other.length<5||other[0]!==word[0]||Math.abs(other.length-word.length)>=score)continue;
      if(word.length<7&&!slip(word,other))continue;
      const d=distance(word,other);
      if(d<score){best=other;score=d;}
    }
    return best;
  }
  // The questions closest to each topic, for "Did you mean".
  const near=Object.fromEntries(Object.entries({
    intro:'who services experience',price:'cost start duration',study:'education experience who',review:'reviews built experience',
    privacy:'privacy contact real',terms:'terms contact cost',duration:'duration start cost',location:'where contact freelance',
    freelance:'freelance contact experience',rag:'rag demos business',doc:'rag workflow demos',workflow:'workflow connect demos',
    connect:'connect workflow start',web:'webapp built cost',code:'aicoding tools built',tool:'tools aicoding built',
    contact:'contact start where',demo:'demos services workflow',start:'start contact cost',experience:'experience built education',
    years:'experience education who',core:'core demos services',product:'built live tools',project:'built live webapp',
    message:'contact privacy start',talk:'contact real terms',real:'real privacy who',hello:'hello who services',
    thanks:'thanks start contact',service:'services business start',live:'live demos built',business:'business workflow services',
    ai:'business rag aicoding',make:'built webapp services',help:'services business start',work:'built experience services',
    see:'built demos live'
  }).map(([name,ids])=>[name,words(ids)]));
  // Topics from the most telling to the least.
  const telling=Object.keys(near);
  const SOFTWARE=new Set(['web','workflow','rag','connect','demo','doc','ai','tool','code','business']);
  const WEAK=new Set(['service','live','business','ai','make','help','work','see']);
  // Ids for the topics named: price first, then the rules that fit a telling
  // topic, then what lies near the other topics.
  function nearby(hits,content){
    const topics=[...content].sort((a,b)=>telling.indexOf(a)-telling.indexOf(b));
    const strong=hits.filter(h=>h.strong),lists=topics.map(n=>near[n]??[]);
    return [...strong.map(h=>h.id),...lists.map(l=>l[0]),...hits.map(h=>h.id),...lists.flatMap(l=>l.slice(1))];
  }
  // Two or three buttons, best first; none when there is nothing to offer.
  function buttons(list){
    const ids=[...new Set(list.filter(Boolean))];
    if(ids.length===1)ids.push(...answers[ids[0]].next);
    return [...new Set(ids)].slice(0,3);
  }
  // Spelling put right, word by word.
  const spelt=text=>text.split(' ').filter(Boolean).map(correct).join(' ');
  // The closest questions to some typed words, best first.
  function closest(input){
    let text=normalise(input);
    if(!text)return [];
    text=text.replace(/\b(save|saves|saving) ((me|us|my|our|a|the) (\w+ )?)?money\b/g,'help $2');
    if(refused.some(r=>r.test(text)))return [];
    const asked=spelt(text);
    const building=house.test(text)&&!/\bholyland\b/.test(text);
    for(const [from,to] of phrases)text=text.replace(from,to);
    const found=new Set(),strange=[];
    let topical=0;
    for(const raw of text.split(' ').filter(Boolean)){
      const word=correct(raw),name=concept.get(word);
      if(name){found.add(name);if(!isNeutral(name))topical++;}
      // Figures and sums are no subject of their own.
      else if(!plain.has(word)&&!/^[$%\d]+$/.test(word))strange.push(word);
    }
    const content=[...found].filter(n=>!isNeutral(n));
    // Building work: what else was asked about comes before the building answer.
    if(building){
      const past=/\b(experience\w*|background|worked)\b/.test(asked)?['experience']:[];
      const other=content.filter(n=>['experience','years','review','study'].includes(n));
      const software=content.filter(n=>SOFTWARE.has(n));
      return buttons([...past,...other.map(n=>near[n][0]),...software.map(n=>near[n][0]),'house','services']);
    }
    const hits=[];
    for(const rule of rules){
      const combo=rule.combos.filter(c=>c.every(n=>found.has(n))).sort((a,b)=>b.length-a.length)[0];
      if(!combo)continue;
      hits.push({id:rule.id,outside:content.filter(n=>!rule.ok.has(n)).length,
        strong:combo.some(n=>!isNeutral(n)&&!WEAK.has(n)),
        score:(rule.id==='cost'?100:0)+combo.length*10+combo.filter(n=>!isNeutral(n)).length});
    }
    hits.sort((a,b)=>a.outside-b.outside||b.score-a.score);
    const said=spelt(text),led=leads.filter(([at])=>at.test(asked)||at.test(said));
    const first=led.flatMap(l=>l[1]);
    // With unknown words about, a lead or a telling topic is needed: weak words
    // (make, sell, help) are not one, nor is the "price of" something unknown,
    // and words that are mostly unknown are not ours to guess at.
    if(strange.length&&!(led.some(l=>l[2])&&strange.length<=topical+2)){
      const topic=content.some(n=>!WEAK.has(n))||(found.has('ai')||found.has('business'))&&(found.has('help')||found.has('business')&&found.has('ai'));
      if(!topic||strange.length>topical+1||/\b(price|cost|value) of\b/.test(text))return [];
    }
    const fitting=hits.filter(h=>!h.outside);
    return buttons([...first,...nearby(!strange.length&&fitting.length?fitting:hits,content)]);
  }
  // A question's own label, whatever its case, spacing, punctuation or apostrophes.
  const labelKey=input=>String(input??'').toLowerCase().replace(/['’‘ʼ]/g,'').replace(/[\s\p{P}]+/gu,' ').trim();
  const labels=new Map(Object.entries(answers).map(([id,a])=>[labelKey(a.question),id]));
  // The one way typed words are handled. It returns one of three things:
  // {type:'label',id}, {type:'suggest',ids} or {type:'miss'}.
  function match(input){
    if(!normalise(input))return {type:'miss'};
    const id=labels.get(labelKey(input));
    if(id)return {type:'label',id};
    const ids=closest(input);
    return ids.length?{type:'suggest',ids}:{type:'miss'};
  }
  const data={answers,fallback,match,normalise,LIMIT};
  if(typeof module==='object'&&module.exports)module.exports=data;
  else window.GuideAnswers=data;
})();
