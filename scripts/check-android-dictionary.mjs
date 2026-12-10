import { once, on } from "node:events";

// Run in the installed app's WebView, after the Android test has opened its dictionary.
function checkPoetExercise() {
  const search = document.getElementById("dictSearch");
  if (!search?.getClientRects().length) throw new Error("The dictionary is not visible");
  search.value = "poeta";
  search.dispatchEvent(new Event("input", { bubbles: true }));

  const label = "poeta, poetae m.";
  const entry = [...document.querySelectorAll("#dictList .dictionary-lemma")].find(b => b.textContent === label);
  if (!entry?.getClientRects().length) throw new Error("The dictionary did not show the gender of poeta");
  entry.click();
  const hints = document.getElementById("sentenceDictionary");
  const entries = [...hints.querySelectorAll(".dictionary-hints > span")].map(span => span.textContent.trim());
  if (!hints.getClientRects().length || !entries.includes(label) || /nemű|mindhárom nemben/.test(hints.innerText) ||
      document.getElementById("sinput").value) {
    throw new Error("Incorrect compact noun gender before entering the Latin answer");
  }
  return hints.innerText;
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
    console.log("Gender visible before typing on Android:", reply.result.result.value);
    break;
  }
} finally {
  socket.close();
}
