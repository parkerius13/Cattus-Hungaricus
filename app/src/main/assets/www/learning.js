// Teaching annotations reference the same records as the dictionary, builder and lessons.
const learningSentences = new Map(), lessonById = new Map(), guideByLesson = new Map();
function prepareLearning() {
  SENTENCE_BANK.forEach(sample => learningSentences.set(sample.latin, sample));
  Object.entries(GROUPS).forEach(([group, data]) =>
    data.lessons.forEach((lesson, i) => lessonById.set(group + "-" + i, lesson)));
  C.lessons.forEach((lesson, i) => lessonById.set("core-" + i, lesson));
  LESSON_GUIDES.forEach(guide => guide.lessons.forEach(id => guideByLesson.set(id, guide)));
  Object.entries(TRANSFER_EXAMPLES).forEach(([id, refs]) => {
    const lesson = lessonById.get(id);
    for (const ref of refs) {
      const sample = learningSentences.get(ref);
      if (!lesson.sentences.includes(sample)) lesson.sentences.push(sample);
    }
    lesson.words = uniqueKeys(lesson.words.concat(refs.flatMap(ref => learningSentences.get(ref).words)));
  });
}
function learningState() {
  const valid = value => value && typeof value === "object" && !Array.isArray(value);
  if (!valid(st.learning)) st.learning = {};
  for (const key of ["completed", "review", "abstracts", "phrases"]) {
    if (!valid(st.learning[key])) st.learning[key] = {};
  }
  return st.learning;
}
function sessionLessonId(s) {
  return s.groupKey ? s.groupKey + "-" + s.groupIndex : "core-" + s.lesson;
}
function appendText(parent, tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  parent.appendChild(el);
  return el;
}
function openLessonGuide(s) {
  const id = sessionLessonId(s), guide = guideByLesson.get(id);
  const completed = learningState().completed[id] || (s.groupKey ?
    st.groupDone[id] || Object.prototype.hasOwnProperty.call(st.groupScores, id) : st.lessonsDone[s.lesson]);
  s.guided = !!guide && !completed;
  const panel = $("scenePanel");
  panel.hidden = !s.guided;
  if (!s.guided) return;
  $("sceneContext").textContent = guide.scene;
  $("sceneTranslations").open = false;
  $("scenePair").innerHTML = "";
  $("sceneGloss").innerHTML = "";
  for (const latin of guide.pair) {
    const sample = learningSentences.get(latin);
    appendText($("scenePair"), "li", sample.latin).lang = "la";
    appendText($("sceneGloss"), "li", sample.translation);
  }
  $("sceneQuestion").textContent = guide.question;
}
function observationTask(guide) {
  const choices = guide.pair.concat(["Mindkettőből ez következik.", "Egyikből sem következik."]);
  return {type:"grammar", observation:true,
    check:ruleQ(guide.question, choices, choices[guide.answer])};
}
function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}
function displayDay(day) {
  return new Date(day * 86400000).toLocaleDateString("hu-HU", {month:"long", day:"numeric", timeZone:"UTC"});
}
const reviewPatterns = [
  {id:"recipient", label:"Az átadás és küldés címzettje", note:"Kinek jut a levél vagy az ajándék? A címzett dativusban, az átadott dolog accusativusban áll.",
    items:[["Regina feminae litteram mittit","feminae"],["Femina reginae pecuniam dat","reginae"],["Agricola nautae pecūniam dat","nautae"],["Litterās fēminīs mittimus","feminis"],["Reginae columbīs aquam dant","columbis"],["Puer donum matri dat.","matri"],["Legatus litteras regi tradit.","regi"]]},
  {id:"respond", label:"A respondeo címzettje", note:"A respondeo mellett a válasz címzettje dativusban áll.",
    items:[["Litteris lectis, rex legato respondet.","legato"],["Epistula lecta, mater filio respondet.","filio"],["Legati nobis respondent.","nobis"]]},
  {id:"consult", label:"A consulo két vonzata", note:"A consulo accusativusszal tanácskérést, dativusszal gondoskodást fejez ki.",
    items:[["Legatus regem consulit.","regem"],["Legatus regi consulit.","regi"]]},
  {id:"aci-time", label:"Az ACI időviszonya", note:"Az infinitivus idejét a közlő ige idejéhez viszonyítsd.",
    items:[["Scio reginam venisse.","venisse"],["Scio reginam venire.","venire"],["Scio reginam venturam esse.","venturam esse"],["Rex dixit legatos venturos esse.","venturos esse"],["Rex dicit reginam venisse","venisse"],["Nuntius dicit hostem captum esse","captum esse"]]},
  {id:"necessity", label:"Kire hárul a kötelezettség?", note:"A gerundivum az alannyal egyezik. A kötelezett személyt dativus jelölheti.",
    items:[["Urbs nobis defendenda est","nobis defendenda"],["Portae militibus servandae sunt.","militibus servandae"],["Epistula mihi legenda erat.","mihi legenda"],["Liber mihi legendus est.","mihi legendus"]]},
  {id:"prior-event", label:"Ablativus absolutus · előidejűség", note:"A főnév és a befejezett participium ablativusban egyeznek. Ez a cselekvés a főmondat eseménye előtt megy végbe.",
    items:[["Litteris acceptis, rex responsum dat","litteris acceptis"],["Urbe capta, cives litteram mittunt","urbe capta"],["Pace facta, legati domum redeunt.","pace facta"],["Hostibus captis, rex ad urbem venit","hostibus captis"],["Epistula lecta, mater filio respondet.","epistula lecta"],["Litteris lectis, rex legato respondet.","litteris lectis"]]},
  {id:"place",label:"Hely, irány és kiindulópont",note:"A helynév alakjából és az igéből döntsd el, hogy a mondat a hol, hová vagy honnan kérdésre válaszol.",
    items:[["Legatus Romae habitat.","Romae"],["Mercator Romam proficiscitur.","Romam"],["Nuntius Roma venit.","Roma"],["Puer domi manebat.","domi"],["Puella domum currit.","domum"],["Pater prima luce domo discessit.","domo"]]},
  {id:"sequence",label:"Függő kérdés · időegyeztetés",note:"Előbb keresd meg a kérdezést jelentő főigét, majd ahhoz viszonyítsd a mellékmondat cselekvését.",
    items:[["Quaero ubi legatus maneat.","maneat"],["Quaero quid legatus scripserit.","scripserit"],["Quaero quid legatus scripturus sit.","scripturus sit"],["Rex quaesivit ubi legatus maneret.","maneret"],["Rex quaesivit quid legatus scripsisset.","scripsisset"],["Dux quaesivit num milites flumen transire possent.","possent"]]}
];
function patternFor(sample, input) {
  return reviewPatterns.find(p => p.items.some(([latin, cue]) => {
    if (latin !== sample.latin) return false;
    if (!input) return true;
    const tokens = latinTokens(input);
    return latinTokens(cue).some(word => !tokens.includes(word));
  }));
}
function caseDescriptor(task) {
  if (task.type !== "inflection") return null;
  const [prompt] = task.data, lemma = normalizedForm(prompt.split(/[,—(]/)[0]);
  const word = NOUN_BY_LEMMA.get(lemma);
  const requested = nounPromptTarget(prompt);
  if (!word || !requested) return null;
  const {caseKey, plural} = requested;
  const label = word.declension + ". declinatio · " + nounTarget(caseKey,plural);
  return {id:["form",word.declension,caseKey,Number(plural)].join(":"), label, last:word.key};
}
function reviewDescriptor(task, session, input) {
  const sample = task.sentence || (task.observation && learningSentences.get(task.check[task.check[5]+1]));
  const last = sample?.latin || task.data?.[0] || task.check?.[0] || "";
  const form = caseDescriptor(task);
  if (form) return form;
  if (task.reviewId) {
    const entry = learningState().review[task.reviewId];
    if (entry) return {id:task.reviewId, label:entry.label, last};
  }
  if (task.type === "phrase") {
    const group = PHRASE_GROUPS.find(g => g.id===task.group);
    return {id:"phrase:"+group.id,label:"Szókapcsolatok · "+group.title,last};
  }
  if (task.type === "word") return {id:"word:" + task.word, label:"Szóhasználat · " + dictionaryForm(task.word), last};
  const pattern = sample && patternFor(sample, input);
  if (pattern) return {id:"pattern:" + pattern.id, label:pattern.label, last};
  let topic = session && !session.review ? sessionLessonId(session) : null;
  if (!topic && sample) topic = sample.tags.find(tag => !tag.startsWith("exam") && lessonById.has(tag));
  if (topic && !topic.startsWith("exam") && lessonById.has(topic)) return {id:"lesson:" + topic, label:lessonById.get(topic).title, last};
  if (sample?.family) return {id:"family:" + sample.family, label:"Tagmondatok kapcsolata", last};
  if (sample) {
    const lemma = sample.words.find(k => WORD_BY_KEY.get(k).part === "verb" && k !== "sum") || sample.words[0];
    return {id:"word:" + lemma, label:"Szóhasználat · " + dictionaryForm(lemma), last};
  }
  if (topic && lessonById.has(topic)) return {id:"lesson:" + topic, label:lessonById.get(topic).title, last};
  return null;
}
function rememberMistake(task, session, input) {
  if (task.reviewLogged) return;
  const target = reviewDescriptor(task, session, input);
  if (!target) return;
  task.reviewLogged = true;
  const entries = learningState().review, previous = entries[target.id];
  const recent = Array.isArray(previous?.recent) ? previous.recent : [];
  entries[target.id] = {label:target.label, due:dayNumber()+2, stage:0,
    recent:[target.last, ...recent.filter(item => item !== target.last)].filter(Boolean).slice(0,5)};
  save();
}
function reviewSuccess(task) {
  if (!task.reviewId || task.hadError || task.reviewLogged || task.reviewCounted) return;
  const entries = learningState().review, entry = entries[task.reviewId];
  if (!entry || entry.due > dayNumber()) return;
  task.reviewCounted = true;
  if (entry.stage === 1) delete entries[task.reviewId];
  else {
    entry.stage = 1;
    entry.due = dayNumber()+7;
    const ref = task.sentence?.latin || caseDescriptor(task)?.last;
    if (ref) entry.recent = [ref, ...entry.recent.filter(x => x !== ref)].slice(0,5);
  }
  save();
}
function sortedReviews() {
  return Object.entries(learningState().review).filter(([,e]) => e && typeof e.label==="string" &&
    Number.isInteger(e.due) && (e.stage===0 || e.stage===1) && Array.isArray(e.recent))
    .sort((a,b) => a[1].due-b[1].due);
}
function reviewTask(id, entry, blocked, lesson) {
  const [kind, ...pieces] = id.split(":"), key = pieces.join(":");
  if (kind === "form") {
    const [declension,c,n] = pieces;
    const plural = n === "1";
    if (!caseKeys.includes(c) || !["1","0"].includes(n)) return null;
    const candidates = (lesson ? availableWords() : WORD_BANK).filter(w => Number(w.declension) === Number(declension) &&
      w.key !== entry.recent[0] && nounForm(w,c,plural));
    const pool = candidates.filter(w => !entry.recent.includes(w.key));
    const word = shuf(pool.length ? pool : candidates)[0];
    if (!word) return null;
    return {type:"inflection", reviewId:id, data:[word.form + " — " + nounTarget(c,plural),
      nounForm(word,c,plural),"A szótári alakból keresd meg a tövet és illeszd hozzá a kért eset végződését."]};
  }
  let pool;
  if (kind === "pattern") pool = (reviewPatterns.find(p => p.id===key)?.items || []).map(([latin]) => learningSentences.get(latin));
  else if (kind === "lesson") pool = lessonById.get(key)?.sentences;
  else if (kind === "word") pool = SENTENCE_BANK.filter(s => s.words.includes(key));
  else if (kind === "family") pool = SENTENCE_BANK.filter(s => s.family === key);
  else if (kind === "phrase") {
    const group=PHRASE_GROUPS.find(g=>g.id===key);
    pool=group?.entries.flatMap(e=>e.uses.map(([ref])=>learningSentences.get(ref)));
  }
  if (!pool) return null;
  const level = lesson ? Math.max(...lesson.sentences.map(s => s.level)) : Infinity;
  const candidates = pool.filter(s => s && !blocked.has(s.latin) && s.latin !== entry.recent[0] && s.level <= level);
  if (!candidates.length) return null;
  const recentSamples = entry.recent.map(ref=>learningSentences.get(ref)).filter(Boolean);
  const fresh = candidates.filter(s => !entry.recent.includes(s.latin));
  const options = fresh.length ? fresh : candidates;
  // Prefer changed participants or vocabulary before rotating back to an old sentence family.
  const source = recentSamples[0];
  const varied = source ? options.filter(s => (!s.family || s.family!==source.family) && s.words.some(k=>!source.words.includes(k))) : [];
  return {type:"sentence", sentence:shuf(varied.length ? varied : options)[0], reviewId:id};
}
function insertDuePractice(tasks, lesson, guide) {
  const excluded = tasks.filter(t=>t.sentence).map(t=>t.sentence.latin).concat(guide ? guide.pair : []);
  for (const [id,entry] of sortedReviews()) {
    if (entry.due > dayNumber()) break;
    const type = id.startsWith("form:") ? "inflection" : "sentence";
    for (const [i,task] of tasks.entries()) {
      if (task.type!==type) continue;
      const blocked=new Set(excluded.filter(latin=>latin!==task.sentence?.latin));
      const replacement=reviewTask(id,entry,blocked,lesson);
      if (replacement) {tasks[i]=replacement;return;}
    }
  }
}
function refreshReviewList() {
  const entries = sortedReviews(), due = entries.filter(([,e])=>e.due<=dayNumber());
  $("dueStart").disabled = !due.length;
  $("dueSummary").textContent = due.length ? "Ma esedékes: " + due.length + "." : entries.length ?
    "A következő ismétlés " + displayDay(entries[0][1].due) + "." :
    "Ha egy szerkezet vagy szó gondot okoz, két nap múlva új példával tér vissza.";
  $("dueList").innerHTML = "";
  for (const [id,entry] of entries.slice(0,5)) {
    let label = entry.label;
    if (id.startsWith("word:")) label = "Szóhasználat · " + dictionaryLabel(id.slice(5));
    if (id.startsWith("form:")) {
      const [,declension,c,n] = id.split(":");
      if (caseKeys.includes(c) && ["0","1"].includes(n)) label = declension + ". declinatio · " + nounTarget(c,n === "1");
    }
    appendText($("dueList"),"li",label + " · " + (entry.due<=dayNumber() ? "esedékes" : displayDay(entry.due)));
  }
}
function startDueReview() {
  const tasks=[], blocked = new Set();
  for (const [id,entry] of sortedReviews()) {
    if (entry.due>dayNumber() || tasks.length===3) break;
    const task = reviewTask(id,entry,blocked);
    if (!task) continue;
    if (task.sentence) blocked.add(task.sentence.latin);
    tasks.push(task);
  }
  if (tasks.length) launchPracticeRound(tasks,"Esedékes ismétlés",{delayed:true});
}

// Align a declined bank noun with its inflected Hungarian counterpart in this translation.
// Both sides must fit before a role is used as feedback. Ambiguous forms fall through.
function translationRoles(sample, words) {
  const latin=latinTokens(sample.latin), hu=sample.translation.match(/[\p{L}-]+/gu) || [];
  const targets=[
    ["dat",/^(?:a?k|e?k|o?k)?n(?:ak|ek)$/,"Kinek vagy minek?"],
    ["acc",/^(?:t|at|et|ot|kat|akat|eket|okat)$/,"Kit vagy mit?"],
    ["abl",/^(?:a?k|e?k|o?k)?(?:ban|ben|nal|nel|on|en)$/,"Hol vagy kinél?"],
    ["abl",/^(?:a?k|e?k|o?k)?(?:bol|rol|tol)$/,"Honnan, kitől vagy mitől?"],
    ["acc",/^(?:a?k|e?k|o?k)?(?:ba|be|ra|re|hoz|hez)$/,"Hová vagy kihez?"]
  ];
  const result=[], used=new Set();
  for (const [gramCase, suffix, question] of targets) {
    for (const w of words) {
      if (!w.declension || used.has(w.key)) continue;
      const latinForms=[false,true].flatMap(n=>(nounForm(w,gramCase,n)||"").split("|").filter(Boolean).map(normalizedForm));
      const latinWord=latin.find(t=>latinForms.includes(t));
      if (!latinWord) continue;
      const stems=w.meaning.toLowerCase().split(/[,;/]/).map(s=>dictionaryText(s.trim())).filter(s=>s.length>=3 && !s.includes(" "));
      const i=hu.findIndex(h=>stems.some(stem=>{
        const token=dictionaryText(h);
        return token.startsWith(stem) && suffix.test(token.slice(stem.length));
      }));
      if (i<0) continue;
      const article=i && /^(?:a|az|egy)$/i.test(hu[i-1]) ? hu[i-1]+" " : "";
      result.push([question+" („"+latinWord+"”)",article+hu[i]]);used.add(w.key);
      if (result.length===2) return result;
    }
  }
  return result;
}
function translationChecks(sample) {
  const authored = TRANSLATION_NOTES[sample.latin];
  if (authored) return authored.points;
  const hu = sample.translation.replace(/[.!?]+$/, ""), comma = hu.indexOf(",");
  if (comma > 0) {
    const first = hu.slice(0,comma), second = hu.slice(comma+1).trim();
    const pairs = [
      [/^ha\s/i,"Mi a feltétel?","Mi történik ebben az esetben?"],
      [/^miután\s/i,"Mi történt előbb?","Mi következett ezután?"],
      [/^(?:amikor|miközben|amíg|mielőtt|amint|mialatt|valahányszor)\s/i,"Mi adja az időbeli keretet?","Mi a hozzá kapcsolt esemény?"],
      [/^(?:mivel|minthogy)\s/i,"Mi az ok?","Mi következik belőle?"],
      [/^(?:bár|noha|jóllehet)\s/i,"Milyen körülményt ismer el a beszélő?","Mit állít ennek ellenére?"],
      [/^(?:aki|bárki|akik|mindazok)\s/i,"Kikre vonatkozik a kijelentés?","Mit állít róluk a mondat?"]
    ];
    for (const [pattern,left,right] of pairs) if (pattern.test(first)) return [[left,first],[right,second]];
    if (/^hogy\s/i.test(second)) return [["Melyik állítást fejti ki a hogy-os rész?",first],["Mi a hozzá tartozó közlés, kérés vagy szándék?",second]];
    if (/^mert\s/i.test(second)) return [["Mi az állítás?",first],["Mivel indokolja a beszélő?",second]];
    if (/^(de|hanem|mégis)\s/i.test(second)) return [["Mi áll a szembeállítás első oldalán?",first],["Mit állít vele szembe a mondat?",second]];
    if (/^ha\s/i.test(second)) return [["Mit állít a főmondat?",first],["Melyik feltétel mellett?",second]];
    const relative=second.match(/^((?:aki|amit|amely|ahol)[^,]+),\s*(.+)$/i);
    if (relative) return [["Mi a főmondat állítása?",first+" "+relative[2]],["Mivel azonosítja a mellékmondat a szereplőt vagy dolgot?",relative[1]]];
  }
  const points=[], used=new Set(), words=sample.words.map(k=>WORD_BY_KEY.get(k));
  const joined=hu.split(/,? és /);
  if (joined.length===2 && latinParts(sample.latin).some(part=>["et","atque","ac"].includes(part[0]))) {
    return [["Mit közöl az első tagmondat?",joined[0]],["Mivel folytatódik a közlés?",joined[1]]];
  }
  const lead = hu.match(/^(?:Az?|Egy) ([\p{L}-]+)(?:\s|$)/u), latin=latinTokens(sample.latin);
  // Only identify an explicit subject when both the Latin nominative and the Hungarian noun agree.
  if (lead && words.some(w=>w.part==="verb")) {
    const actor = words.find(w => w.declension && [false,true].some(n =>
      (nounForm(w,"nom",n)||"").split("|").some(v=>latin[0]===normalizedForm(v)) &&
      w.meaning.toLowerCase().split(/[,;/]/).some(gloss => {
        const s=dictionaryText(gloss.trim()), h=dictionaryText(lead[1]);
        return n ? s && ["k","ak","ek","ok"].some(end=>s+end===h) : s===h;
      })));
    if (actor) {
      const predicate=hu.slice(lead[0].length).trim();
      points.push(["Ki vagy mi a mondat alanya?",lead[0].trim()]);
      if (predicate) points.push(["Mit állít róla a mondat?",predicate]);
      used.add(actor.key);
    }
  }
  if (points.length===2) return points;
  const questionWord={quis:"ki?",quem:"kit?",cui:"kinek?",quid:"mi vagy mit?",uter:"a kettő közül melyik?",ubi:"hol?",cur:"miért?"}[latin[0]];
  if (sample.latin.endsWith("?") && questionWord)
    return [["Mire kérdez rá a latin kérdőszó?",latin[0]+" — "+questionWord],["Mit szeretne megtudni a beszélő?",sample.translation]];
  if (latin[0]==="o") return [["Mire szolgál az ō?", "Megszólít valakit vagy valamit."],["Kihez vagy mihez fordul a beszélő?",sample.translation]];
  const lexical = words.filter(w=>["verb","noun","adjective","adverb"].includes(w.part) && !used.has(w.key))
    .sort((a,b)=>Number(b.part==="verb" && b.key!=="sum")-Number(a.part==="verb" && a.key!=="sum"));
  if (/\b(?:non|nemo|nihil|numquam|nemini)\b/i.test(sample.latin) && /\b(?:nem|senki|semmi|soha)/i.test(hu)) {
    points.push(["Mi esik a tagadás hatókörébe?",hu]);
  }
  const roles=translationRoles(sample, words);
  points.push(...roles.slice(0,2-points.length));
  if (points.length===2) return points;
  if (!points.length || roles.length) points.push([sample.latin.endsWith("?") ? "Mire kérdez rá a mondat?" :
    words.some(w=>w.part==="verb") ? "Milyen eseményt, viszonyt vagy állapotot adsz vissza?" : "Mi a kifejezés értelme?",
    sample.translation]);
  for (const w of lexical) {
    if (points.length===2) break;
    const prompt = w.part==="verb" ? "Melyik ige jelentését kell visszaadnod?" : "Melyik szó jelentését őrizted meg?";
    points.push([prompt,dictionaryLabel(w.key)+" — "+w.meaning]);
  }
  if (points.length < 2) points.push(["Mi a teljes kifejezés értelme ebben a helyzetben?",sample.translation]);
  return points;
}
function showTranslationChecks(sample) {
  const root=$("taskRubric");
  root.innerHTML="";root.hidden=false;
  appendText(root,"strong","Fordításod ellenőrzése");
  const list=document.createElement("ul");
  for (const [question,answer] of translationChecks(sample)) {
    const li=document.createElement("li");
    appendText(li,"b",question+" ");appendText(li,"span",answer);list.appendChild(li);
  }
  root.appendChild(list);
  const variants=TRANSLATION_NOTES[sample.latin]?.variants;
  if (variants?.length) appendText(root,"p","Másik jó megfogalmazás: "+variants[0]);
}
function acceptedTranslation(typed,sample) {
  const answer=normalizedHungarian(typed);
  return [sample.translation,...(TRANSLATION_NOTES[sample.latin]?.variants || [])].some(v=>normalizedHungarian(v)===answer);
}
function startPhraseRound() {
  const group=PHRASE_GROUPS.find(g=>g.id===$("phrasePick").value);
  if (!group) return;
  const memory=learningState().phrases[group.id] || {};
  const recall=Number(memory.rounds)>0;
  const tasks=shuf(group.entries).map(entry=>{
    const others=entry.uses.filter(([latin])=>latin!==memory.last?.[entry.phrase]);
    const [latin,gap]=shuf(others.length ? others : entry.uses)[0];
    return {type:"phrase",group:group.id,entry,recall,gap,sentence:learningSentences.get(latin)};
  });
  launchPracticeRound(tasks,"Szókapcsolatok",{phraseGroup:group.id});
}
function finishPhraseMemory(s) {
  const phrases=learningState().phrases, previous=phrases[s.phraseGroup];
  const last={};
  s.tasks.forEach(t=>{last[t.entry.phrase]=t.sentence.latin;});
  phrases[s.phraseGroup]={last,rounds:(Number(previous?.rounds)||0)+1};
  save();
}
function renderPhraseTask(t) {
  const sample=t.sentence, input=$("taskInput"), group=PHRASE_GROUPS.find(g=>g.id===t.group);
  $("taskPrompt").textContent=t.recall?"Írd be a hiányzó latin kifejezést a mondatba illő alakban!":"Melyik szókapcsolat illik ide?";
  $("taskDetail").textContent=sample.translation+"\n"+sample.latin.replace(t.gap,"________");
  const complete=()=>{
    renderDictionaryHints($("taskDictionary"),sample.words);
    $("taskDictionary").hidden=false;
    return t.entry.phrase+" — "+t.entry.meaning+". A mondatban: "+sample.latin;
  };
  if (!t.recall) {
    for (const entry of shuf(group.entries)) {
      const button=appendText($("taskOptions"),"button",entry.phrase);
      button.className="opt";
      button.onclick=()=>chooseTask(button,entry===t.entry,complete(),t.entry.phrase+" · "+sample.latin);
    }
    return;
  }
  input.hidden=false;input.lang="la";input.placeholder="A hiányzó latin rész";
  const check=()=>{
    if (input.disabled) return;
    if (!input.value.trim()) {$("taskFeedback").textContent="Előbb töltsd ki a hiányzó részt.";return;}
    const ok=latinAnswerMatches(input.value,{latin:t.gap});
    $("taskFeedback").textContent=(ok?"Helyes. ":"Mintamegoldás: "+t.gap+". ")+complete();
    if (!ok) {t.hadError=true;rememberMistake(t,lessonSession);return;}
    if (!t.hadError) lessonSession.firstTryCorrect++;
    input.disabled=true;resetKeyboardLayout();
    $("taskActions").innerHTML="";addAction("Folytatás",nextTask,true);
  };
  input.onfocus=()=>setTimeout(keepTaskInputVisible,120);
  input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();check();}};
  addAction("Ellenőrzés",check,true);
}
function renderInference(reading) {
  const available=reading.title===CASTLE_INFERENCE.title;
  $("inferenceBox").hidden=!available;
  if (!available) return;
  $("inferenceQuestion").textContent=CASTLE_INFERENCE.question;
  selectOptions($("inferenceChoice"),[["","Válassz értelmezést"]].concat(shuf(CASTLE_INFERENCE.choices).map(c=>[c,c])));
  $("inferenceChoice").value="";$("inferenceEvidence").value="";
  $("inferenceFeedback").textContent="";
  $("inferenceCheck").onclick=()=>{
    const choice=$("inferenceChoice").value, typed=$("inferenceEvidence").value.trim();
    if (!choice || !typed) {$("inferenceFeedback").textContent="Válassz értelmezést, és másold ki hozzá a latin feltételt.";return;}
    const tokens=latinTokens(typed).join(" ");
    const evidence=[CASTLE_INFERENCE.evidence, reading.sentences[3]].some(s=>latinTokens(s).join(" ")===tokens);
    const correct=choice===CASTLE_INFERENCE.choices[0];
    $("inferenceFeedback").textContent=(correct && evidence?"Helyes. ":correct?"A feltételt jól értetted. A latin bizonyíték: ":"A katonák a gabona átvételéhez kötik az ottmaradást. A latin bizonyíték: ")+
      CASTLE_INFERENCE.evidence+" — ha megkapjuk a gabonát.";
  };
}
function renderAbstract() {
  const guide=ABSTRACT_GUIDES.find(g=>g.id===$("abstractPick").value) || ABSTRACT_GUIDES[0];
  const reading=FELIS_READINGS.find(r=>r.title===guide.title), root=$("abstractText");
  const draft=$("abstractInput"), feedback=$("abstractFeedback");
  function source(reveal) {
    root.innerHTML="";
    reading.sentences.forEach((latin,index)=>{
      const p=appendText(root,"p","");
      const sample=learningSentences.get(latin);
      const quotes=reveal ? guide.evidence.filter(([n])=>n===index).map(([,q])=>q).sort((a,b)=>latin.indexOf(a)-latin.indexOf(b)) : [];
      let at=0;
      for (const quote of quotes) {
        const start=sample.latin.indexOf(quote,at);
        if(start<0)continue;
        appendText(p,"span",sample.latin.slice(at,start));appendText(p,"mark",quote);at=start+quote.length;
      }
      appendText(p,"span",sample.latin.slice(at));
    });
  }
  $("abstractPrompt").textContent=guide.prompt;
  draft.value="";draft.disabled=false;
  $("abstractCompare").hidden=false;$("abstractResult").hidden=true;
  $("abstractCriteria").innerHTML="";$("abstractModel").textContent="";feedback.textContent="";
  source(false);
  $("abstractCompare").onclick=()=>{
    if (draft.disabled) return;
    if (!draft.value.trim()) {feedback.textContent="Előbb írd meg a saját regesztádat.";return;}
    draft.disabled=true;$("abstractCompare").hidden=true;$("abstractResult").hidden=false;
    feedback.textContent="";source(true);
    $("abstractModel").textContent=guide.model;
    const boxes=guide.evidence.map(([n,quote,meaning])=>{
      const label=document.createElement("label"), box=document.createElement("input");
      box.type="checkbox";label.appendChild(box);
      appendText(label,"span",meaning+" ("+(n+1)+". mondat: "+quote+")");
      $("abstractCriteria").appendChild(label);
      return box;
    });
    $("abstractGrade").disabled=false;
    $("abstractGrade").onclick=()=>{
      if ($("abstractGrade").disabled) return;
      $("abstractGrade").disabled=true;
      const count=boxes.filter(box=>box.checked).length;
      boxes.forEach(box=>{box.disabled=true;});
      const stats=learningState().abstracts, prev=stats[guide.id];
      stats[guide.id]={attempts:(Number(prev?.attempts)||0)+1,best:Math.max(Number(prev?.best)||0,count)};
      save();
      feedback.textContent="Saját értékelésed: "+count+" / "+boxes.length+" tartalmi elem. "+
        (count===boxes.length?"Minden lényeges elem szerepel.":"A kimaradt elemekhez keresd meg a kiemelt latin szöveghelyet.");
    };
  };
  $("abstractEdit").onclick=()=>{
    const text=draft.value;
    renderAbstract();
    draft.value=text;draft.focus();
  };
  $("abstractNext").onclick=()=>{
    const stats=learningState().abstracts;
    const others=shuf(ABSTRACT_GUIDES.filter(g=>g!==guide)).sort((a,b)=>(stats[a.id]?.attempts||0)-(stats[b.id]?.attempts||0));
    $("abstractPick").value=others[0].id;renderAbstract();
  };
}
function installLearningViews() {
  selectOptions($("phrasePick"),PHRASE_GROUPS.map(g=>[g.id,g.title]));
  $("phrasePick").value=PHRASE_GROUPS[0].id;
  $("phraseStart").onclick=startPhraseRound;
  $("dueStart").onclick=startDueReview;
  selectOptions($("abstractPick"),ABSTRACT_GUIDES.map(g=>[g.id,g.title]));
  $("abstractPick").value="castle-request";
  $("abstractPick").onchange=renderAbstract;
  renderAbstract();refreshReviewList();
}
