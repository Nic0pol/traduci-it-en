const $ = (id) => document.getElementById(id);
const DEFAULTS = { autocopy: true };
const PAIR = { sourceLanguage: "it", targetLanguage: "en" };

let cfg = { ...DEFAULTS };
let translator = null;
let run = 0;

const words = (s) => (s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || []).length;

function status(msg, bad = false) {
  $("status").textContent = msg;
  $("status").classList.toggle("bad", bad);
}

function counts() {
  const a = words($("src").value), b = words($("out").value), max = Number($("limit").value) || 0;
  $("srcCount").textContent = a ? `${a} parole` : "";
  const over = max > 0 && b > max;
  $("outCount").textContent = !b ? "" : max ? `${b} di ${max} parole${over ? `, ${b - max} di troppo` : ""}` : `${b} parole`;
  $("outCount").classList.toggle("over", over);
}

// "40: testo" sets the limit to 40 and keeps only the text.
function splitLimit(text) {
  const m = text.match(/^\s*(\d{1,4})\s*:\s+(?=\S)/);
  return m ? { limit: m[1], text: text.slice(m[0].length) } : { limit: null, text };
}

async function localState() {
  if (!("Translator" in self)) return "unsupported";
  try { return await Translator.availability(PAIR); } catch { return "unavailable"; }
}

async function refreshSetup() {
  const s = await localState();
  $("setup").hidden = s === "available";
  $("prepare").hidden = s === "unsupported" || s === "unavailable";
  $("setupText").textContent =
    s === "unsupported" ? "Questo browser non ha la traduzione locale. Serve Chrome 138 o successivo su computer." :
    s === "unavailable" ? "Chrome non offre la traduzione locale su questo computer." :
    "Solo la prima volta: Chrome deve scaricare il modello italiano-inglese. Poi traduce senza inviare il testo.";
}

async function getTranslator() {
  if (!translator) {
    translator = await Translator.create({
      ...PAIR,
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => status(`Scarico il modello: ${Math.round(e.loaded * 100)}%`));
      }
    });
  }
  return translator;
}

async function translateLocal(text) {
  const s = await localState();
  if (s !== "available" && !translator) {
    await refreshSetup();
    throw new Error(s === "downloadable" || s === "downloading"
      ? "Prima premi \"Prepara la traduzione locale\"." : "Traduzione locale non disponibile qui.");
  }
  const t = await getTranslator();
  const parts = text.split(/(\r?\n+)/);          // paragraph by paragraph, line breaks kept
  for (let i = 0; i < parts.length; i += 2) {
    if (parts[i].trim()) parts[i] = (await t.translate(parts[i])).replace(/\s*\u2014\s*/g, " - ").trim();
  }
  return parts.join("");
}

function copy() {
  const el = $("out"), back = document.activeElement;
  if (!el.value) return false;
  el.select();
  const ok = document.execCommand("copy");
  el.setSelectionRange(0, 0);
  if (back && back !== el) back.focus();
  return ok;
}

async function translate() {
  const { limit, text } = splitLimit($("src").value);
  if (limit) { $("limit").value = limit; $("src").value = text; }
  $("out").value = "";
  counts();
  if (!text.trim()) { status("Nessun testo da tradurre.", true); return; }
  const mine = ++run;
  $("go").disabled = true;
  status("Traduco...");
  try {
    const out = await translateLocal(text);
    if (mine !== run) return;                     // a newer request has replaced this one
    $("out").value = out;
    counts();
    status(cfg.autocopy && copy() ? "Tradotto e copiato." : "Tradotto.");
  } catch (e) {
    if (mine === run) status(e.message, true);
  } finally {
    if (mine === run) $("go").disabled = false;
  }
}

async function takeRequest(req) {
  if (!req) return;
  const win = await chrome.windows.getCurrent();
  if (req.windowId !== win.id) return;
  await chrome.storage.session.remove("request");
  $("limit").value = "";
  $("src").value = req.text;
  if (!req.text) { $("out").value = ""; counts(); status("Non riesco a leggere la selezione: incolla il testo qui sopra.", true); return; }
  translate();
}

async function saveConfig() {
  cfg = { autocopy: $("autocopy").checked };
  await chrome.storage.local.set({ cfg });
}

$("go").addEventListener("click", translate);
$("copy").addEventListener("click", () => status(copy() ? "Copiato." : "Niente da copiare.", !$("out").value));
$("autocopy").addEventListener("change", saveConfig);
for (const id of ["src", "out", "limit"]) $(id).addEventListener("input", counts);
$("src").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) translate(); });
$("prepare").addEventListener("click", async () => {
  $("prepare").disabled = true;
  status("Preparo il modello...");
  try { await getTranslator(); status("Pronto."); }
  catch (e) { translator = null; status(`Download non riuscito: ${e.message}`, true); }
  $("prepare").disabled = false;
  await refreshSetup();
  if ($("setup").hidden && $("src").value.trim()) translate();
});
chrome.storage.session.onChanged.addListener((c) => takeRequest(c.request?.newValue));

(async () => {
  const saved = (await chrome.storage.local.get("cfg")).cfg;
  $("autocopy").checked = saved?.autocopy ?? DEFAULTS.autocopy;
  await saveConfig();      // also drops any setting left by the previous version
  await refreshSetup();
  takeRequest((await chrome.storage.session.get("request")).request);
})();
