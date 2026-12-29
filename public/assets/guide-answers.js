/* The virtual guide's prepared answers and the handling of typed questions.
   Typed words get an answer only when they are a question button's own label or
   one of the reviewed ways of asking it listed below, a short polite frame
   around it aside; otherwise the closest buttons are offered, or nothing. No
   score or guess ever answers.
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
    services:entry('What services does Rami offer?','/assets/voice/services.mp3','cost demos start','Rami offers four services: workflow automation, RAG and AI assistants, full-stack AI applications, and API integration. You can try an example of each one on this page.'),
    built:entry('What has Rami built?','/assets/voice/built.mp3','live tools aicoding','Rami built a multi-tenant storefront and POS system and an AI productivity engine. Both were deployed before but aren’t live now. He also built a RAG and agents platform as a personal learning project, and he’s working on a meeting assistant prototype. You can try Robot Builder and Robot Farm free, under Try my projects.'),
    experience:entry('What is Rami’s experience?','/assets/voice/experience.mp3','education tools built','Rami is an independent contractor working on a financial data-to-article pipeline. Before that, he built his own AI applications and spent 12 years coordinating projects and operations.'),
    tools:entry('Which tools does Rami use?','/assets/voice/tools.mp3','aicoding built services','Mainly Python, FastAPI, Next.js, PostgreSQL, LangGraph and AWS.'),
    cost:entry('How much does it cost?','/assets/voice/cost.mp3','start duration terms','It depends on what you need. Tell Rami about your project, and he can discuss the scope and price with you.'),
    start:entry('How do we start?','/assets/voice/start.mp3','contact cost duration','Tell Rami what takes time today, which tools you use, and what you want to improve. Tap Start a project to write your message.'),
    workflow:entry('What is workflow automation?','/assets/voice/workflow.mp3','demos connect cost','Rami designs workflows that connect your data, AI and human review, with validation and error handling. You can try a sample order on this page.'),
    rag:entry('What is RAG?','/assets/voice/rag.mp3','demos business cost','RAG lets an AI assistant search your documents before it answers. Rami builds document search, AI assistants and agent workflows.'),
    webapp:entry('Can Rami build a website or app?','/assets/voice/webapp.mp3','built cost duration','Rami builds web applications, dashboards and prototypes. For a mobile app, please ask him directly.'),
    connect:entry('Can Rami connect my tools?','/assets/voice/connect.mp3','workflow demos start','Rami connects existing services and data sources, and tests what happens when something fails.'),
    business:entry('What can AI do for my business?','/assets/voice/business.mp3','workflow rag start','It can connect your systems, search your documents and reduce repeated work. Tell Rami what takes time today.'),
    demos:entry('How do I try the examples?','/assets/voice/demos.mp3','live services start','Go to Services, choose one, and test it with sample data in your browser.'),
    live:entry('Can I see Rami’s work live?','/assets/voice/live.mp3','invoice drone memory','Robot Builder and Robot Farm are online now and free to try. You’ll find them under Try my projects, with links to more projects below them. Those two are rough guides, not a quote or farming advice. The storefront and productivity engine aren’t live now, but you can view their source code on GitHub.'),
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
    house:entry('Can Rami build my house?','/assets/voice/house.mp3','services webapp contact','Rami offers software, AI and automation here. He doesn’t offer building or contracting services.'),
    invoice:entry('What is Invoice X-Ray?','/assets/voice/invoice.mp3','drone memory live','Invoice X-Ray checks 40 invented sample invoices with written rules and shows on a 3D scanning table what does not add up; you decide whether to pay, hold or ask the supplier. You can also type in the figures of your own invoice: nothing you type is saved or sent, and it does not replace a real check. It’s free, with its link under Try my projects.'),
    drone:entry('What is Drone Site Inspector?','/assets/voice/drone.mp3','memory mail live','Drone Site Inspector flies a simulated drone over an invented building site and marks possible problems; you decide which are real. Your decisions become an action list and a daily report, and there is a walk sheet to print. It’s free, linked under Try my projects, and it is not a safety inspection.'),
    memory:entry('What is AI Memory Core?','/assets/voice/memory.mp3','mail invoice live','AI Memory Core uses an invented bakery, run by written rules and not an AI model, to show how an assistant can still give an old answer after a price changes. Then you can fill in and print two pages to check an AI product before your customers use it. It’s free, with its link under Try my projects.'),
    mail:entry('What is Robot Mail Factory?','/assets/voice/mail.mp3','invoice memory live','Watch robots in a 3D factory sort an invented shop message with written rules and suggest a reply, then decide yourself if it is good. You can also fill in your shop’s facts and copy or print ready replies. Nothing you type is sent, and it’s free, with its link under Try my projects.')
  };
  const fallback=entry('','/assets/voice/fallback.mp3','','I don’t have an answer for that yet. You can ask Rami directly.');

  // Spoken and shown above the buttons when the words are not understood.
  const unsure=entry('','/assets/voice/unsure.mp3','','I’m not sure I understood. Did you mean one of these questions?');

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
    // "builds": the spelling step reads "builder" as that known word.
    [/\brobot (builder|builds|farm)\b/,'live built demos'],
    // "my projects" is the section's own title; one "my project" is the visitor's.
    [/\btry (my projects|(a |the |your |his |ramis )?projects?)\b/,'live built demos'],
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
    // The "Try it" buttons under Try my projects, or the examples under Services.
    [/\bcan (i|we) try (it|them)( now| please)*$/,'live demos'],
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
  // The smaller projects under the two cards: each answer and the names a
  // visitor may type for it. A word alone (invoice, drone, memory) is no name.
  const projects=[
    ['invoice','invoice x ?ray'],
    ['drone','drone (?:site )?inspector'],
    ['memory','(?:ai )?memory core'],
    ['mail','mail ?factory']
  ].map(([id,name])=>[id,new RegExp('\\b'+name+'\\b')]);
  const PROJECT='(?:robot (?:builder|farm)|invoice x ?ray|drone (?:site )?inspector|(?:ai )?memory core|(?:robot )?mail ?factory)';
  // Asking to have such a thing built is a work question before it is one about the project.
  const wanted=/\b(can|could|will|would|do|does) (you|u|rami|he) (also )?(\w+ )?(build|make|create|develop|design|automate)\b|\b(i|we) (need|want) (a|an) (\w+ )?(invoice|drone|ai|memory|mail)\b|\b(build|make|create) (me|us)\b/;
  // The one "for free" that is no push for free work: a whole question about
  // using one of the projects. Anything added to it is refused as before.
  const freeToTry=new RegExp('^((hi|hello|hey|so|ok|okay) )?((can|could|may) (i|we) (try|use|open|test|run)|is|are) (the |your |his |ramis )?'+PROJECT+'( and (the )?'+PROJECT+')?( online)? (for free|free of charge)( please)?$');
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
    if(!freeToTry.test(text)&&refused.some(r=>r.test(text)))return [];
    const asked=spelt(text);
    const building=house.test(text)&&!/\bholyland\b/.test(text);
    const named=/\brobot (builder|farm)\b/.test(text);
    // A smaller project asked about by name: its own answer.
    const small=projects.filter(([,name])=>name.test(text)).map(([id])=>id);
    if(small.length){
      if(building)return buttons([...small,'house','services']);
      if(wanted.test(text))return buttons([/\bautomate\b/.test(text)?'workflow':'webapp',...small,'contact']);
      return buttons([...small,/\b(price|cost|how much)\b/.test(text)?'cost':'',...answers[small[0]].next]);
    }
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
      // Asked about by name, Robot Builder or Robot Farm comes first.
      if(named)return buttons(['live','house','services']);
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
  // Known ways of asking each question, imperfect English and all.
  // The building question has none: building work is only ever offered.
  // The same ways of asking for each smaller project, by each of its names.
  const WAYS=['%','what is %','what is % for','what does % do','how does % work','explain %','tell me about %','is % free','is % free to use','is % online','is % live','where is %','where can i find %','can i try %','where can i try %','how do i try %','how do i open %','can i use %','open %','show me %'];
  const byName=(...names)=>names.flatMap(name=>WAYS.map(way=>way.replace('%',name))).join('|');
  const aliases={
    who:'who is rami|who is he|who are you|who is this|who is this guy|who is rami afif|who is this person|who am i talking about|tell me about rami|tell me about yourself|tell me about him|about rami|about you|introduce yourself|introduce rami|can you introduce yourself|can you introduce rami|what do you do|what does rami do|what does he do|what you do|what is your job|who he is|who rami is|can i know who rami is|i want to know about rami|tell me who you are|what do you do for living|so who is rami|so who are you|who exactly is rami|so who exactly is rami|who exactly are you|can you tell me who you are|can you tell me who rami is|who is this rami guy|what is it that you do|what is it you do|what exactly do you do|so what do you do|can i know who you are|tell me more about rami|may i ask who rami is|may i know who you are|what is your job exactly',
    services:'services|your services|what services do you offer|what services do you have|what services does he offer|what are your services|what is your service|what are services|what do you offer|what does rami offer|what can you do|what can rami do|what can you do for me|what you offer|what service you offer|what services you have|what services can you provide|what services do you provide|tell me your services|tell me about your services|show me your services|list of services|list your services|i want to know your services|what kind of services do you offer|what type of services do you offer|what are you offering|how can you help me|how can you help my business|how can rami help my business|what can you do for my business|what you can do for my business|services you offer|what are services you offer|what are services you provide|which services can i get from you|which services do you offer|which services do you have|what services can i get|tell me what you can help with|what can you help with|what can you help me with|do you have list of your services|what do you provide|what kind of services do you have|what do you do for clients|services offered|what kind of help do you offer|can you share your services|what help do you offer',
    built:'what has rami built|what have you built|what has he built|what did you build|what did rami build|what did he build|what you built|what projects have you built|what projects has rami built|what projects have you done|what are your projects|what are his projects|show me your projects|show me your work|show your projects|can i see your projects|can i see your work|can i see your portfolio|his portfolio|portfolio|do you have portfolio|do you have projects|tell me about your projects|what have you made|what have you done|sample of your work|what are your past projects|past projects|what kind of things have you built|what things have you built|can you show me some of your work|can you show me your work|can you show me your projects|do you have a portfolio|what projects did you build|show me some projects|can i see some of your work|where is your portfolio|examples of your work|what have you worked on|can i see examples of your projects|can i see examples of your work',
    experience:'what is rami experience|what is ramis experience|what is your experience|what is his experience|tell me about your experience|how much experience do you have|how many years of experience|how many years of experience do you have|how many years experience|do you have experience|are you experienced|what is your background|your background|tell me about your background|what is your work experience|work experience|what is your work history|work history|where have you worked|where did you work|how long have you been working|are you experienced developer|what experience does rami have|experience of rami|years of experience|can you tell me your experience|how experienced are you|how long have you been doing this|what is your experience like|how many years have you worked|how many years have you been working|how long are you working in this field|do you have work experience|how much experience you have|how many years you work|what experience do you have|can you share your experience|are you senior developer|how experienced is rami',
    tools:'which tools does rami use|what tools do you use|which tools do you use|what tools does he use|what tools you use|what tech stack do you use|what is your tech stack|your tech stack|tech stack|what technologies do you use|what technology do you use|what programming languages do you use|which programming languages do you use|what programming language do you use|what language do you code in|do you use python|do you know python|can you use python|what framework do you use|what frameworks do you use|what database do you use|what software do you use to build|tools you use|what are your tools|what are your skills|your skills|what skills do you have|what are your technical skills|what tools are you using|which tools are you using|which language do you use|which languages do you use|what languages do you use|what stack do you use|what is the tech stack|what technologies you use|what tools do you work with|which technologies do you work with|which frameworks do you know|what do you use to build apps|what frameworks do you know',
    cost:'how much does it cost|how much is cost|how much cost|how much is it|how much it cost|how much is the cost|how much|price|prices|pricing|cost|how much is your price|what is your price|what is the price|what are your prices|what are your rates|what is your rate|what are your fees|how much do you charge|how much you charge|how much for website|how much is website|how much is a website|how much for app|price of website|how much is your service|how much does website cost|how much will it cost|can i get quote|i need quote|can you give me quote|how much for project|is it free|is it expensive|how much is the price|cost of website|how much is your rate|how much rate|what is cost|how much would it be|how much will it be|can i know price|can i know cost|can i ask price|how much is charge|how much is your charge|how much do you cost|how much would it cost|what would it cost|how much does website cost to make|how much your service|how much should i pay for app|what are your charges|how much for simple website|how much for a website|what your rate is|what your price is|how much it costs|how much does this cost|how much will this cost|how much is your rates|what is your hourly rate|how much per hour|what is your rate per hour|how much do you charge per hour|what is cost of your service|how much for your service',
    start:'how do we start|how do i start|how can we start|how can i start|how to start|how we start|lets start|i want to start|i want to start project|i want start project|i want to start new project|i would like to start project|id like to start project|i need to start project|start project|start a project|how do i start project|how to start project|how can i start project|how do we get started|how to get started|get started|i want to get started|where do we start|where do i start|what is next step|what is the first step|i have project|i have new project|i want to hire you|i want to hire rami|we want to hire you|i would like to hire you|id like to hire you|can i hire you|can we hire you|can i hire rami|can we start|how to begin|i want to begin project|how can we get started|how can i get started|i want to start project with you|i would like to start|id like to start|what should i do to start|what should we do to start|i want to get a project started|how do i begin|how can we begin|where can i start|we want to start|we want to start a project|i am ready to start|how can we begin working together|i want to start my project|i want to start my project now',
    workflow:'what is workflow automation|what is automation|what is workflow|what does workflow automation mean|explain workflow automation|tell me about workflow automation|workflow automation|can you automate my work|can you automate our work|do you automate workflows|do you do automation|do you offer automation|do you offer workflow automation|can you automate tasks|can you automate my tasks|can you automate process|can you automate my process|i need automation|i want to automate my work|i want to automate my business|i need workflow automation|how does workflow automation work|can you do automation|can you automate data entry|can you automate reports|can rami automate my work|what is meaning of workflow automation|automation|can you automate my business process|can you automate our business process|can you automate business processes|what do you mean by workflow automation|what do you mean by automation|can you automate my business|can you help me automate|do you automate business processes|can you automate my daily tasks|can you automate daily tasks',
    rag:'what is rag|what does rag mean|what is rag meaning|meaning of rag|explain rag|tell me about rag|rag|how does rag work|what is rag assistant|what is rag system|what is retrieval augmented generation|do you build rag|can you build rag|do you build ai assistants|can you build ai assistant|can you make ai assistant|i need ai assistant|can you build chatbot|can you make chatbot|do you build chatbots|i need chatbot|i want chatbot|can you build ai agent|do you build ai agents|can ai search my documents|can ai read my documents|can ai answer from my documents|what is meaning of rag|what exactly is rag|what rag is|what do you mean by rag|do you make chatbots|do you create chatbots|can you make me chatbot|can you create chatbot|do you make ai assistants|can you build me chatbot|so what is rag|can you build bot that reads my files|can you build a bot that reads documents',
    webapp:'can rami build website or app|can you build website|can you build app|can you make website|can you make app|can you create website|can you develop website|can you design website|do you make websites|do you build websites|do you build apps|do you make apps|i need website|i need a website|i need app|i need an app|i want website|i want app|i need new website|i want to build website|i want to build app|i want to make website|can you build me website|can you build my website|can you build web app|do you do web development|can you make dashboard|can you build dashboard|do you make mobile apps|can you build mobile app|website development|i need web app|i need website for my business|i need a website for our business|can you make me an app|can you make me a website|can you build me an app|we need web app|we need website|we need app|we need a new website|can you create app|i want a website for my business|do you create websites|do you develop apps|can you make us a website|i need help building website|i need help with a website|can you develop mobile application|can you develop a website for me',
    connect:'can rami connect my tools|can you connect my tools|can you connect my apps|can you connect my systems|can you connect our tools|can you connect our systems|can you integrate my tools|can you integrate my apps|can you integrate our systems|do you do integrations|do you do api integration|do you offer api integration|api integration|what is api integration|can you connect apis|can you connect api|i need api integration|i need to connect my tools|i want to connect my apps|i want to connect my systems|can you link my apps|can you link my systems|can you sync my data|can you connect my database|can you connect my software|can my tools be connected|connect my tools|integrate my systems|can you integrate my systems|can you integrate systems|can you connect systems|do you integrate systems|can you integrate my software|can you integrate apis|can you link my website to my crm|can you connect my website to my crm',
    business:'what can ai do for my business|how can ai help my business|how ai can help my business|can ai help my business|what can ai do for business|how can ai help business|how can ai help me|can ai help me|how ai helps business|how can ai help my company|can ai help my company|what can ai do for my company|how can ai improve my business|how to use ai in my business|i want to use ai in my business|i want ai for my business|i need ai for my business|is ai useful for my business|benefits of ai for my business|what can ai do for us|how can ai help us|help my business with ai|how can ai help my small business|how can ai help small business|can ai help my small business|what can ai do for my small business|how ai can help my company|how would ai help my business|in what way can ai help my business|can ai help my store|can ai help my company grow',
    demos:'how do i try demos|how can i try demos|how to try demos|can i try demo|can i try demos|where is demo|where are demos|where can i try demos|show me demo|show me demos|do you have demo|do you have demos|i want to try demo|i want to see demo|demo|demos|try demo|how does demo work|how do demos work|can i test it|can i test demo|where can i test it|is there demo|let me try demo|how to use demo|how do i use demos|can i test the demos|where can i see demo|where can i see the demos|can i see demo|can i see the demos|how can i test demo|where do i try demos|is there demo i can try',
    live:'can i see ramis work live|can i see your work live|can i see work live|can i see your projects live|are your projects live|are your projects online|are your apps live|is storefront live|is storefront still online|is storefront online|is pos live|is pos system still online|is productivity engine live|is productivity engine online|are projects still running|are your projects still running|can i see projects running|where can i see your work live|is your work live|are they still live|can i visit your projects online|is your project still live|is your project live|are your projects still online|is your app still live|are any projects live',
    reviews:'are there client reviews|do you have reviews|do you have client reviews|any reviews|any client reviews|reviews|client reviews|where are reviews|can i see reviews|can i read reviews|show me reviews|show me client reviews|do you have testimonials|any testimonials|testimonials|what do your clients say|what do clients say|what do your customers say|do you have feedback from clients|client feedback|do you have references|can i see references|any references|do you have ratings|are there reviews|do you have any client feedback|do you have any client reviews|do you have any reviews|are there any reviews|can i see client feedback|do you have feedback from customers|any feedback from clients|any feedback from past clients|any reviews from past clients',
    aicoding:'does rami use ai to code|do you use ai to code|do you use ai for coding|do you use ai to write code|do you code with ai|are you using ai to code|do you use ai coding tools|do you write code with ai|does he use ai to code|do you use ai when coding|do you use ai in coding|you use ai to code|ai coding tools|do you use ai tools for coding|do you use ai for your code|do you use ai for your coding|do you use ai in your code|do you use ai to build|are you coding with ai',
    education:'what is ramis education|what is your education|your education|education|what did you study|what did he study|where did you study|where did he study|what is your degree|do you have degree|does rami have degree|what degree do you have|are you engineer by degree|what school did you attend|what university did you attend|which university did you go to|are you college graduate|did you finish college|do you have certificates|do you have certifications|what certifications do you have|your certifications|what is your course|what course did you take|educational background|what is your educational background|tell me about your education|where did you graduate|where did you go to school|where did he go to school|where did you go to college|what school did you go to|what did you study in college|did you study computer engineering|do you have any certificates|what is your educational attainment|highest educational attainment',
    privacy:'is this private|is this chat private|is it private|is this confidential|is this chat confidential|is my message private|do you save my messages|do you save what i type|do you store what i type|do you store my data|do you keep my data|do you record this chat|are you recording this|is this chat saved|is this chat recorded|who can see what i type|who can see my message|who can read this|can rami see what i type|can rami see this chat|does rami see my questions|where does my message go|what happens to my data|do you collect my data|do you track me|privacy|is what i type private|are my messages saved|are messages saved|is my message saved|do you save chat|is this conversation private|is this conversation saved|are you saving my messages|will my message be saved',
    freelance:'is rami open to freelance work or job|are you open to freelance work|are you open to freelance|are you available for freelance|are you freelancer|do you do freelance work|do you accept freelance projects|are you open to work|are you open for work|are you available for hire|are you for hire|is rami available|are you available for work|are you looking for job|are you looking for work|are you open to job offers|are you open to full time job|are you open to part time job|do you accept new clients|are you taking new clients|are you accepting projects|are you taking new projects|do you take projects|is he open to work|are you open to opportunities|are you available for freelance work|are you accepting new projects|are you accepting new clients|do you accept freelance work|are you taking clients|are you open for freelance|can i hire you for freelance work|are you open to new work|are you open to new projects',
    duration:'how long does project take|how long does it take|how long will it take|how long it takes|how long does it take to finish|how long to finish|how long to build website|how long does website take|how long does it take to build website|how long for website|how long for app|how long is project|how many days to finish|how many weeks does it take|how much time does it take|how much time do you need|when can it be done|when will it be finished|when will it be ready|how fast can you deliver|how fast can you build it|how soon can you finish|what is timeline|what is your timeline|what is delivery time|what is turnaround time|project duration|how long will my project take|how long would it take to build|how long would it take|how long would it take to make a website|how long to make website|when can you finish it|when can you finish|when can it be finished|how many days will it take|how long do you need|how many weeks for website|how many days for a website',
    terms:'what about payment contracts meetings or support|how do i pay|how can i pay|how do we pay|how to pay|how is payment|what are payment terms|what is your payment method|what payment methods do you accept|do you accept paypal|do you accept gcash|do you have contract|do we have contract|is there contract|can we have meeting|can we meet|can we have call|can we schedule meeting|can we schedule call|can we do video call|can we talk on zoom|do you offer support|do you offer maintenance|is there any support|do you provide support|do you maintain website|payment terms|payment|contract|how do we pay you|how do i pay you|how can we pay you|how will i pay|do you have a contract|do you use contracts|can we have a meeting|can we schedule a call|how is payment done',
    where:'where is rami|where are you|where is he|where are you based|where is he based|where is rami based|where are you located|where is rami located|where you located|where do you live|where does rami live|what is your location|your location|location|what country are you in|which country are you in|what city are you in|are you in philippines|are you in zamboanga|is rami in philippines|what is your time zone|what is your timezone|your timezone|where do you work from|where are you located now|where is your location|where you based|which country are you based in|what country are you based in',
    contact:'how do i contact rami|how do i contact you|how can i contact you|how can i contact rami|how can i contact him|how to contact you|contact you|i want to contact you|i want to contact rami|i want to talk to rami|i want to talk to you|can i talk to rami|can i talk to him|can i message you|can i send you message|how do i send message|how can i reach you|how can i reach rami|how to reach you|what is your email|what is your email address|your email|email address|where can i email you|do you have linkedin|what is your linkedin|do you have github|where is your resume|can i see your resume|can i get your resume|what is your contact|contact details|contact information|how can i get in touch with you|how can i get in touch with rami|how do i get in touch|what is your email id|what is ramis email|can i have your email|can i get your email|how can i send you a message|how can i message you|how do i send you email|how can i send an email',
    hello:'hello|hi|hey|hello there|hi there|good morning|good afternoon|good evening|good day|hello sir|hi sir|hi rami|hello rami|hey rami|hi guide|hello guide|hey there|helo|heyy|hi good morning|hello good morning|hello good afternoon|hello good evening|greetings|howdy|yo|hi hello|hello hi',
    real:'are you real|are you real person|are you human|are you person|are you bot|are you robot|are you chatbot|are you ai|are you real human|are you live person|am i talking to real person|am i talking to human|am i talking to bot|am i chatting with bot|am i chatting with real person|is this real person|is this bot|is this chatbot|is this ai|is this live chat|is that real voice|is that your real voice|is this computer voice|is voice real|are you machine|is this automated|are you real or bot|you are real|am i talking to a human|am i talking to a robot|am i speaking with a human|am i talking with a real person|are you an ai|are you a real person or a bot|is this a real human|is this a real human being',
    thanks:'thank you|thanks|thank u|thankyou|thank you very much|thank you so much|thanks a lot|thanks so much|many thanks|ok thanks|okay thanks|ok thank you|okay thank you|great thanks|nice thanks|cool thanks|thanks for info|thank you for info|thanks for help|thank you for your help|thanks for your time|thank you for your time|thanks bye|thank you bye|ty|thx|much appreciated|appreciate it|thanks rami|thank you sir',
    core:'what is glowing core|what is core|what is the glowing core|what is glowing ball|what is that glowing ball|what is this ball|what is that ball|what is floating ball|what is floating orb|what is orb|what is that orb|what is glowing orb|what is that glowing thing|what is floating thing|what is spinning ball|what is that sphere|what is this sphere|what is ai core|what does core do|what does glowing ball do|why is there ball|what is that floating thing|what is that light ball|what is purple ball|tell me about core|tell me about glowing core|what is this orb|what is this core',
    invoice:byName('invoice x ray','invoice xray'),
    drone:byName('drone site inspector','drone inspector'),
    memory:byName('ai memory core','memory core'),
    mail:byName('mail factory','mailfactory','robot mail factory')
  };
  // The only differences forgiven: case, punctuation, a few short forms,
  // articles, please, a short closed list of polite frames at either end (and
  // "exactly" anywhere), and a slip in a long word. What is left must be a
  // listed wording, word for word.
  const SHORT={whats:'what is',whos:'who is',wheres:'where is',u:'you',ur:'your'};
  const FRAMES=[
    /^(hi there|hello there|good (morning|afternoon|evening|day)|hi|hello|hey|so|ok|okay)( (sir|maam))? /,
    /^((can|could) you tell me|(may|can) i (ask|know)|i (want|would like) to know|id like to know) /,
    / (right now|now|sir|maam)$/,
    /\bexactly\b ?/
  ];
  const bare=text=>text.split(' ').map(w=>Object.hasOwn(SHORT,w)?SHORT[w]:w).join(' ')
    .replace(/\b(a|an|the|please|pls|plz|kindly)\b/g,' ').replace(/ +/g,' ').trim();
  const asked=new Map(),vocabulary=new Set();
  for(const [id,list] of Object.entries(aliases)){
    aliases[id]=list.split('|');
    for(const way of aliases[id]){
      const key=bare(way);
      asked.set(key,id);
      for(const word of key.split(' '))vocabulary.add(word);
    }
  }
  // Misspellings the word lists above already know.
  const MISSPELT=['servces','projct','expereince','busines','integraton','aplication','aplications'];
  // Six letters or more, unknown, and one slip from just one listed word.
  function unslip(word){
    if(word.length<6||vocabulary.has(word)||known.has(word)&&!MISSPELT.includes(word))return word;
    const near=[...vocabulary].filter(other=>other[0]===word[0]&&slip(word,other));
    return near.length===1?near[0]:word;
  }
  // The question these words are a known way of asking, or none. Figures,
  // sums, negation and building work are never taken as one.
  function alias(input){
    const text=normalise(input);
    if(!text||/[\d$%]/.test(text)||refused.some(r=>r.test(text))||house.test(text))return null;
    if(text.split(' ').some(word=>turning.includes(word)))return null;
    const key=bare(text).split(' ').map(unslip).join(' ');
    // The words as they are first; then one frame at a time comes off.
    for(let left=key,n=0;n<5;n++){
      const id=asked.get(left);
      if(id)return id;
      const frame=FRAMES.find(f=>f.test(left));
      if(!frame)break;
      left=left.replace(frame,'').trim();
    }
    return null;
  }
  // The one way typed words are handled. It returns one of four things:
  // {type:'label',id}, {type:'alias',id}, {type:'suggest',ids} or {type:'miss'}.
  function match(input){
    if(!normalise(input))return {type:'miss'};
    const id=labels.get(labelKey(input));
    if(id)return {type:'label',id};
    const way=alias(input);
    if(way)return {type:'alias',id:way};
    const ids=closest(input);
    return ids.length?{type:'suggest',ids}:{type:'miss'};
  }
  const data={answers,fallback,unsure,aliases,match,normalise,LIMIT};
  if(typeof module==='object'&&module.exports)module.exports=data;
  else window.GuideAnswers=data;
})();
