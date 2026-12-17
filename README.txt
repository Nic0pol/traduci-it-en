TRADUCI IT-EN 1.1.0
A small Chrome extension that translates selected Italian text into English,
on your own computer. The buttons are in Italian; translations are given below.


INSTALL
Needs Chrome 138 or later on a desktop computer.

1. Unzip the folder and keep it somewhere permanent.
2. Open chrome://extensions and turn on "Developer mode".
3. Click "Load unpacked" and choose the folder that contains manifest.json.
4. To use it on .html files saved on your computer, open the extension's
   Details and turn on "Allow access to file URLs".
5. Click the extension's icon to open the panel, then press
   "Prepara la traduzione locale" (Prepare local translation).
   Chrome downloads its Italian-English model. This happens only once.


USE
1. Select some Italian text on a page.
2. Right-click and choose "Traduci in inglese" (Translate into English),
   or press Alt+Shift+E.
3. The translation opens in a side panel and is copied to the clipboard.

You can also paste text into the panel and press "Traduci" (Translate).

Word limit: start the text with a number and a colon, for example
"40: Il testo...". The panel counts the English words and shows how many
are over the limit. It never shortens the text.


PRIVACY
- Translation uses the Translator API built into Chrome. It runs on the
  device. Chrome needs the internet only to download the model.
- The extension makes no network requests. Its security policy blocks them
  (see connect-src 'none' in manifest.json).
- It reads only the selected text, and only when you ask it to translate.
- It never changes the page.
- It does not store your texts. The only saved setting is automatic copying.

To check: once the model is downloaded, go offline and translate something.


NOTES
- Chrome has its own, similar menu item that translates online. Use the one
  with the extension icon next to it.
- This is a machine translation. Check it line by line, especially idioms
  and dialogue.
- It works inside Chrome only. If the menu item does not appear, as may
  happen in Google Docs, paste the text into the panel.


FILES
manifest.json   permissions and security policy
background.js   menu item, shortcut, reading the selection
panel.html/css  the side panel
panel.js        translation, word count, copying
