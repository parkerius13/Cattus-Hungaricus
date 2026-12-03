import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
  const page = join(directory, "index.html");
  const script = "<script>(" + checkPackagedCourse.toString() + ")();</script>";
  writeFileSync(page, html.replace("</body>", () => script + "</body>"));
  const dom = execFileSync(process.env.CHROME_BIN || "google-chrome", [
    "--headless", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--disable-background-networking",
    "--no-first-run", "--user-data-dir=" + join(directory, "profile"), "--dump-dom", pathToFileURL(page).href
  ], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024, timeout: 60000 });
  const result = dom.match(/<output data-bank-check="(ok|error)" data-detail="([^"]*)"/);
  if (!result || result[1] !== "ok") throw new Error(result?.[2] || "The app did not finish its bank check");
  console.log(result[2]);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
