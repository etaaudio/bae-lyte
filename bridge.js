// SPDX-License-Identifier: MPL-2.0
// Lyte. Copyright (C) 2026 ETA Audio LLC.
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// bridge.js: runs in the extension's own world on supported pages. It hands
// the saved settings to page.js and answers the popup.
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;

  // Two copies of Lyte on one page (a store copy and a test copy, say) would
  // fight over the same attributes and both fail. The first claims the page;
  // any other stays out and only tells its popup why.
  const claim = document.documentElement;
  const owner = claim && claim.getAttribute('data-lyte-owner');
  if (owner && owner !== api.runtime.id) {
    api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (window === window.top && message && (message.type === 'yta-status' || message.type === 'yta-apply')) sendResponse({ duplicate: true });
    });
    return;
  }
  if (claim) claim.setAttribute('data-lyte-owner', api.runtime.id);
  const DEFAULTS = { unity: false, unityAt: 0, codecs: {}, baeState: '' }; // codecs: { 'youtube.com': { audioCodec, videoCodec } }
  const isTop = window === window.top;
  // Codec choices are per site: the tab's site, also inside an embedded player
  // (Firefox has no ancestorOrigins, so there an embed goes by its own host).
  const tops = location.ancestorOrigins;
  const HOST = (tops && tops.length ? new URL(tops[tops.length - 1]).hostname : location.hostname).replace(/^www\./, '');

  // Safari ignores "world": "MAIN", so page.js stopped in this world without
  // marking the page. Load it into the page's world with a script tag instead.
  // ponytail: the tag loads async, a moment after document_start; fine for players that check codecs later
  if (document.documentElement && !document.documentElement.hasAttribute('data-lyte-page')) {
    const s = document.createElement('script');
    s.src = api.runtime.getURL('page.js');
    s.onload = () => s.remove();
    document.documentElement.append(s);
  }

  // Publish a setting for page.js on <html>, and in localStorage so the next
  // page load has it before this script runs.
  const publish = (name, value) => {
    const root = document.documentElement;
    if (root && root.getAttribute('data-' + name) !== value) root.setAttribute('data-' + name, value);
    try { localStorage.setItem(name, value); } catch (_) { /* storage blocked in this frame */ }
  };
  const pick = value => (typeof value === 'string' && /^[a-z0-9.-]{1,16}$/.test(value) ? value : 'auto');
  const push = s => {
    const site = (s.codecs && s.codecs[HOST]) || {}; // a site never set plays on Auto
    publish('lyte-unity', s.unity ? '1' : '0');
    publish('lyte-audio', pick(site.audioCodec));
    publish('lyte-video', pick(site.videoCodec));
    publish('lyte-unity-at', String(Number(s.unityAt) || 0));
    document.dispatchEvent(new Event('lyte-settings'));
  };

  let mine = null; // the saved settings, for adopt()
  const load = () => api.storage.local.get(DEFAULTS).then(s => { mine = s; push(s); adopt(); }, () => {});
  // Purist is shared with BAE: when its bridge on this page holds a newer
  // switch than ours, take it on, so both play the same and both icons agree.
  const adopt = () => {
    const root = document.documentElement;
    if (!root || !mine) return;
    // BAE's state, so Lyte's icon and card wear BAE's colour: 'tone' (B-Mode, Harmonics, crossfeed,
    // convolution: amber) or 'none' (blue).
    // Read only where BAE runs (it publishes data-yta-tube), saved only when it changes. BAE
    // publishes 'auto' for a choice that is off.
    if (root.getAttribute('data-yta-tube') !== null) {
      const set = name => { const v = root.getAttribute(name); return v !== null && v !== '' && v !== 'auto' && v !== 'off'; };
      const beefDb = Number(root.getAttribute('data-yta-beefdb'));
      const tone = set('data-yta-tube') || set('data-yta-xfeed') || root.getAttribute('data-yta-conv') === '1'
        || (set('data-yta-beef') && Number(root.getAttribute('data-yta-beef')) >= 5 && beefDb !== 0);
      const state = tone ? 'tone' : 'none';
      if (state !== mine.baeState) api.storage.local.set({ baeState: state }).catch(() => {});
    }
    const at = Number(root.getAttribute('data-yta-unity-at')) || 0;
    if (!at) return;
    const on = root.getAttribute('data-yta-unity') === '1';
    if (at > (Number(mine.unityAt) || 0) && on !== !!mine.unity) api.storage.local.set({ unity: on, unityAt: at }).catch(() => {});
  };
  document.addEventListener('yta-settings', adopt);

  load();
  api.storage.onChanged.addListener((_changes, area) => { if (area === 'local') load(); });

  // page.js asks for the start of a Bandcamp file it can't read itself; the
  // background script fetches it. Only bcbits.com, checked there too.
  document.addEventListener('lyte-head', event => {
    let ask;
    try { ask = JSON.parse(event.detail); } catch (_) { return; }
    if (!ask || !/^lyte-head-[a-z0-9]+$/.test(ask.id) || !/^https:\/\/[^/]+\.bcbits\.com\//.test(ask.url)) return;
    Promise.resolve(api.runtime.sendMessage({ type: 'lyte-head', url: ask.url })).catch(() => null)
      .then(reply => document.dispatchEvent(new CustomEvent(ask.id, { detail: JSON.stringify(reply || null) })));
  });

  api.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || (message.type !== 'yta-status' && message.type !== 'yta-apply')) return;
    if (message.type === 'yta-apply') push({ ...DEFAULTS, ...(message.settings || {}) });
    document.dispatchEvent(new Event('lyte-query'));
    const root = document.documentElement;
    const reply = {
      host: HOST,
      pageScript: !!root && root.getAttribute('data-lyte-page') === '1',
      status: (root && root.getAttribute('data-lyte-status')) || ''
    };
    if (isTop) { sendResponse(reply); return; }
    // Embedded player on another site: answer late, so the page itself wins.
    if (!document.querySelector('video')) return;
    setTimeout(() => sendResponse(reply), 150);
    return true;
  });
})();
