#!/bin/sh
# Builds dist/lyte-<version>-chrome.zip and -firefox.zip, and -safari.zip on a Mac with Xcode,
# each next to its unpacked folder of the same name.
# Each browser gets only the manifest keys it uses, so none of them warns about the others'.
set -eu
cd "$(dirname "$0")"
FILES="background.js bridge.js page.js popup.html popup.js icons LICENSE PRIVACY.md README.md"
V=$(jq -r .version manifest.json) # in every name under dist, so a build says what it is
rm -rf dist && mkdir dist

pack() { # pack <browser> <jq filter applied to manifest.json>
  mkdir "dist/lyte-$V-$1"
  cp -R $FILES "dist/lyte-$V-$1/"
  jq "$2" manifest.json > "dist/lyte-$V-$1/manifest.json"
  (cd "dist/lyte-$V-$1" && zip -qrX "../lyte-$V-$1.zip" .)
}
pack chrome  'del(.background.scripts, .browser_specific_settings)'
pack firefox 'del(.background.service_worker, .minimum_chrome_version)'

# ponytail: the Mac app keeps the name BAELyte (it sets the bundle ID); rename it with a new ID at App Store submission
# ponytail: ad-hoc signed (runs with Safari's Allow Unsigned Extensions); use a real identity once the Apple developer account is ready
if xcrun --find safari-web-extension-converter >/dev/null 2>&1; then
  pack safari '. + {web_accessible_resources: [{resources: ["page.js"], matches: ["http://*/*", "https://*/*"]}]}'
  xcrun safari-web-extension-converter "dist/lyte-$V-safari" --project-location dist/xcode \
    --app-name BAELyte --bundle-identifier com.etaaudio.BAELyte --macos-only --no-open --no-prompt --force
  # The App Store shows the app's version and requires a category; the converter sets 1.0 and none.
  sed -i '' -e "s/\"MARKETING_VERSION\": \"1.0\"/\"MARKETING_VERSION\": \"$V\"/" \
    -e 's/"INFOPLIST_KEY_NSPrincipalClass": "NSApplication",/& "INFOPLIST_KEY_LSApplicationCategoryType": "public.app-category.utilities",/' \
    dist/xcode/*/*.xcodeproj/project.*proj
  xcodebuild -quiet -project dist/xcode/BAELyte/BAELyte.xcodeproj -scheme BAELyte -configuration Release \
    -derivedDataPath dist/derived CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= build
  app=dist/derived/Build/Products/Release/BAELyte.app
  codesign --verify --deep --strict "$app"
  codesign -d --entitlements - "$app/Contents/PlugIns/BAELyte Extension.appex" | grep -q app-sandbox
  rm "dist/lyte-$V-safari.zip"
  ditto -c -k --keepParent "$app" "dist/lyte-$V-safari.zip"
  # so Safari never picks up this build copy instead of the installed one
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -u "$app" 2>/dev/null || true
fi
ls -l dist/*.zip
