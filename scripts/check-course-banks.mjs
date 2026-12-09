import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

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
        check(sample.words.every(k => $("taskDictionary").textContent.includes(dictionaryForm(k))), "Wrong hints in " + lesson.title);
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
    $("nounDrill").click();check(!$("nounDrillBox").hidden && $("nounDrillPrompt").textContent.includes("mare"),"Noun form drill failed");
    $("verbModel").value="audeo";$("verbModel").dispatchEvent(new Event("change"));
    $("verbTense").value="perf";$("verbTense").dispatchEvent(new Event("change"));
    check($("verbParadigm").textContent.includes("ausus est"),"Verb paradigm selector failed");
    report.dataset.bankCheck = "ok";
    report.dataset.detail = [WORD_BANK.length + " words", records.size + " examples", lessonCount + " lessons"].join(", ");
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
  const script = "<script>(" + checkPackagedCourse.toString() + ")();</script>";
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
