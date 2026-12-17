const MENU_ID = "translate-selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_ID, title: "Traduci in inglese", contexts: ["selection"] });
  });
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
});

// Runs inside the page. It only reads the selection, it never changes the page.
function readSelection(expected) {
  const flat = (s) => s.replace(/\s+/g, " ").trim();
  const found = [];
  const el = document.activeElement;
  if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) {
    try {
      if (el.type !== "password" && el.selectionStart !== el.selectionEnd) {
        found.push(el.value.slice(el.selectionStart, el.selectionEnd));
      }
    } catch { /* some input types have no selection */ }
  }
  found.push(String(window.getSelection() || ""));
  if (!expected) return found.find((s) => s.trim()) || "";
  return found.find((s) => flat(s) === flat(expected)) || "";
}

async function grabText(tab, frameId, fallback) {
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [frameId || 0] },
      func: readSelection,
      args: [fallback || ""]
    });
    if (res && res.result) return res.result;   // keeps the line breaks
  } catch { /* page not readable: use the text Chrome gives us */ }
  return fallback || "";
}

async function start(tab, frameId, fallback) {
  // Must be called before any await, or Chrome no longer sees the click.
  chrome.sidePanel.open({ windowId: tab.windowId }).catch((e) => console.warn("sidePanel:", e.message));
  const text = await grabText(tab, frameId, fallback);
  await chrome.storage.session.set({ request: { text, windowId: tab.windowId, at: Date.now() } });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && tab) start(tab, info.frameId, info.selectionText);
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "translate-selection" && tab) start(tab, 0, "");
});
