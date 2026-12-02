# Lyte

Purist playback and a live codec readout, from the makers of [BAE](https://github.com/etaaudio/bae).

<p>
  <img src="screenshots/hear.png" width="32%" alt="The live readout, with the Purist card a solid blue tile while off">
  <img src="screenshots/purist.png" width="32%" alt="Purist on: the card turns a solid, glowing green">
  <img src="screenshots/sites.png" width="32%" alt="Turn on for this site, on a site that isn't on yet">
  <img src="screenshots/codec-per-site.png" width="32%" alt="Codec choice for youtube.com: Opus and AV1, with other sites left on Auto">
  <img src="screenshots/with-bae.png" width="32%" alt="With BAE installed too: Purist shared, and BAE's Opus pick applying where Lyte is on Auto">
  <img src="screenshots/tone.png" width="32%" alt="With one of BAE's Tone effects on, Lyte's card turns amber and reads Tone">
</p>

Two things, nothing else:

- **Purist switch.** Purist plays every video and track at full digital level, so the site's
  loudness normalization can't turn it down. Set your listening level on your amp or DAC.
  Switched off, it leaves the page exactly as the site delivers it.
- **Codec choice.** Pick the audio codec (AAC or Opus) and video codec (H.264, VP9 or AV1)
  where the player offers them. The choice is kept per site; every other site stays on Auto.
  The popup shows what is actually playing.

Have [BAE](https://github.com/etaaudio/bae) installed too? Purist is shared: switch it in either one
and both follow. Codec picks combine per site: whichever extension picked a codec applies, and
where both did, Lyte's wins. BAE's other features keep working while Purist is off.

Click the Lyte icon to switch Purist (it turns green while on, and amber while one of BAE's Tone effects is on). Double-click it for the
codecs and readout, or right-click it > Codecs and readout (in Safari that's also on the page's
right-click menu, as Lyte: Codecs and readout).

Under 900 lines of plain JavaScript, no dependencies, no build step. Its only request is for the
start of the file or playlist the page is already playing, to read its format.
It works on YouTube and Spotify from install; on any other site, press "Turn on for this site"
in the popup and approve it in the browser's prompt. Nothing runs on a site you haven't turned on.

## Install

Chrome: [Lyte on the Chrome Web Store](https://chromewebstore.google.com/detail/lyte/eadaojpnolnfoedmfkiadniiadokhmdg).

Or download the package for your browser from [Releases](https://github.com/etaaudio/bae-lyte/releases)
(what changed in each version: [CHANGELOG.md](CHANGELOG.md)):
`lyte-<version>-chrome.zip`, `-firefox.zip` or `-safari.zip` (a Mac app; until it is signed,
turn on Safari's Develop > Allow Unsigned Extensions).

To run from source: Chrome `chrome://extensions` > Developer mode > Load unpacked > this folder.
Firefox `about:debugging` > Load Temporary Add-on > `manifest.json`. Safari Develop > Add
Temporary Extension > this folder.

## How it works

`page.js` runs in the page before the site's code. For codec choice it answers "unplayable"
for the formats you didn't pick when the player asks what the browser supports; it never
forces a format the browser can't play. For Purist it intercepts writes to a media element's
`volume`: the site's value is remembered and reported back, while the element plays at 1.
Mute and fades to silence are always honoured. `bridge.js` passes your saved settings to
`page.js` and answers the popup.

## Releasing

Set `"version"` in `manifest.json` and add a section for it at the top of
[CHANGELOG.md](CHANGELOG.md), commit, then `git tag v1.7 && git push && git push origin v1.7`.
GitHub builds the three packages and attaches them to a Release, with that changelog
section as its notes. The release fails if the section is missing.

## Credits

Created by Thomas Lucio at ETA Audio LLC. All code was written for this project.
The idea of undoing loudness normalization at the media element's volume comes from
abec2304's "No YouTube Volume Normalization" userscripts; none of their code is used.
Developed with the assistance of Claude, by Anthropic.

YouTube and Spotify are trademarks of their respective owners. This project is not
affiliated with or endorsed by either.

## License

Copyright (C) 2026 ETA Audio LLC. Mozilla Public License 2.0; see [LICENSE](LICENSE).
