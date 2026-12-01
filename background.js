// SPDX-License-Identifier: MPL-2.0
// BAE. Copyright (C) 2026 ETA Audio LLC.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// background.js: keeps the toolbar icon's colour in step with the settings.
//   green    Purist is on: nothing is processed
//   blue     something is changing the sound: the attenuation bypass,
//            crossfeed or B-Mode (padded bits is per tab; the popup paints that)
//   default  none of the above
// It does nothing else, and wakes only when a setting changes.
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const action = api && (api.action || api.browserAction);
  if (!action || typeof action.setIcon !== 'function') return;

  const WATCHED = { unity: false };
  const paths = name => (name === 'default'
    ? { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png' }
    : { 16: 'icons/state-' + name + '-16.png', 32: 'icons/state-' + name + '-32.png', 48: 'icons/state-' + name + '-48.png' });

  function stateOf(settings) {
    return settings.unity ? 'green' : 'default'; // purist-only build: nothing else changes the sound
  }

  function refresh() {
    Promise.resolve(api.storage.local.get(WATCHED))
      .then(settings => action.setIcon({ path: paths(stateOf(settings)) }))
      .catch(() => { /* the icon keeps its last colour */ });
  }

  api.storage.onChanged.addListener((_changes, area) => { if (area === 'local') refresh(); });
  if (api.runtime.onStartup) api.runtime.onStartup.addListener(refresh);
  if (api.runtime.onInstalled) api.runtime.onInstalled.addListener(refresh);
  refresh();
})();

// Site access: YouTube and Spotify come with the install; the user turns any
// other site on from the popup. Scripts for those sites are registered here,
// because listing them in the manifest would ask for every site up front.
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  if (!api || !api.scripting || !api.permissions) return;
  const BUILT_IN = new Set(api.runtime.getManifest().host_permissions);
  const SCRIPTS = [{ id: 'page', js: ['page.js'], world: 'MAIN' }, { id: 'bridge', js: ['bridge.js'] }];

  async function sync() {
    const { origins = [] } = await api.permissions.getAll();
    const extra = origins.filter(origin => !BUILT_IN.has(origin));
    try { await api.scripting.unregisterContentScripts(); } catch (_) { /* none registered */ }
    if (!extra.length) return;
    await api.scripting.registerContentScripts(SCRIPTS.map(script => ({
      ...script, matches: extra, runAt: 'document_start', allFrames: true, persistAcrossSessions: true
    })));
  }
  const log = error => console.error('BAE site access:', error);

  // A site was just turned on: register its scripts, then reload its open tabs
  // so they load before the player does. This lives here, not in the popup,
  // because some browsers close the popup while the permission prompt is up.
  api.permissions.onAdded.addListener(({ origins = [] }) => {
    if (!origins.length) return;
    sync().then(() => api.tabs.query({ url: origins }))
      .then(tabs => tabs.forEach(tab => api.tabs.reload(tab.id))).catch(log);
  });
  api.permissions.onRemoved.addListener(() => sync().catch(log));
  api.runtime.onInstalled.addListener(() => sync().catch(log));
  api.runtime.onStartup.addListener(() => sync().catch(log));
})();

// The toolbar icon is the Purist switch. Click: Purist on or off (the icon turns
// green). On a site Lyte isn't on for yet, the click asks to turn it on instead.
// Right-click > "Codecs and readout" opens the popup with everything else.
// A double-click opens it too, which is the only way in Safari: it has no right-click menu on toolbar icons.
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const action = api && (api.action || api.browserAction);
  if (!action || !action.onClicked) return;
  if (api.runtime.getManifest().action.default_popup) return; // a build that opens the popup on click
  const menus = !!api.contextMenus;
  const BUILT_IN = api.runtime.getManifest().host_permissions;
  const log = error => console.error('Lyte:', error);
  const toggle = () => api.storage.local.get({ unity: false })
    .then(({ unity }) => api.storage.local.set({ unity: !unity, unityAt: Date.now() })); // shared with BAE: the newest switch wins

  // The popup, opened from a click or the menu. Where the browser won't open it
  // (and may not say so), the same panel opens in a small window instead.
  // ponytail: 600 ms guess for the popup to load; raise it if a slow machine gets a window too
  function openPanel(tab) {
    const opened = new Promise(resolve => {
      const hear = message => { if (message && message.type === 'lyte-opened') resolve(true); };
      api.runtime.onMessage.addListener(hear);
      setTimeout(() => { api.runtime.onMessage.removeListener(hear); resolve(false); }, 600);
    });
    // No await before openPopup: Safari only opens it while the click still counts.
    const set = action.setPopup({ popup: 'popup.html' });
    Promise.all([set, action.openPopup()]).catch(() => { /* not supported here */ })
      .then(() => action.setPopup({ popup: '' })).catch(log)
      .then(() => opened).then(was => {
        if (!was && tab) return api.windows.create({ url: api.runtime.getURL('popup.html?tab=' + tab.id), type: 'popup', width: 340, height: 470 });
      }).catch(log);
  }

  // A click waits a moment in case a second one makes it a double-click.
  // ponytail: 500 ms double-click window, about macOS's default; 300 and 400 still missed some double-clicks
  let pending = null;
  // Sites already turned on, known without waiting, so a click on them counts as a switch at once.
  const allowed = new Set();
  const learn = () => api.permissions.getAll().then(p => { allowed.clear(); (p.origins || []).forEach(o => allowed.add(o.replace(/\/\*$/, ''))); }).catch(log);
  learn(); api.permissions.onAdded.addListener(learn); api.permissions.onRemoved.addListener(learn);
  action.onClicked.addListener(tab => {
    let origin;
    try { origin = new URL(tab.url).origin; } catch (_) { origin = ''; }
    const builtIn = !/^https?:/.test(origin) || BUILT_IN.some(p => new RegExp('^' + p.replace(/[.]/g, '\\.').replace(/\*/g, '.*')).test(tab.url));
    if (builtIn || allowed.has(origin)) {
      if (pending) { clearTimeout(pending); pending = null; return openPanel(tab); }
      pending = setTimeout(() => { pending = null; toggle().catch(log); }, 500);
      return;
    }
    // request() has to start inside the click, so ask first and compare after:
    // a site that was already on just switches; a new one only gets turned on.
    const origins = [origin + '/*'];
    if (/^https:\/\/([^/]+\.)?bandcamp\.com$/.test(origin)) origins.push('https://*.bcbits.com/*'); // where its audio streams from
    const before = api.permissions.contains({ origins });
    api.permissions.request({ origins })
      .then(granted => before.then(was => { if (granted && was) return toggle(); }))
      .catch(log);
  });

  if (!menus) return;
  // Right-click the icon to open the panel. Safari may not offer menus on its
  // toolbar icons, so there it is also on the page's own right-click menu.
  // Made on every start: Safari forgets menus across restarts.
  const safari = api.runtime.getURL('').startsWith('safari');
  Promise.resolve(api.contextMenus.removeAll()).catch(() => {}).then(() => {
    api.contextMenus.create({ id: 'panel', title: safari ? 'Lyte: Codecs and readout' : 'Codecs and readout',
      contexts: safari ? ['action', 'page'] : ['action'] }, () => void api.runtime.lastError);
  });
  api.contextMenus.onClicked.addListener((info, tab) => { if (info.menuItemId === 'panel') openPanel(tab); });
})();

// The start of a Bandcamp audio file, for page.js to read its codec and sample
// rate where the page itself isn't allowed to. bcbits.com only, so no page can
// use this to fetch anything else.
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== 'lyte-head' || !/^https:\/\/[^/]+\.bcbits\.com\//.test(String(message.url))) return;
    fetch(message.url, { headers: { Range: 'bytes=0-65535' } })
      .then(r => (r.ok ? r.arrayBuffer().then(data => {
        const b = new Uint8Array(data);
        let text = '';
        for (let i = 0; i < b.length; i += 8192) text += String.fromCharCode(...b.subarray(i, i + 8192));
        return { b64: btoa(text), range: r.headers.get('content-range') };
      }) : null))
      .then(sendResponse, () => sendResponse(null));
    return true;
  });
})();
