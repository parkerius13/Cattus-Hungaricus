import { once, on } from "node:events";

// Run in the installed app's WebView, after the Android test has opened its dictionary.
function checkPoetExercise() {
  const search = document.getElementById("dictSearch");
  if (!search?.getClientRects().length) throw new Error("The dictionary is not visible");
  search.value = "poeta";
  search.dispatchEvent(new Event("input", { bubbles: true }));

  const label = "poeta, poetae m.";
  const findEntry = () => [...document.querySelectorAll("#dictList .dictionary-lemma")].find(b => b.textContent === label);
  const entry = findEntry();
  if (!entry?.getClientRects().length) throw new Error("The dictionary did not show the gender of poeta");
  const drill = [...entry.closest(".vocab-row").querySelectorAll("button")].find(b => b.textContent === "Ragozás");
  drill.click();
  document.getElementById("nounDrill").click();
  const prompt = document.getElementById("nounDrillPrompt");
  if (!prompt.getClientRects().length ||
      !/^poeta, poetae m\. — (singularis|pluralis) (nominativus|genitivus|dativus|accusativus|ablativus|vocativus)$/.test(prompt.textContent)) {
    throw new Error("The Android form request did not give the number before the Latin case: " + prompt.textContent);
  }
  const requested = prompt.textContent;
  document.querySelector('nav [data-t="profil"]').click();
  document.querySelector('[data-open="szotar"]').click();
  findEntry().click();
  const hints = document.getElementById("sentenceDictionary");
  const entries = [...hints.querySelectorAll(".dictionary-hints > span")].map(span => span.textContent.trim());
  if (!hints.getClientRects().length || !entries.includes(label) || /nemű|mindhárom nemben/.test(hints.innerText) ||
      document.getElementById("sinput").value) {
    throw new Error("Incorrect compact noun gender before entering the Latin answer");
  }
  return requested + " | " + hints.innerText;
}

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Expected the emulator's forwarded port");
const host = "127.0.0.1:" + port;
const signal = AbortSignal.timeout(15000);
const response = await fetch("http://" + host + "/json/list", { signal });
if (!response.ok) throw new Error("WebView returned HTTP " + response.status);
const pages = await response.json();
const page = pages.find(p => p.type === "page" && p.url.endsWith("/www/index.html"));
if (!page) throw new Error("The installed Felis page is not open");
const socket = new WebSocket("ws://" + host + new URL(page.webSocketDebuggerUrl).pathname);
try {
  await once(socket, "open", { signal });
  const messages = on(socket, "message", { signal });
  socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: {
    expression: "(" + checkPoetExercise.toString() + ")()", returnByValue: true
  } }));
  for await (const [event] of messages) {
    const reply = JSON.parse(event.data);
    if (reply.id !== 1) continue;
    if (reply.error || reply.result.exceptionDetails) {
      throw new Error(reply.error?.message || reply.result.exceptionDetails.exception?.description || "WebView check failed");
    }
    console.log("Android form request and dictionary hints:", reply.result.result.value);
    break;
  }
} finally {
  socket.close();
}
