/**
 * Run from the repo root. CI only: after `expo prebuild`, point the Android release build at the upload keystore
 * instead of the debug one. Reads the keystore details from environment variables so no
 * secret is ever written into the repo.
 *
 *   ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD
 */
const fs = require('fs');
const path = require('path');

const gradlePath = path.join(process.cwd(), 'android', 'app', 'build.gradle');
let gradle = fs.readFileSync(gradlePath, 'utf8');

const releaseConfig = `
        release {
            storeFile file(System.getenv('ANDROID_KEYSTORE_PATH'))
            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
            keyAlias System.getenv('ANDROID_KEY_ALIAS')
            keyPassword System.getenv('ANDROID_KEY_PASSWORD')
        }`;

const before = gradle;
// 1. Add a release signing config next to the debug one.
gradle = gradle.replace(/signingConfigs \{\n(\s+debug \{[\s\S]*?\n\s+\})/, (m) => m + releaseConfig);
// 2. Use it for the release build type.
gradle = gradle.replace(
  /(release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/,
  '$1signingConfig signingConfigs.release',
);

if (gradle === before || !gradle.includes('signingConfig signingConfigs.release')) {
  console.error('Could not patch android/app/build.gradle; the Expo template may have changed.');
  process.exit(1);
}
fs.writeFileSync(gradlePath, gradle);
console.log('Release build now signed with the upload keystore.');
