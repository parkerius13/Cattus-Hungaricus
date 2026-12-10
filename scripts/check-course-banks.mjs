import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

function checkDictionaryGenders(check) {
  const examples = {
    poeta:"poeta, poetae m. (hímnemű)", puella:"puella, puellae f. (nőnemű)",
    mare:"mare, maris n. (semlegesnemű)", civis:"civis, civis m./f. (hímnemű vagy nőnemű)",
    lupus:"lupus, lupi m. (hímnemű) / lupa, lupae f. (nőnemű)",
    beatus:"beatus (hímnemű), beata (nőnemű), beatum (semlegesnemű)",
    bonus:"bonus (hímnemű), bona (nőnemű), bonum (semlegesnemű)",
    acer:"acer (hímnemű), acris (nőnemű), acre (semlegesnemű)",
    fidelis:"fidelis (hím- és nőnemű), fidele (semlegesnemű)",
    felix:"felix (mindhárom nemben), gen. felicis",
    qui:"qui (hímnemű), quae (nőnemű), quod (semlegesnemű)",
    tres:"tres (hím- és nőnemű), tria (semlegesnemű) (gen. trium)"
  };
  for (const [key,label] of Object.entries(examples)) check(dictionaryLabel(key) === label, "Wrong gender label: " + key);
  for (const w of WORD_BANK) {
    const label = dictionaryLabel(w.key);
    if (w.part === "noun") {
      for (const [mark, name] of [["m.", "hímnemű"], ["f.", "nőnemű"], ["n.", "semlegesnemű"]]) {
        if (w.form.includes(mark)) check(label.includes(name), "Noun missing gender: " + w.key);
      }
    } else if (w.part === "adjective") {
      check(/nemű|nemben/.test(label), "Adjective missing gender: " + w.key);
    } else if (w.part === "verb") {
      check(label === w.form, "Gender added to a verb: " + w.key);
    }
  }
  check(dictionaryForm("beatus") === "beatus, beata, beatum" && dictionaryLabel("ego") === dictionaryForm("ego"), "Canonical entry or personal pronoun changed");
  check(inflectionPrompt("poeta, -ae m. — nominativus pluralis").startsWith(examples.poeta), "Older inflection prompt lost its gender");

  const sample = learningSentences.get("Poetae beati sunt.");
  launchPracticeRound([{type:"sentence", sentence:sample}], "Mondatalkotás", {});
  const hints = $("taskDictionary");
  check(!hints.hidden && !$("taskInput").value && hints.textContent.includes(examples.poeta) &&
    hints.textContent.includes(examples.beatus) && hints.textContent.includes(dictionaryForm("sum")), "Missing gender before typing the poets sentence");
  $("taskInput").value = "poetae beata sunt"; $("taskActions").firstElementChild.click();
  check(!$("taskInput").disabled && $("taskFeedback").textContent.includes(sample.latin), "Adjective agreement error was accepted");
  $("taskInput").value = "poetae beati sunt"; $("taskActions").firstElementChild.click();
  check($("taskInput").disabled, "Correct adjective agreement rejected");
  $("exerciseBack").click();

  showPanel("szotar"); $("dictLevel").value = ""; $("dictSearch").value = "poeta";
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
  check(formTask?.type==="inflection" && !formTask.data[0].startsWith("mare,") && formTask.data[0].endsWith("genitivus pluralis"),"A case error did not transfer to a different noun");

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
    $("nounDrill").click();check(!$("nounDrillBox").hidden && $("nounDrillPrompt").textContent.includes("semlegesnemű"),"Noun form drill lost the gender of mare");
    $("verbModel").value="audeo";$("verbModel").dispatchEvent(new Event("change"));
    $("verbTense").value="perf";$("verbTense").dispatchEvent(new Event("change"));
    check($("verbParadigm").textContent.includes("ausus est"),"Verb paradigm selector failed");
    checkDidactics(check);
    checkDictionaryGenders(check);
    report.dataset.bankCheck = "ok";
    report.dataset.detail = [WORD_BANK.length + " words", records.size + " examples", lessonCount + " lessons", "gender labels, agreement, guided and mixed practice, delayed feedback, collocations and regesta passed"].join(", ");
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
  const script = "<script>" + checkDictionaryGenders.toString() + "\n" + checkDidactics.toString() + "\n(" + checkPackagedCourse.toString() + ")();</script>";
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
