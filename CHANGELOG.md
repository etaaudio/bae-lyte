# Changelog

Every Lyte release, newest first. Each version has packages for Chrome, Firefox and
Safari on the [Releases](https://github.com/etaaudio/bae-lyte/releases) page.

## 5.3 (2026-12-17)

Lyte moves to 5.3 alongside BAE 5.3.

### Fixed
- **Clicking the icon no longer reloads the page.** On a site you turned on yourself, a click
  could reload the tab instead of just switching Purist. The reload cut off the page's audio, and some
  DACs didn't reconnect. Now only turning a site on for the first time reloads it.
- **Double-click opens the panel right after the browser has been idle.** The first
  double-click on a site you turned on yourself could switch Purist on and off instead
  of opening the panel. That click now waits for a second click like any other.

## 5.1 (2026-12-02)

Lyte moves to 5.1 alongside BAE 5.1.

### Changed
- **Amber with BAE's Tone.** With BAE installed too, Lyte's icon glows amber while any of BAE's Tone
  effects is on, matching BAE's icon. Green still means Purist.
- **Simpler Purist switch.** The panel's Purist switch shows just its name and the switch; the line
  under it is gone.

## 5.0 (2026-12-01)

Lyte and BAE share version numbers, so Lyte moves to 5.0 alongside BAE 5.0. Nothing in
Lyte changes beyond 4.0.6.

## 4.0.6 (2026-12-01)

Lyte's Purist card now matches BAE's, and the codec note is plainer.

### Changed
- **Purist card drawn like BAE's.** A solid tile, Lyte blue when off and green when Purist is on, with a soft
  glow and a white switch whose knob takes the tile's colour. The toolbar icon is unchanged.
- **One line under the codec menus.** The popup now says "Your current browser settings."
  where it used to name the site and say where the figures were read from. The note about
  BAE's codec pick and any codec warning still show when they apply.

## 4.0.5 (2026-11-30)

### Fixed
- **Double-click opens the panel more reliably.** A click now waits 500 ms (about macOS's
  default double-click speed) for a second click before it switches Purist, so the panel
  gets the chance to pop up. A single click switches a moment later than before.

### Added
- **The icon animates like a switch.** A click nudges the knob at once, so you can see it
  registered; when Purist switches, the knob slides the rest of the way as the switch turns
  from blue to green. A double-click puts the knob back and opens the panel.

## 4.0.4 (2026-11-30)

### Fixed
- **Two copies no longer break each other.** With two copies of Lyte on (a store copy and a
  test copy, say), both wrote to the same page and both failed. The first copy now claims
  the page; the other stays out, and its popup says another copy is running.
- **Bandcamp shows its codec and sample rate.** Bandcamp's audio comes from bcbits.com,
  which doesn't let the page read the file, so the readout was empty. Turning Lyte on for a
  Bandcamp site now also asks for bcbits.com, and Lyte reads the start of the file itself
  (MP3, 44.1 kHz, 128 kbps). A Bandcamp site turned on before 4.0.4 asks once more.
  Playback is untouched; this works in Safari too.
- **Double-click is more forgiving.** The icon now waits 400 ms for a second click instead of
  300, so slower double-clicks open the panel instead of switching Purist.

### Added
- **Right-click opens the panel in Safari too.** Chrome and Firefox already had *Codecs and
  readout* on the icon's right-click menu. Safari now has it as well, and also on the page's
  right-click menu (as *Lyte: Codecs and readout*), in case Safari doesn't show it on the icon.

## 4.0.3 (2026-11-30)

### Changed
- **Lyte and BAE share Purist.** With both installed, switching Purist in either one (or with
  Lyte's icon) switches it in both, and the most recent switch wins. Lyte no longer stands by
  where BAE runs: codec picks combine per site, so whichever extension picked a codec applies,
  and where both did, Lyte's wins. The popup says when a pick of BAE's is the one applying.
  Needs BAE 4.0.2.

## 4.0.2 (2026-11-30)

### Changed
- **Double-click the icon for the panel.** A click on Lyte's icon switches Purist in every
  browser, Safari included, where it used to open the panel. Double-click it for the codecs
  and readout. In Chrome and Firefox, right-click > Codecs and readout still works.
  A single click now waits a third of a second, in case a second click follows.

## 4.0 (2026-11-30)

Lyte and BAE now share version numbers, so Lyte goes from 1.6 straight to 4.0.

### Changed
- **Codec choice is per site.** The codec menus now set the codec for the site you are on
  (the tab's site, also for players embedded in it). Every other site plays on Auto,
  and the menus still list what each site offers first, with any other codec the browser
  plays as a "(Force)" choice. Earlier single codec choices are not carried over:
  everything starts on Auto.

### Fixed
- **Lyte and BAE installed together.** Both used the same names on the page, so
  whichever loaded first took over, and Lyte's Purist switch could turn on BAE's Purist
  and bypass B-Mode. Lyte now uses its own `lyte-` names and stands by on pages where
  BAE runs: its popup says so and greys out its controls, so BAE's settings apply.
  Your Purist and codec choices carry over from 1.6.

## 1.6 (2026-11-29)

### Added
- **Safari support.** Lyte now works in Safari. Safari skips the setting that runs
  Lyte's page script inside the page, so in Safari `bridge.js` loads `page.js` into the
  page itself. Only the Safari package makes `page.js` web-accessible.
- **Click to switch (Chrome, Firefox).** Clicking the toolbar icon switches Purist on
  or off, and the icon turns green while it's on. Right-click the icon and choose
  **Codecs and readout** to open the panel. On a site Lyte isn't on for yet, the first
  click asks to turn it on there instead.

### Changed
- **Safari keeps the panel on click.** Safari can't open a panel from a right-click
  menu, so in Safari a click opens the panel, with the Purist switch at the top.
- **Toolbar icon.** A bare switch with the knob cut out: larger, with no white tile.
  The store icon (128 px and up) keeps its tile.
- **Panel follows the icon.** The Purist card is blue when off and green when on. The
  switch is drawn like the icon, a solid pill with a cut-out knob.
- **Panel layout.** The Lyte name and icon are gone from the top. The note under the
  switch always takes two lines, so the codec menus no longer move.

### Removed
- "speed 1x" from the Purist note. Lyte never changes playback speed.

### Permissions
- Adds `contextMenus` in Chrome and Firefox, for the right-click item. It shows no
  install warning. The Safari package doesn't request it.

## 1.5 (2026-11-29)

### Changed
- **Renamed to Lyte**, dropping the "BAE" prefix, so it's easy to tell from BAE. New
  blue icon: a white switch on blue, knob left. The toolbar icon turns green, knob
  right, while Purist is on. Purist stays green.
- **Asks only for YouTube and Spotify at install.** On any other site the panel shows
  **Turn on for this site**, which asks the browser for that one site, then reloads
  the tab with Lyte running.

### Upgrading
- If you updated from an earlier version that ran on every site, you keep every site.
- The Firefox add-on ID and Safari bundle ID are unchanged, so existing installs keep
  updating.

### Permissions
- Adds `scripting`, to run Lyte on the sites you turn on, and `activeTab`, so the
  panel can see which site the current tab is on. Sites other than YouTube and Spotify
  are now optional, and granted one at a time.

## 1.4 (2026-11-28)

### Changed
- **One Purist switch.** A single toggle replaces the Off and Purist buttons. When
  Purist is on, the whole card turns green.
- The codec menus have rounded corners to match the Purist card.

## 1.3 (2026-11-27)

### Added
- The readout reads MP3 files (skipping the ID3 tag).
- When a player streams where the page can't see (a worker or another frame), the
  readout names the codec if only one is possible, marks it as likely, and measures
  the bit rate.
- The readout says where its figures came from: the stream, an HLS playlist, a file,
  or a best guess.

## 1.2.2 (2026-11-27)

### Changed
- BAE and Lyte share one privacy policy, the same text as
  [bestaudioenhancer.com/privacy](https://bestaudioenhancer.com/privacy).

## 1.2.1 (2026-11-27)

### Fixed
- The package now ships the updated privacy policy, which describes the one request
  Lyte makes: fetching the start of the file or playlist the page is already playing,
  to read its format.

## 1.2 (2026-11-27)

### Added
- **Live readout.** The panel opens with the codec, bit rate, sample rate and bit
  depth of the stream playing now. It reads them from the MP4 or WebM header segments,
  or from the first 64 KB of a plain file. Bit depth is shown for lossless codecs
  (FLAC, ALAC) only.
- **HLS streams.** In Safari, which plays `.m3u8` playlists itself, Lyte reads the
  playlist and picks the version nearest the measured bit rate.
- **Codec choice on every site.** The menus list every codec the site offers and the
  browser plays, found by watching the player and asking the browser directly, not
  from a fixed list. Codecs the site didn't offer are marked (Force).

### Changed
- Lyte runs on every site, so its settings apply in every tab. (1.5 narrowed this to
  YouTube and Spotify plus sites you turn on.)

## 1.1 (2026-11-27)

### Removed
- Code Lyte never used, carried over from BAE: the audio engine, speed control,
  output device picker, attenuation bypass and the unused blue toolbar icons.
  `page.js` went from about 2,000 lines to about 190.

## 1.0 (2026-11-27)

First release, as BAE Lyte: the essentials of
[BAE](https://github.com/etaaudio/bae) and nothing more.

### Added
- **Off and Purist modes.** Purist plays at full digital level, so a site's loudness
  normalization can't turn it down.
- **Codec choice** for audio and video, where the player offers a choice.
- Packages for Chrome, Firefox and Safari, built and attached to a release on every
  version tag.
