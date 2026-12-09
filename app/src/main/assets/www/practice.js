// The same answer rules apply in lessons and in the independent sentence builder.
function latinTokens(text) {
  return normalizedForm(text).replace(/[^a-z\s]/g, " ").trim().split(/\s+/).filter(Boolean);
}
const subordinateMarkers = new Set("ubi quando quomodo quare quoniam utrum quis quid cur quod quem cui cuius quanta qualis num quia quoniam si nisi ut ne quin donec postquam priusquam quamquam dum num utrum".split(" "));
function latinParts(text) {
  const groups = [];
  text.split(/[,;:!?—]+/).forEach(function(part) {
    let current = [];
    latinTokens(part).forEach(function(token) {
      if (current.length && subordinateMarkers.has(token) && !(token === "ne" && current.includes("quidem"))) {
        groups.push(current);
        current = [];
      }
      current.push(token);
    });
    if (current.length) groups.push(current);
  });
  return groups;
}
function segmentMatches(expected, actual) {
  if (expected.slice().sort().join(" ") !== actual.slice().sort().join(" ")) return false;
  if (subordinateMarkers.has(expected[0]) && actual[0] !== expected[0]) return false;
  const anchors = new Set(["non","haud","nec","neque","sine","propter","apud","inter","contra","pro","ab","ad","ex","de","in","sub","cum","super","per","ante","post","trans","ultra"]);
  const temporalCum=expected[0]==="cum" && expected.some(w=>/(?:ret|rent|isset|issent|erat|erant|sit|sint)$/.test(w));
  const pairs = words => words.flatMap((w,i) => anchors.has(w) && !(w==="cum" && temporalCum) && i+1<words.length ? [w+" "+words[i+1]] : []).sort().join("|");
  return pairs(expected) === pairs(actual);
}
function latinAnswerMatches(input, sample) {
  const actual = latinTokens(input);
  const forms = [sample.latin].concat(sample.answers || []);
  return forms.some(function(form) {
    const expected = latinTokens(form);
    if (actual.length !== expected.length) return false;
    if (actual.join(" ") === expected.join(" ")) return true;
    const parts = latinParts(form);
    // Keep an inserted relative clause between the two pieces of its main clause.
    const inset = parts.length >= 3 && /,\s*(?:in\s+)?qu(?:i|ae|od|em|am|as|os|ibus|o|a|ius|orum|arum)\b/i.test(normalizedForm(form));
    function fits(offset, used) {
      if (offset === actual.length) return used.size === parts.length;
      return parts.some(function(part,i) {
        if (used.has(i) || (inset && i!==used.size) || !segmentMatches(part,actual.slice(offset,offset+part.length))) return false;
        const next = new Set(used);
        next.add(i);
        return fits(offset+part.length,next);
      });
    }
    return fits(0,new Set());
  });
}
function latinCorrection(input, sample) {
  const sameWords = normalizedSentence(input) === normalizedSentence(sample.latin);
  return (sameWords ? "A szóalakok megvannak. Ellenőrizd, melyik tagmondathoz tartozik az ige, és mire vonatkozik a tagadás vagy az elöljáró." : "Ellenőrizd a szavakat, az eseteket és az igealakot.") + " Mintamegoldás: " + sample.latin;
}

function installCourseTopics() {
  FELIS_LESSONS.forEach(function(def) {
    let group = GROUPS[def.group];
    if (!group) {
      let card = TOPICS.find(item => item.name === def.name);
      if (!card) {
        card={name:def.name,icon:"§",color:"#337d80"};
        TOPICS.push(card);
      }
      card.group=def.group;
      group = GROUPS[def.group] = {name:def.name, color:card.color, requires:def.requires, lessons:[]};
    }
    const lesson = groupLesson(def.title,def.name,"",0,"Figyeld meg a példák alakjait, majd alkalmazd a szabályt a saját fordításodban.",def.grammar,[],def.rules[0]);
    lesson.taskMode="applied";
    lesson.rules=def.rules;
    lesson.forms=def.forms;
    group.lessons.push(lesson);
  });
  const extras={
    "gerundive":[["Alakítsd át egyeztetett gerundivummal: ars epistulas scribendi","ars epistularum scribendarum","A főnév genitivusba kerül, a gerundivum vele egyezik."],["Alakítsd át gerundiummal és tárggyal: cupidus urbis videndae","cupidus urbem videndi","A videndi mellett az urbem a tárgy."]],
    "oblique":[["A követ mondja: „Venio.” Folytasd: Legatus dixit …","se venire","A közlő személyére a se utal."],["„Mitte litteras!” Egészítsd ki: Mandavit tibi ut litteras ___","mitteres","A múlt idejű főigéhez imperfectum coniunctivi társul."],["A király mondja: „Auxilium feram.” Folytasd: Rex dixit …","se auxilium laturum esse|se laturum esse auxilium|auxilium se laturum esse","A futurum infinitivus utóidejű, a participium hímnemű."]],
    "nci":[["Alakítsd NCI-vé: Dicunt legatos venisse.","Legati venisse dicuntur|Legati dicuntur venisse|Venisse dicuntur legati","Az alany nominativus, a főige többes számú passzív."]]
  };
  Object.entries(extras).forEach(([key,rows])=>GROUPS[key].lessons[GROUPS[key].lessons.length-1].forms.push(...rows));
  GRAMMAR_PAGES["aci-1"].tables[0].rows.push(["Infinitivus futuri activi","utóidejűség","dicit reginam venturam esse"]);
}
function selectOptions(element, pairs) {
  element.innerHTML="";
  pairs.forEach(function(pair) {
    const item=document.createElement("option");
    item.value=pair[0];
    item.textContent=pair[1];
    element.appendChild(item);
  });
}
function tableRows(target,headers,rows) {
  target.textContent="";
  [headers].concat(rows).forEach(function(row,i) {
    const tr=document.createElement("tr");
    row.forEach(function(value) {
      const cell=document.createElement(i ? "td" : "th");
      cell.textContent=value;
      tr.appendChild(cell);
    });
    target.appendChild(tr);
  });
}
function renderVerbTable() {
  const key=$("verbModel").value, mood=$("verbMood").value, tense=$("verbTense").value;
  const voice=$("verbVoice").value;
  const compound=compoundVerb(key,voice,tense);
  $("verbGenderLabel").hidden=!compound;
  const forms=verbForms(key,mood,tense,voice,$("verbGender").value);
  const x=irregularVerbs[key];
  const note=x?.type==="def" ? (key==="coepi"?"A coepi lezárt múlt idejű.":"A perfectum alakja jelen értelmű.") : x?.type==="dep" ? "Passzív alak, cselekvő jelentés." : x?.type==="semi" ? "Aktív jelen idejű és deponens befejezett rendszer." : "";
  $("verbEntry").textContent=dictionaryForm(key)+(note?" · "+note:"");
  tableRows($("verbParadigm"),["Személy","Alak"],personNames.map((name,i)=>[name,forms[i]]));
}
function updateTenses() {
  const key=$("verbModel").value, allowed=availableTenses(key,$("verbMood").value);
  const oldVoice=$("verbVoice").value, voices=voiceOptions(key);
  selectOptions($("verbVoice"),voices);
  $("verbVoice").value=voices.some(v=>v[0]===oldVoice)?oldVoice:voices[0][0];
  const old=$("verbTense").value;
  selectOptions($("verbTense"),allowed.map(t=>[t,tenseNames[t]]));
  $("verbTense").value=allowed.includes(old)?old:allowed[0];
  renderVerbTable();
}
function renderNounTable() {
  const w=WORD_BY_KEY.get($("nounModel").value);
  if (!w) return;
  $("nounDrillBox").hidden=true;
  tableRows($("nounParadigm"),["Eset","Egyes szám","Többes szám"],caseKeys.map((c,i)=>
    [caseLabels[i]].concat([false,true].map(n=>(nounForm(w,c,n)||"—").replace(/\|/g," / ")))));
  $("nounEntry").textContent=w.form+" · "+w.meaning;
}
function renderReading() {
  const r=FELIS_READINGS[Number($("readingPick").value)||0];
  $("readingText").textContent=r.sentences.join(" ");
  $("readingGloss").textContent=r.gloss;
  $("glossDetails").open=false;
  $("readingLabel").textContent=r.level+" · A Felis saját gyakorlószövege";
  $("readingQuestion").textContent=r.question;
  $("readingInput").value="";
  $("readingFeedback").textContent="";
  $("readingAnswer").onclick=function() {
    const v=$("readingInput").value.trim();
    if (!v) { $("readingFeedback").textContent="Írd be a rövid latin választ.";return; }
    const ok=r.answers.some(a=>latinTokens(a).join(" ")===latinTokens(v).join(" "));
    $("readingFeedback").textContent=(ok?"Helyes. ":"Mintaválasz: ")+r.answers[0]+".";
  };
}
function startReviewRound(key) {
  const focus=typeof key==="string"?key:"";
  const scope=$("reviewScope").value,level=completedDeclensionLevel();
  const pool=SENTENCE_BANK.filter(s=>focus ? s.words.includes(focus) : scope==="all" || s.level<=level);
  if (pool.length<3) return;
  const tasks=pickPracticeSentences(pool,3).map(sentence=>({type:"translation",sentence:sentence}));
  showPanel("tanulas","kviz");
  currentGroupKey=null;
  $("courseMap").hidden=true;
  $("groupPage").hidden=true;
  $("lessonPage").hidden=false;
  $("lessonIntro").hidden=true;
  $("grammarPage").hidden=true;
  $("lessonComplete").hidden=true;
  $("lessonExercise").hidden=false;
  $("exerciseTitle").textContent="Három mondat magyarra";
  lessonSession={review:true,focus:focus,tasks:tasks,at:0,firstTryCorrect:0,pick:[]};
  document.body.classList.add("exercise-mode");
  showDetailChrome(true);
  renderTask();
}
function leaveReviewRound() {
  const origin=lessonSession.focus?"szotar":"kviz";
  lessonSession=null;
  document.body.classList.remove("exercise-mode","keyboard-open");
  $("lessonPage").hidden=true;
  $("courseMap").hidden=false;
  showPanel(origin,origin==="kviz"?"kviz":"profil");
}
function finishReviewRound() {
  const score=lessonSession.firstTryCorrect;
  resetKeyboardLayout();
  $("lessonExercise").hidden=true;
  $("lessonComplete").hidden=false;
  $("completeText").textContent="Három mondat magyarra. Helyes fordítás: "+score+" / 3 ("+Math.round(score*100/3)+"%).";
  $("completeBack").textContent=lessonSession.focus?"Vissza a szótárhoz":"Vissza az ismétléshez";
}
function installPracticeViews() {
  selectOptions($("nounModel"),WORD_BANK.filter(w=>w.part==="noun").sort((a,b)=>a.form.localeCompare(b.form)).map(w=>[w.key,w.form]));
  $("nounModel").value="mare";
  $("nounModel").onchange=renderNounTable;
  $("nounDrill").onclick=pickNounDrill;
  renderNounTable();
  selectOptions($("verbModel"),Object.keys(verbModels).concat(Object.keys(irregularVerbs)).map(k=>[k,dictionaryForm(k)]));
  $("verbModel").value="scribo";
  $("verbMood").onchange=updateTenses;
  $("verbModel").onchange=updateTenses;
  ["verbTense","verbVoice","verbGender"].forEach(id=>$(id).onchange=renderVerbTable);
  updateTenses();
  selectOptions($("readingPick"),FELIS_READINGS.map((r,i)=>[String(i),r.title]));
  $("readingPick").onchange=renderReading;
  $("readingInput").onkeydown=e=>{if(e.key==="Enter")$("readingAnswer").click();};
  renderReading();
  $("reviewStart").onclick=startReviewRound;
}
function pickPracticeSentences(pool,count) {
  const history=Array.isArray(st.sentenceHistory)?st.sentenceHistory:[];
  const lastSeen=new Map(history.map((la,i)=>[la,i+1]));
  const lastFamily=new Map();
  pool.forEach(function(s) {
    if (s.family && lastSeen.has(s.latin)) lastFamily.set(s.family,Math.max(lastFamily.get(s.family)||0,lastSeen.get(s.latin)));
  });
  const ranked=shuf(pool).sort(function(a,b) {
    return (lastSeen.get(a.latin)||0)-(lastSeen.get(b.latin)||0) ||
      (lastFamily.get(a.family)||0)-(lastFamily.get(b.family)||0) || Number(!!b.exam)-Number(!!a.exam);
  });
  const picked=[], used=new Set();
  for (const s of ranked) {
    const family=s.family||s.latin;
    if (!used.has(family)) {picked.push(s);used.add(family);}
    if (picked.length===count) break;
  }
  for(const s of ranked) {
    if(picked.length>=count) break;
    if(!picked.includes(s)) picked.push(s);
  }
  const chosen=new Set(picked.map(s=>s.latin));
  st.sentenceHistory=history.filter(la=>!chosen.has(la)).concat(Array.from(chosen)).slice(-SENTENCE_BANK.length);
  save();
  return picked;
}
function addDictionaryPractice(row,word) {
  const actions=document.createElement("div");
  actions.className="pills";
  const add=function(label,fn){
    const button=document.createElement("button");
    button.type="button";button.className="pill";button.textContent=label;button.onclick=fn;actions.appendChild(button);
  };
  add("Három mondat magyarra",()=>startReviewRound(word.key));
  if (word.part==="noun" || verbModels[word.key] || irregularVerbs[word.key]) {
    add("Ragozás",function() {
      showPanel("ragozas","profil");
      const noun=word.part==="noun",select=$(noun?"nounModel":"verbModel");
      select.value=word.key;
      select.closest("details").open=true;
      if(noun)renderNounTable();else updateTenses();
      select.scrollIntoView({block:"start"});
    });
  }
  row.appendChild(actions);
}
function pickNounDrill() {
  const w=WORD_BY_KEY.get($("nounModel").value);
  if (!w) return;
  const forms=[];
  caseKeys.forEach((c,i)=>[false,true].forEach(n=>{
    const v=nounForm(w,c,n);
    if(v)forms.push([caseLabels[i]+(n?" pluralis":" singularis"),v]);
  }));
  const old=$("nounDrillPrompt").textContent;
  const item=shuf(forms).find(f=>!old.endsWith(f[0]))||forms[0];
  if(!item)return;
  $("nounDrillBox").hidden=false;
  $("nounDrillPrompt").textContent=w.form+" — "+item[0];
  const input=$("nounDrillInput");
  input.value="";input.disabled=false;$("nounDrillFeedback").textContent="";input.focus();
  $("nounDrillCheck").onclick=function(){
    if(!input.value.trim()){ $("nounDrillFeedback").textContent="Írd be a kért alakot.";return; }
    const ok=item[1].split("|").some(v=>normalizedForm(v)===normalizedForm(input.value));
    input.disabled=ok;
    $("nounDrillFeedback").textContent=(ok?"Helyes. ":"Mintamegoldás: ")+item[1].replace(/\|/g," / ")+".";
  };
  input.onkeydown=e=>{if(e.key==="Enter")$("nounDrillCheck").click();};
}
