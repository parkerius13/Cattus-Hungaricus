import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

function checkDictionaryGenders(check) {
  const examples = {
    poeta:"poeta, poetae m.", puella:"puella, puellae f.", mare:"mare, maris n.",
    civis:"civis, civis m./f.", lupus:"lupus, lupi m. / lupa, lupae f.",
    induciae:"induciae, induciārum f. pl.",
    beatus:"beatus, beata, beatum", bonus:"bonus, bona, bonum", acer:"acer, acris, acre",
    fidelis:"fidelis, fidele", felix:"felix, gen. felicis",
    qui:"qui, quae, quod", tres:"tres, tria (gen. trium)"
  };
  for (const [key,label] of Object.entries(examples)) check(dictionaryLabel(key) === label, "Wrong gender label: " + key);
  for (const w of WORD_BANK) {
    const label = dictionaryLabel(w.key);
    check(!/hímnemű|nőnemű|semlegesnemű|mindhárom nemben/.test(label), "Spelled-out gender in displayed entry: " + w.key);
    if (w.part === "noun") {
      check(label === w.form && /\b[mfn]\./.test(label), "Incorrect noun abbreviation: " + w.key);
    } else if (w.part === "verb") {
      check(label === w.form, "Gender added to a verb: " + w.key);
    }
  }
  check(dictionaryForm("beatus") === "beatus, beata, beatum" && dictionaryLabel("ego") === dictionaryForm("ego"), "Canonical entry or personal pronoun changed");
  check(inflectionPrompt("poeta, -ae m. — nominativus pluralis") === examples.poeta + " — pluralis nominativus", "Older inflection prompt lost its gender or case");

  const sample = learningSentences.get("Poetae beati sunt.");
  launchPracticeRound([{type:"sentence", sentence:sample}], "Mondatalkotás", {});
  const hints = $("taskDictionary");
  const entries = [...hints.querySelectorAll(".dictionary-hints > span")].map(el => el.textContent.trim());
  check(!hints.hidden && !$("taskInput").value &&
    JSON.stringify(entries) === JSON.stringify([examples.poeta, examples.beatus, dictionaryForm("sum")]), "Incorrect dictionary hints before typing the poets sentence");
  $("taskInput").value = "poetae beata sunt"; $("taskActions").firstElementChild.click();
  check(!$("taskInput").disabled && $("taskFeedback").textContent.includes(sample.latin), "Adjective agreement error was accepted");
  $("taskInput").value = "poetae beati sunt"; $("taskActions").firstElementChild.click();
  check($("taskInput").disabled, "Correct adjective agreement rejected");
  $("exerciseBack").click();

  showPanel("szotar"); $("dictLevel").value = ""; $("dictSearch").value = "poeta, poetae m. (hímnemű)";
  $("dictSearch").dispatchEvent(new Event("input"));
  const poet = [...$("dictList").querySelectorAll(".dictionary-lemma")].find(b => b.textContent === examples.poeta);
  check(poet, "Dictionary entry did not identify poeta as masculine");
  poet.click();
  check(!$("mondatok").hidden && activeSentence.words.includes("poeta") && $("sentenceDictionary").textContent.includes(examples.poeta), "Builder omitted the noun's gender");
  showPanel("kviz"); $("d2").click();
  const options = [...$("qopts").children];
  check(options.every(b => b.textContent === dictionaryLabel(b.dataset.word)), "Reverse quiz options lost the dictionary labels");
  options[0].click();
  const correct = $("qopts").querySelectorAll(".ok");
  check(correct.length === 1 && WORD_BY_KEY.get(correct[0].dataset.word).meaning === $("qword").textContent, "Reverse quiz highlighted the wrong answer");
}

function checkDidactics(check) {
  function next() { $("taskActions").firstElementChild.click(); }
  function answerTask(t) {
    if (t.type==="word" || t.type==="grammar") {
      const expected=t.type==="word" ? WORD_BY_KEY.get(t.word).meaning : t.check[t.check[5]+1];
      [...$("taskOptions").children].find(b=>b.textContent===expected).click();
    } else {
      $("taskInput").value=t.type==="sentence" ? t.sentence.latin : t.type==="translation" ? t.sentence.translation : t.data[1].split("|")[0];
      next();
    }
    next();
  }
  for (const [id,lesson] of lessonById) {
    const guide=guideByLesson.get(id);
    check(guide && guide.pair.every(la=>learningSentences.has(la)), "Missing observation in "+id);
    check(lesson.sentences.filter(s=>!guide.pair.includes(s.latin)).length>=6, "Observation reused for independent writing in "+id);
  }
  for (const sample of SENTENCE_BANK) {
    const points=translationChecks(sample);
    check(points.length>=2 && points.every(([q,a])=>q.trim() && a.trim()), "Missing translation checkpoints: "+sample.latin);
  }
  for (const group of PHRASE_GROUPS) for (const entry of group.entries) for (const [ref,gap] of entry.uses)
    check(learningSentences.get(ref)?.latin.includes(gap),"Missing collocation "+ref);
  for (const p of reviewPatterns) for (const [ref,cue] of p.items)
    check(learningSentences.has(ref) && latinTokens(cue).every(w=>latinTokens(ref).includes(w)), "Missing review cue "+ref);

  const old=st;
  st={...old,groupScores:{},groupDone:{},lessonsDone:{},sentenceHistory:[]};
  delete st.learning;
  showPanel("tanulas");
  openGroup("plural");
  $("groupLessons").querySelector("button").click();
  check(lessonSession.guided && !$("scenePanel").hidden && $("scenePair").children.length===2, "New learner missed the observation");
  $("grammarOpen").click();
  const previews=[...$("grammarContent").querySelectorAll(".grammar-example")];
  const intro=guideByLesson.get("plural-0");
  check(previews.length===2 && previews.every(el=>intro.pair.some(ref=>el.textContent.startsWith(ref))),"First grammar preview disclosed independent tasks");
  $("grammarBack").click();$("lessonStart").click();
  const firstTasks=lessonSession.tasks;
  check(firstTasks[0].observation && firstTasks.slice(6,12).every(t=>t.type==="inflection") &&
    firstTasks.slice(-6,-3).every(t=>t.type==="translation") && firstTasks.slice(-3).every(t=>t.type==="sentence"), "First lesson order");
  check(firstTasks.every(t=>!t.sentence || !intro.pair.includes(t.sentence.latin)), "First course gave away its final questions");
  const rule=firstTasks[0].check;
  [...$("taskOptions").children].find(b=>b.textContent!==rule[rule[5]+1]).click();
  for (const task of firstTasks) answerTask(task);
  check(st.groupScores["plural-0"]===94 && !isGroupLessonUnlocked("plural",1), "First error did not preserve the 100 percent gate");
  st=JSON.parse(localStorage.getItem("felis"));
  $("completeBack").click();$("groupLessons").querySelector("button").click();
  check(!lessonSession.guided && $("scenePanel").hidden,"Completed first encounter did not persist");
  $("lessonStart").click();
  check(lessonSession.tasks.length===18 && lessonSession.tasks.every(t=>!t.observation),"Returning lesson was not mixed");
  $("exerciseBack").click();$("courseBack").click();
  st.learning.review={};

  const source=learningSentences.get("Litteris lectis, rex legato respondet.");
  launchPracticeRound([{type:"sentence",sentence:source}],"Mondatalkotás",{});
  $("taskInput").value="Litteris lectis, rex legatum respondet.";next();
  const id="pattern:respond";
  check($("taskFeedback").textContent.includes("dativusban") && st.learning.review[id].due===dayNumber()+2, "Wrong case was not diagnosed and scheduled");
  $("taskInput").value=source.latin;next();next();$("completeBack").click();
  check($("dueStart").disabled && !$("dueSummary").textContent.includes("Ma esedékes"), "Immediate correction counted as a delayed recall");
  st=JSON.parse(localStorage.getItem("felis"));
  st.learning.review[id].due=dayNumber();
  st.groupScores["exam-0"]=100;
  showPanel("tanulas");openGroup("exam");$("groupLessons").querySelectorAll("button")[1].click();$("lessonStart").click();
  const reserved=lessonSession.tasks.find(t=>t.reviewId===id);
  check(reserved && reserved.sentence!==source && lessonSession.tasks.filter(t=>t.type==="sentence").length===3 &&
    new Set(lessonSession.tasks.filter(t=>t.sentence).map(t=>t.sentence)).size===6,"Due problem did not enter a normal lesson in a new sentence");
  $("exerciseBack").click();$("courseBack").click();showPanel("kviz");$("dueStart").click();
  let active=lessonSession.tasks[0];
  check(active.reviewId===id && active.sentence!==source && !$("lessonExercise").hidden,"Due review did not use a related new example");
  $("taskInput").value="aliud";next();
  check(st.learning.review[id].due===dayNumber()+2 && !st.learning.review[id].stage,"Failed recall was not postponed");
  $("taskInput").value=active.sentence.latin;next();next();$("completeBack").click();
  st.learning.review[id].due=dayNumber();showPanel("kviz");$("dueStart").click();
  active=lessonSession.tasks[0];answerTask(active);$("completeBack").click();
  check(st.learning.review[id].stage===1 && st.learning.review[id].due===dayNumber()+7,"Weekly consolidation was not scheduled");
  st.learning.review[id].due=dayNumber();showPanel("kviz");$("dueStart").click();
  answerTask(lessonSession.tasks[0]);$("completeBack").click();
  check(!st.learning.review[id] && $("dueStart").disabled, "Mastered review was not retired");
  const nounTask={type:"inflection",data:["mare, maris n. — genitivus pluralis","marium",""]};
  rememberMistake(nounTask,null);
  const formId="form:3:gen:1", formTask=reviewTask(formId,st.learning.review[formId],new Set());
  check(formTask?.type==="inflection" && !formTask.data[0].startsWith("mare,") && formTask.data[0].endsWith(" — pluralis genitivus"),"A case error did not transfer to a different noun");
  const savedForm = st.learning.review[formId], due = savedForm.due, stage = savedForm.stage;
  savedForm.label = "3. declinatio · genitivus pluralis";
  refreshReviewList();
  check($("dueList").textContent.includes("3. declinatio · pluralis genitivus") && savedForm.due===due && savedForm.stage===stage,
    "An old scheduled form lost its Latin label or review timing");

  const aci=learningSentences.get("Rex dixit legatos venturos esse.");
  const variants=TRANSLATION_NOTES[aci.latin].variants;
  launchPracticeRound([{type:"translation",sentence:aci},{type:"translation",sentence:aci}],"Fordítás",{});
  next();check($("taskRubric").hidden && !$("taskInput").disabled,"Checkpoints disclosed an empty answer");
  $("taskInput").value=variants[1];next();
  check(lessonSession.tasks[0].graded && $("taskRubric").textContent.includes("A közlés után.") && !$("taskRubric").hidden,"Correct future paraphrase or time checkpoint lost");
  next();$("taskInput").value="A király azt mondta, hogy a követek már megérkeztek.";next();
  check(!lessonSession.tasks[1].graded && $("taskRubric").textContent.includes("Kik jönnek?"),"Wrong relative tense was accepted automatically");
  $("taskActions").children[1].click();next();$("completeBack").click();

  for(const g of PHRASE_GROUPS) {
    $("phrasePick").value=g.id;$("phraseStart").click();
    check(lessonSession.tasks.length===3 && lessonSession.tasks.every(t=>t.type==="phrase" && !t.recall),"Collocation recognition did not start");
    for(const t of lessonSession.tasks) {
      check($("taskDetail").textContent.includes("________") && learningSentences.get(t.sentence.latin)===t.sentence,"Unbound phrase prompt");
      [...$("taskOptions").children].find(b=>b.textContent===t.entry.phrase).click();next();
    }
    $("completeBack").click();$("phraseStart").click();
    check(lessonSession.tasks.every(t=>t.recall),"Recognition did not lead to productive recall");
    for(const t of lessonSession.tasks) {$("taskInput").value=t.gap;next();next();}
    check($("completeText").textContent.includes("3 / 3"),"Phrase recall was not graded");$("completeBack").click();
  }
  showPanel("olvasas");
  $("readingPick").value=String(FELIS_READINGS.findIndex(r=>r.title===CASTLE_INFERENCE.title));
  $("readingPick").dispatchEvent(new Event("change"));
  $("inferenceChoice").value=CASTLE_INFERENCE.choices[0];
  $("inferenceCheck").click();check(!$("inferenceFeedback").textContent.includes(CASTLE_INFERENCE.evidence),"Inference revealed empty evidence");
  $("inferenceEvidence").value="in arce manebimus";$("inferenceCheck").click();
  check(!$("inferenceFeedback").textContent.startsWith("Helyes."),"Main clause accepted as a condition");
  $("inferenceEvidence").value=CASTLE_INFERENCE.evidence.toUpperCase();$("inferenceCheck").click();
  check($("inferenceFeedback").textContent.startsWith("Helyes."),"Valid evidence rejected");
  for (const guide of ABSTRACT_GUIDES) {
    const r=FELIS_READINGS.find(r=>r.title===guide.title);
    $("abstractPick").value=guide.id;$("abstractPick").dispatchEvent(new Event("change"));
    check(r.sentences.every(ref=>learningSentences.has(ref) && $("abstractText").textContent.includes(ref)),"Regesta bypassed the existing reading");
    $("abstractCompare").click();check($("abstractResult").hidden && !$("abstractModel").textContent && !$("abstractText").querySelector("mark"),"Regesta disclosed evidence too soon");
    $("abstractInput").value="Az olvasmány saját összefoglalása.";$("abstractCompare").click();
    check(!$("abstractResult").hidden && $("abstractModel").textContent===guide.model &&
      [...$("abstractText").querySelectorAll("mark")].map(el=>el.textContent).join("|")===guide.evidence.map(e=>e[1]).join("|"),"Regesta evidence or model missing");
    $("abstractCriteria").querySelector("input").click();$("abstractGrade").click();
    check(st.learning.abstracts[guide.id].best===1,"Regesta self-assessment missing");
    $("abstractEdit").click();check(!$("abstractInput").disabled && $("abstractResult").hidden && $("abstractInput").value.length>0,"Regesta revision lost its draft");
    $("abstractCompare").click();$("abstractNext").click();
    check($("abstractPick").value!==guide.id && !$("abstractInput").value,"Next regesta reused its predecessor");
  }
  st=old;
}

// Exercise the HTML extracted from the signed APK in an isolated browser profile.
function checkLatinTargets(check) {
  const names = ["nominativus", "genitivus", "dativus", "accusativus", "ablativus", "vocativus"];
  const poet = WORD_BY_KEY.get("poeta");
  for (const [i,c] of caseKeys.entries()) for (const plural of [false,true]) {
    const number = plural ? "pluralis" : "singularis";
    const label = number + " " + names[i];
    const legacy = ["poeta, -ae m. — " + names[i] + " " + number, "", ""];
    const actual = bankInflectionData(legacy, [poet], new Set());
    check(nounTarget(c,plural) === label && actual[0] === poet.form + " — " + label && actual[1] === nounForm(poet,c,plural),
      "The written noun exercise requested the wrong form: " + label);
  }
  check(inflectionPrompt("poeta, -ae m. — alanyeset, egyes szám") === poet.form + " — singularis nominativus",
    "Hungarian noun targets were not upgraded");
  for (const [key,expected] of [["os (ossis)","ossa"],["os","ora"]]) {
    const word = WORD_BY_KEY.get(key);
    const data = bankInflectionData([word.form + " — pluralis nominativus","",""], [word], new Set());
    check(inflectionPrompt(data[0]) === word.form + " — pluralis nominativus" && normalizedForm(data[1]) === expected &&
      caseDescriptor({type:"inflection",data}).last === key, "The displayed noun or review mixed up two dictionary entries: " + key);
  }
  const forms = [...lessonById.values()].flatMap(lesson => lesson.forms);
  for (const [prompt] of forms) {
    if (!prompt.includes(" — ")) continue;
    const target = prompt.split(" — ").pop();
    check(!/egyes szám|többes szám|személy|alanyeset|tárgyeset|birtokos eset|részes eset|megszólítás|hímnem|nőnem|semlegesnem|(?:nominativus|genitivus|dativus|accusativus|ablativus|vocativus) (?:singularis|pluralis)/i.test(target),
      "Legacy instructions in a lesson: " + prompt);
  }
  check(forms.some(([p,a]) => p.endsWith(" — pluralis nominativus · femininum") && a === "bonae"), "Incomplete adjective target");
  const tags = ["praesens","imperfectum","futurum I","perfectum","plusquamperfectum","futurum II"];
  const persons = ["prima","secunda","tertia"];
  for (const [prompt,answers] of generatedVerbTasks()) {
    const [citation,target] = prompt.split(" — ");
    const [number,person,mood,tense,voice,gender] = target.split(" · ");
    const p = persons.indexOf(person.replace("persona ",""));
    const key = Object.keys(verbModels).find(k => dictionaryForm(k) === citation);
    check(["singularis","pluralis"].includes(number) && p >= 0 && ["indicativus","coniunctivus"].includes(mood) &&
      tags.includes(tense) && ["activum","passivum"].includes(voice), "Incomplete conjugation target: " + target);
    const compound = voice === "passivum" && tags.indexOf(tense) >= 3;
    check(compound ? ["masculinum","femininum","neutrum"].includes(gender) : !gender, "Incorrect agreement target: " + target);
    const result = verbForms(key,mood==="indicativus"?"ind":"sub",indTenses[tags.indexOf(tense)],
      voice==="activum"?"act":"pass",gender==="femininum"?"f":gender==="neutrum"?"n":"m")[p+(number==="pluralis"?3:0)];
    check(answers.split("|").includes(result), "Conjugation target and accepted answer disagree: " + prompt);
  }
  for (const t of Object.values(T)) {
    const rows = t.r || t.v;
    check(rows.every((r,i) => r[0] === (t.r ? names[i] : personLabel(i))), "A reference table uses different morphology labels");
  }
}

function checkPackagedCourse() {
  const report = document.createElement("output");
  document.body.appendChild(report);
  function check(value, message) {
    if (!value) throw new Error(message);
  }
  try {
    const records = new Set(SENTENCE_BANK);
    check(WORD_BY_KEY.size === WORD_BANK.length, "Duplicate word key");
    document.querySelector('[data-open="szotar"]').click();
    check(!$("szotar").hidden && dictionaryMatches.length === WORD_BANK.length, "Shared dictionary failed to open");
    $("dictSearch").value = "corporis";
    $("dictSearch").dispatchEvent(new Event("input"));
    check($("dictList").textContent.includes("test"), "Dictionary genitive lookup failed");
    $("dictLevel").value = "E";
    $("dictSearch").value = "occido";
    $("dictLevel").dispatchEvent(new Event("change"));
    check(dictionaryMatches.length === 2, "Advanced homonyms were merged");
    $("dictSearch").value = "szövetség";
    $("dictSearch").dispatchEvent(new Event("input"));
    check($("dictList").textContent.includes("foedus"), "Hungarian lookup failed");
    showPanel("tanulas");
    check(new Set(SENTENCE_BANK.map(s => normalizedSentence(s.latin))).size === records.size, "Duplicate sentence");
    SENTENCE_BANK.forEach(s => check(s.words.every(key => WORD_BY_KEY.has(key)), "Unknown word in " + s.latin));
    const covered = new Set(SENTENCE_BANK.flatMap(s => s.words));
    check(WORD_BANK.every(w => covered.has(w.key)), "A dictionary entry has no sentence");
    check(nounForm(WORD_BY_KEY.get("induciae"), "gen", false) === "", "Induciae must be plural");
    check(normalizedForm(nounForm(WORD_BY_KEY.get("littera"), "dat", true)) === "litteris", "Plural dative of littera");
    const counts = new Map(WORD_BANK.map(w => [w.key, 0]));
    for (const sample of records) {
      for (const key of new Set(sample.words)) counts.set(key, counts.get(key)+1);
      check(latinAnswerMatches(sample.latin, sample), "Canonical answer rejected: "+sample.latin);
    }
    for (const [key,count] of counts) check(count>=3, "Too few different examples for "+key);
    check(TOPICS.every(t=>t.group || typeof t.lesson==="number" || t.route==="review"), "Course map has an inactive topic");
    check(!isGroupUnlocked("adj1") && !isGroupUnlocked("sequence"), "Missing prerequisite in a new profile");
    check(GROUPS.secondDeclension.lessons.length === 4 && GROUPS.thirdDeclension.lessons.length === 5 && GROUPS.fourthDeclension.lessons.length === 2, "Old lesson identifiers shifted");
    for (const [k,c,p,answer] of [["mare","abl",false,"mari"],["mare","nom",true,"maria"],["mare","gen",true,"marium"],["animal","acc",true,"animalia"],["rex","gen",true,"regum"],["caro","gen",true,"carnium"],["vas","dat",true,"vasis"],["moenia","dat",true,"moenibus"],["cornu","dat",false,"cornu"],["castra","acc",true,"castra"],["maiores","dat",true,"maioribus"],["res publica","gen",true,"rerum publicarum"],["vis","acc",false,"vim"]]) {
      check(nounForm(WORD_BY_KEY.get(k),c,p).split("|").map(normalizedForm).includes(answer), "Incorrect noun form: "+k+" "+c);
    }
    check(!nounForm(WORD_BY_KEY.get("moenia"),"acc",false) && !nounForm(WORD_BY_KEY.get("iussus"),"gen",true), "Defective noun admitted a spurious form");
    check(!WORD_BANK.some(w=>w.part==="noun" && w.vocabularyOnly), "Noun excluded from practice");
    const causation={latin:"Sic respondeo, quia ita sentio."};
    check(latinAnswerMatches("quia ita sentio respondeo sic",causation) && !latinAnswerMatches("sic sentio quia ita respondeo",causation), "Clause boundary lost");
    check(latinAnswerMatches("Rosam puella non amat",{latin:"Puella rosam non amat"}) && !latinAnswerMatches("Non puella rosam amat",{latin:"Puella rosam non amat"}), "Negation scope lost");
    check(latinAnswerMatches("In magno horto pater laborat",{latin:"Pater in horto magno laborat."}),"Valid adjective placement rejected");
    check(!latinAnswerMatches("Rex legit et puer venit",{latin:"Rex venit et puer legit."}),"Coordinated predicates exchanged");
    check(verbForms("nolo","ind","pres","act")[1]==="non vis" && verbForms("loquor","sub","perf","dep","f")[5]==="locutae sint" && verbForms("audeo","ind","perf","semi","m")[2]==="ausus est" && verbForms("memini","ind","pres","act").length===0,"Irregular or defective verb forms");
    check(!latinAnswerMatches("Rex legatum consulit",{latin:"Rex legato consulit"}), "Wrong case accepted");
    check(verbForms("scribo","ind","plup","act")[2]==="scripserat" && verbForms("capio","sub","impf","act")[0]==="caperem" && verbForms("audio","sub","perf","pass","f")[5]==="auditae sint","Wrong verb form");
    for (const k of Object.keys(verbModels)) for (const m of ["ind","sub"]) for(const t of m==="ind"?indTenses:subTenses) for(const v of ["act","pass"]) check(verbForms(k,m,t,v,"f").length===6,"Incomplete paradigm "+k);
    document.querySelector('[data-open="olvasas"]').click();
    check(!$("olvasas").hidden, "Readings inaccessible");
    for(const [i,r] of FELIS_READINGS.entries()) {
      $("readingPick").value=String(i);
      $("readingPick").dispatchEvent(new Event("change"));
      check(r.sentences.length>=3 && r.sentences.length<=5 && r.sentences.every(la=>SENTENCE_BANK.some(s=>s.latin===la)),"Reading bypassed bank");
      $("readingInput").value=r.answers[0]; $("readingAnswer").click();
      check($("readingFeedback").textContent.startsWith("Helyes"),"Reading answer rejected");
    }
    showPanel("kviz"); $("reviewStart").click();
    check(lessonSession.review && new Set(lessonSession.tasks.map(t=>t.sentence)).size===3, "Review round not launched");
    for(let i=0;i<3;i++){const t=lessonSession.tasks[i];$("taskInput").value=t.sentence.translation;$("taskActions").firstElementChild.click();$("taskActions").firstElementChild.click();}
    check(!$("lessonComplete").hidden && $("completeText").textContent.includes("3 / 3") && !Object.keys(st.groupScores).length,"Review score or course progress corrupted");
    $("completeBack").click();check(!$("kviz").hidden,"Review did not return to its tab");
    showPanel("tanulas");
    const used = new Set();
    Object.values(GROUPS).forEach(group => group.lessons.forEach(lesson => lesson.sentences.forEach(s => used.add(s))));
    C.lessons.forEach(lesson => lesson.sentences.forEach(s => used.add(s)));
    check(SENTENCE_BANK.every(s => used.has(s)), "A builder entry is missing from the lessons");

    const introductoryExamples = GROUPS.plural.lessons[0].sentences;
    const firstSession = pickPracticeSentences(introductoryExamples, 3);
    const savedHistory = JSON.parse(localStorage.getItem("felis")).sentenceHistory;
    check(firstSession.every(s => savedHistory.includes(s.latin)), "Lesson history was not saved");
    st.sentenceHistory = savedHistory;
    const nextSession = pickPracticeSentences(introductoryExamples, 3);
    check(nextSession.every(s => !firstSession.includes(s)), "Restarted lesson reused a recent prompt");

    const topics = TOPICS.filter(t => t.group || (typeof t.lesson === "number" && t.route !== "review"));
    // Unlock the existing sequence in this temporary profile, then navigate using the normal controls.
    Object.entries(GROUPS).forEach(([key, group]) =>
      group.lessons.forEach((_, i) => { st.groupScores[key + "-" + i] = 100; }));
    C.lessons.forEach((_, i) => { st.lessonsDone[i] = true; });
    let lessonCount = 0;
    for (const topic of topics) {
      renderCourse();
      const card = Array.from(document.querySelectorAll("#topicGrid button")).find(b => b.querySelector(".topic-name").textContent === topic.name);
      check(card && !card.disabled, "Cannot open " + topic.name);
      card.click();
      const lessons = topic.group ? GROUPS[topic.group].lessons : [C.lessons[topic.lesson]];
      for (const [i, lesson] of lessons.entries()) {
        if (topic.group) document.querySelectorAll("#groupLessons button")[i].click();
        check(lesson.words.every(k => $("lessonWords").textContent.includes(dictionaryLabel(k))), "Missing lesson vocabulary labels in " + lesson.title);
        $("grammarOpen").click();
        check(lesson.sentences.length >= 6 && lesson.sentences.every(s => records.has(s)), "Incomplete bank for " + lesson.title);
        check(lesson.sentences.some(s => $("grammarContent").textContent.includes(s.latin)), "Missing preview in " + lesson.title);
        $("grammarBack").click();
        $("lessonStart").click();
        const tasks = lessonSession.tasks;
        const sentences = tasks.filter(t => t.type === "sentence");
        const translations = tasks.filter(t => t.type === "translation");
        const written = sentences.concat(translations);
        const expected = {word:3, grammar:3, inflection:6, sentence:3, translation:3};
        check(tasks.length === 18 && Object.entries(expected).every(([type, count]) =>
          tasks.filter(t => t.type === type).length === count), "Wrong exercise mix in " + lesson.title);
        check(new Set(written.map(t => t.sentence)).size === 6, "Repeated prompt in " + lesson.title);
        check(written.every(t => lesson.sentences.includes(t.sentence)), "Lesson bypassed the bank in " + lesson.title);
        lessonSession.at = tasks.indexOf(sentences[0]);
        renderTask();
        const sample = sentences[0].sentence;
        check(sample.words.every(k => $("taskDictionary").textContent.includes(dictionaryLabel(k))), "Wrong hints in " + lesson.title);
        $("taskInput").value = sample.latin;
        checkSentence();
        check($("taskInput").disabled, "Correct answer rejected in " + lesson.title);
        for (const [j, task] of translations.entries()) {
          lessonSession.at = tasks.indexOf(task);
          renderTask();
          check($("taskDetail").textContent === task.sentence.latin && $("taskDictionary").hidden, "Wrong translation prompt");
          const before = lessonSession.firstTryCorrect;
          $("taskActions").firstElementChild.click();
          check(!$("taskInput").disabled && !$("taskFeedback").textContent.includes(task.sentence.translation), "Blank translation revealed answer");
          $("taskInput").value = j === 0 ? task.sentence.translation.toUpperCase() + "  !" : "Saját megfogalmazás";
          $("taskActions").firstElementChild.click();
          if (j) {
            check($("taskFeedback").textContent.includes(task.sentence.translation) && $("taskInput").value === "Saját megfogalmazás", "Missing comparison");
            $("taskActions").children[j - 1].click();
          }
          check(task.graded && lessonSession.firstTryCorrect === before + (j < 2 ? 1 : 0), "Translation score incorrect");
          gradeTranslation(task, true);
          check(lessonSession.firstTryCorrect === before + (j < 2 ? 1 : 0), "Translation counted twice");
        }
        backToCourse();
        lessonCount++;
      }
    }
    sent();
    const previous = activeSentence;
    $("sinput").value = previous.latin;
    $("scheck").click();
    check(solved, "Builder rejected a shared example");
    $("snext").click();
    check(activeSentence !== previous && records.has(activeSentence), "Builder did not advance");
    showPanel("szotar");
    $("dictLevel").value = "";
    $("dictSearch").value = "corporis";
    $("dictSearch").dispatchEvent(new Event("input"));
    $("dictList").querySelector("button").click();
    check(!$("mondatok").hidden && activeSentence.words.includes("corpus"), "Dictionary did not open a matching exercise");
    $("sentenceFocus").value = "lyra";
    $("sentenceSearch").requestSubmit();
    check(activeSentence.words.includes("lyra"), "Exam word missing in builder search");
    $("sentenceFocus").value = "zzzzzz";
    $("sentenceSearch").requestSubmit();
    check(!activeSentence && $("scheck").disabled, "Missing empty search state");
    $("sentenceFocus").value = "";
    $("sentenceSearch").requestSubmit();
    check(!!activeSentence && !$("scheck").disabled, "Builder did not recover from empty search");
    showPanel("szotar");
    $("dictSearch").value="mare";$("dictSearch").dispatchEvent(new Event("input"));
    const sea=[...$("dictList").querySelectorAll(".vocab-row")].find(row=>row.querySelector("button").textContent.startsWith("mare,"));
    const buttons=sea.querySelectorAll("button");buttons[1].click();
    check(lessonSession.focus==="mare" && lessonSession.tasks.length===3 && lessonSession.tasks.every(t=>t.sentence.words.includes("mare")), "Dictionary translation round lost its word");
    $("exerciseBack").click();check(!$("szotar").hidden, "Dictionary review exit failed");
    const seaRow=[...$("dictList").querySelectorAll(".vocab-row")].find(row=>row.querySelector("button").textContent.startsWith("mare,"));
    seaRow.querySelectorAll("button")[2].click();check(!$("ragozas").hidden && $("nounParadigm").textContent.includes("maria"),"Dictionary paradigm failed");
    $("nounDrill").click();
    const requested = nounPromptTarget($("nounDrillPrompt").textContent);
    check(requested && !$("nounDrillBox").hidden && $("nounDrillPrompt").textContent === "mare, maris n. — " + nounTarget(requested.caseKey,requested.plural),"Wrong noun target or gender in independent practice");
    $("nounDrillInput").value = nounForm(WORD_BY_KEY.get("mare"),requested.caseKey,requested.plural).split("|")[0];
    $("nounDrillCheck").click();
    check($("nounDrillFeedback").textContent.startsWith("Helyes."),"The independent drill rejected the requested Latin form");
    $("verbModel").value="audeo";$("verbModel").dispatchEvent(new Event("change"));
    $("verbTense").value="perf";$("verbTense").dispatchEvent(new Event("change"));
    check($("verbParadigm").textContent.includes("ausus est"),"Verb paradigm selector failed");
    checkDidactics(check);
    checkDictionaryGenders(check);
    checkLatinTargets(check);
    report.dataset.bankCheck = "ok";
    report.dataset.detail = [WORD_BANK.length + " words", records.size + " examples", lessonCount + " lessons", "Latin inflection targets, gender labels, agreement, guided and mixed practice, delayed feedback, collocations and regesta passed"].join(", ");
  } catch (error) {
    report.dataset.bankCheck = "error";
    report.dataset.detail = error.message;
  }
}

const directory = mkdtempSync(join(tmpdir(), "felis-course-"));
try {
  const html = readFileSync(process.argv[2], "utf8");
  cpSync(dirname(process.argv[2]), directory, { recursive: true });
  const page = join(directory, "index.html");
  const script = "<script>" + checkDictionaryGenders.toString() + "\n" + checkDidactics.toString() + "\n" +
    checkLatinTargets.toString() + "\n(" + checkPackagedCourse.toString() + ")();</script>";
  writeFileSync(page, html.replace("</body>", () => script + "</body>"));
  const dom = execFileSync(process.env.CHROME_BIN || "google-chrome", [
    "--headless", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-background-networking",
    "--no-first-run", "--user-data-dir=" + join(directory, "profile"), "--dump-dom", pathToFileURL(page).href
  ], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024, timeout: 150000 });
  const result = dom.match(/<output data-bank-check="(ok|error)" data-detail="([^"]*)"/);
  if (!result || result[1] !== "ok") throw new Error(result?.[2] || "The app did not finish its bank check");
  console.log(result[2]);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
