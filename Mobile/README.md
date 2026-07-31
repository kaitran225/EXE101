# Together Mobile (Capacitor)

Android shell wrapping the Vite React app in `FE/`. Package id: `com.together.exe`.

## Dev vs mobile API

| Build | Command | API target |
|-------|---------|------------|
| Web (VPS) | `cd FE && npm run build` | Same-origin (`togetherexe.duckdns.org` via nginx) |
| Mobile AAB | `cd Mobile && npm run sync:android` | `https://togetherexe.duckdns.org` via `FE/.env.mobile` |

Web deploy pipeline (BE Docker + SCP FE) is unchanged. Changing BE updates the installed app immediately; changing FE requires a new AAB for Play testers.

## One-time: release keystore

```powershell
cd Mobile\android
keytool -genkey -v -keystore together-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias together
copy keystore.properties.example keystore.properties
# Edit keystore.properties with your passwords
```

Keep `together-release.jks` and `keystore.properties` private (gitignored). Losing the keystore means you cannot update the same Play app.

## Build signed AAB

```powershell
cd Mobile
npm install
npm run sync:android
npm run bundle:release
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`

Or open Android Studio: `npm run open:android` → Build → Generate Signed Bundle → Android App Bundle.

Bump `versionCode` / `versionName` in `android/app/build.gradle` before each Play upload.

## Run on device / emulator

```powershell
cd Mobile
npm run run:android
```

## CORS for Capacitor

`docker-compose.yml` allows origins `https://localhost` and `capacitor://localhost` so the WebView can call `https://togetherexe.duckdns.org`. After pulling that change:

```powershell
docker compose up -d --force-recreate auth workflow
```

