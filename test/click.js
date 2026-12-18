// Checks the toolbar icon: one click switches Purist, a double-click opens the panel.
// Run: node test/click.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../background.js', 'utf8');
const listeners = {}, calls = [];
let unity = false;
const ev = name => ({ addListener: f => { (listeners[name] = listeners[name] || []).push(f); }, removeListener() {} });
globalThis.chrome = {
  action: { onClicked: ev('click'), setIcon: async () => {}, setTitle: async () => {}, setBadgeText: async () => {},
    setPopup: async o => calls.push('setPopup:' + o.popup), openPopup: async () => calls.push('openPopup') },
  runtime: { getManifest: () => ({ action: {}, host_permissions: ['https://*.youtube.com/*'] }), onMessage: ev('msg'),
    onInstalled: ev('installed'), onStartup: ev('startup'), getURL: p => p, lastError: null, sendMessage: async () => {} },
  storage: { local: { get: async () => ({ unity }), set: async o => { unity = o.unity; calls.push('unity:' + unity); } }, onChanged: ev('changed') },
  permissions: { getAll: async () => ({ origins: ['https://listen.example.org/*'] }), onAdded: ev('padd'), onRemoved: ev('prem'),
    contains: async () => true, request: async () => true },
  contextMenus: { create() {}, removeAll() { return Promise.resolve(); }, onClicked: ev('menu') },
  tabs: { onActivated: ev('ta'), onUpdated: ev('tu'), query: async () => [{ id: 1 }], reload: async () => calls.push('reload') },
  windows: { create: async () => calls.push('window') },
  scripting: { registerContentScripts: async () => {}, getRegisteredContentScripts: async () => [], unregisterContentScripts: async () => {} }
};
try { new Function(src)(); } catch (e) { console.error('load:', e.message); }
const click = url => listeners.click.forEach(f => f({ id: 1, url }));
const wait = ms => new Promise(r => setTimeout(r, ms));
const assert = (ok, what) => { if (!ok) { console.error('FAIL', what, calls); process.exit(1); } };
(async () => {
  await wait(20);
  click('https://www.youtube.com/watch'); await wait(100); assert(!calls.includes('unity:true'), 'waits before switching');
  await wait(550); assert(calls.includes('unity:true'), 'single click switches Purist');
  calls.length = 0; click('https://www.youtube.com/watch'); await wait(450); click('https://www.youtube.com/watch'); await wait(800);
  assert(calls.includes('openPopup') && !calls.some(c => c.startsWith('unity')), 'a slower double-click (450 ms) opens the panel only');
  calls.length = 0; click('https://listen.example.org/x'); click('https://listen.example.org/x'); await wait(800);
  assert(calls.includes('openPopup'), 'double-click works on a site turned on by hand');
  // A site already on that `allowed` doesn't list (cache not loaded yet): request() path.
  calls.length = 0; click('https://cold.example.org/x'); click('https://cold.example.org/x'); await wait(800);
  assert(calls.includes('openPopup') && !calls.some(c => c.startsWith('unity')), 'double-click before the cache loads opens the panel only');
  calls.length = 0; click('https://cold.example.org/x'); await wait(100); assert(!calls.some(c => c.startsWith('unity')), 'cold click waits too');
  await wait(550); assert(calls.some(c => c.startsWith('unity')), 'cold single click still switches');
  calls.length = 0; listeners.padd.forEach(f => f({ origins: ['https://listen.example.org/*'] })); await wait(50);
  assert(!calls.includes('reload'), 'a site already on is not reloaded (the page keeps its audio)');
  listeners.padd.forEach(f => f({ origins: ['https://new.example.org/*'] })); await wait(50);
  assert(calls.includes('reload'), 'a newly turned-on site still reloads');
  console.log('checks pass');
})();
