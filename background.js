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
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const action = api && (api.action || api.browserAction);
  if (!action || !action.onClicked || !api.contextMenus) return;
  // Safari can't open the popup from a menu, so its build keeps the popup on click.
  if (api.runtime.getManifest().action.default_popup) return;
  const BUILT_IN = api.runtime.getManifest().host_permissions;
  const log = error => console.error('Lyte:', error);
  const toggle = () => api.storage.local.get({ unity: false })
    .then(({ unity }) => api.storage.local.set({ unity: !unity }));

  action.onClicked.addListener(tab => {
    let origin;
    try { origin = new URL(tab.url).origin; } catch (_) { return toggle().catch(log); }
    if (!/^https?:/.test(origin) || BUILT_IN.some(p => new RegExp('^' + p.replace(/[.]/g, '\\.').replace(/\*/g, '.*')).test(tab.url))) {
      return toggle().catch(log);
    }
    // request() has to start inside the click, so ask first and compare after:
    // a site that was already on just switches; a new one only gets turned on.
    const origins = [origin + '/*'];
    const before = api.permissions.contains({ origins });
    api.permissions.request({ origins })
      .then(granted => before.then(was => { if (granted && was) return toggle(); }))
      .catch(log);
  });

  api.runtime.onInstalled.addListener(() => {
    api.contextMenus.create({ id: 'panel', title: 'Codecs and readout', contexts: ['action'] }, () => void api.runtime.lastError);
  });
  // Safari shows the menu item but won't open the popup (and may not say so):
  // if the popup doesn't report in, open the same panel in a small window.
  // ponytail: 600 ms guess for the popup to load; raise it if a slow machine gets a window too
  api.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== 'panel') return;
    const opened = new Promise(resolve => {
      const hear = message => { if (message && message.type === 'lyte-opened') resolve(true); };
      api.runtime.onMessage.addListener(hear);
      setTimeout(() => { api.runtime.onMessage.removeListener(hear); resolve(false); }, 600);
    });
    // No await before openPopup: Safari only opens it while the click still counts.
    const set = action.setPopup({ popup: 'popup.html' });
    try { await Promise.all([set, action.openPopup()]); } catch (error) { /* not supported here */ }
    action.setPopup({ popup: '' }).catch(log);
    if (await opened || !tab) return;
    api.windows.create({ url: api.runtime.getURL('popup.html?tab=' + tab.id), type: 'popup', width: 340, height: 470 }).catch(log);
  });
})();
