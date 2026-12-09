# Casa Lobo

A custom home screen for Amazon Fire TV, with a Telegram bot as its remote.

Casa Lobo replaces the stock Fire TV home (rows of ads and "sponsored" tiles) with a calm screen of your own: a slow orbit of the apps you actually use, museum-grade wallpapers, clocks for the cities you care about, a news line in the languages you read, and a "What to watch" grid ranked by your own taste. You talk to it from your phone through a Telegram bot: "put on some jazz", "open Tubi", "party", "wake me at 7:15".

> **A personal play project.** Built for one living room, shared in case it is useful or fun. No support, no roadmap, no warranty (see `LICENSE`). It relies on Fire OS behaviour that Amazon can change with any update, it asks for strong permissions (an accessibility service, `WRITE_SECURE_SETTINGS`), and it was tested on one TV only: a Fire TV Edition smart TV on Fire OS 8 (Android 11). Read the code before you install it.

## Why it beats the stock Fire TV home

- **The Home button really comes home.** Fire OS does not let a third-party app become the default launcher. Casa Lobo uses a small accessibility service that watches only *which* app is in front (package and class name, never screen content). When Amazon's home appears, it opens Casa Lobo instead. It waits 450 ms first, because Amazon opens its own Settings by flashing its home, and stands down when Settings appears. You can still visit Amazon's home on purpose for a timed window.
- **It heals itself.** Fire OS kills big apps for low memory, and Android never rebinds a crashed accessibility service on its own, so after a kill the Home button silently went back to Amazon. `WatchGuard` checks the service on app start, on resume, on boot and every five minutes (a non-waking alarm that also restarts a killed process), and switches it off and on when it is not bound. No adb needed after the first setup.
- **No server.** The TV long-polls the Telegram Bot API itself. Nothing to host, nothing to pay for.
- **You are in charge.** The bot takes commands only from the owner id in the config. Outside party mode everyone else gets a polite "quiet right now". While a party is on, guests can join, send photos and voice notes, write on the wall, queue songs, ask for generated pictures and play (and steer) the games; set `guestControl:false` at the top of `games2.js` to keep game steering for yourself. A guest whose Telegram name matches yours shows up as "name (guest)".
- **Settings arrive over adb only.** Keys live in a `config.json` you push from your computer. The receiver is guarded by `android.permission.DUMP`, which the adb shell holds and ordinary apps do not.

## What it does

- **Home**: the app orbit (your apps, your order, hidden ones stay hidden), wallpapers from Wikimedia Commons featured pictures (art, nature, cities), world clocks, a quote or "did you know" line, news headlines from RSS feeds in several languages.
- **What to watch**: endless rows from TMDB (For you, Top rated, Popular, New, your IMDb watchlist), filtered by type and by the services you have; OK opens the title inside its app where the app allows a deep link (Apple TV, Prime Video search, Tubi search). Optional taste file built from your IMDb ratings (`taste/`).
- **Music player**: a built-in YouTube player with queue, search keyboard, saved lists and mood mixes, a slim "now playing" bar, synced lyrics from LRCLIB, karaoke mode, a sleep timer with a fade, and the remote's media keys working even behind other apps (an Android `MediaSession`).
- **Telegram control**: plain sentences in English or Spanish. Simple rules handle the common ones; anything else can go to a small language model (Claude Haiku, optional key) whose answer is checked against a fixed list of actions. Photos sent to the bot appear on screen as polaroids.
- **Party mode**: guests join the bot from a QR code on screen, their photos land as polaroids, their messages pop up on a wall, and a party menu runs games on the TV with phone voting: Hangman, Trivia, Charades, Draw, Best answer, Name that tune, Bluff, Caption contest, Most likely to, Wheel of fate, Snake and more. Light scenes follow the music.
- **LED strip**: drives a Bluetooth LE strip of the "Lotus Lantern" family from the TV (colours, scenes, follows the party lights).
- **Alarm and mornings**: links to a Tuya sunrise alarm clock on the same Wi-Fi (local protocol 3.5, read-mostly, with strict write rules), wakes the TV itself before your alarm, fades the strip up and plays a morning video from a YouTube channel you choose; an evening wind-down dims everything.

## How it is built

- `casa-lobo/assets/index.html` is the whole interface: plain HTML, CSS and JavaScript in a full-screen WebView. Later files wrap functions of earlier ones on purpose, in this order: `taste.js`, `party.js`, `player.js`, `games2.js`, `house.js`.
- The page is served to the WebView from the app's own assets under `https://home.casalobo.io/` (intercepted in `MainActivity`, never fetched from the network) so the YouTube player can embed.
- `casa-lobo/src/` is the thin Android shell: `MainActivity` (WebView and the `B` bridge), `HomeWatchService` (Home button), `WatchGuard` (self-healing), `ConfigReceiver` (adb-only settings), `WakeReceiver` and `BootReceiver` (scheduled wake-ups), `Tuya` and `TuyaCloud` (alarm clock).
- `casa-lobo/build.sh` builds the APK with the Android SDK command-line tools only. No Gradle.

## Build

You need an Android SDK with `build-tools/34.0.0` and `platforms/android-30`, and a JDK 17.

```bash
export ANDROID_SDK=/path/to/android-sdk
export CASALOBO_KS_PASS='choose-a-password'   # first build creates casa-lobo/casalobo.keystore with it
./casa-lobo/build.sh
```

Keep the keystore: an update signed with a different key will not install over the old app. Variables can also live in `secrets/build.env` (ignored by git).

## Install on the TV

1. On the TV: Settings, My Fire TV, Developer options, turn on ADB debugging. Note the TV's IP address (Settings, My Fire TV, About, Network).
2. From your computer:

```bash
export TV=192.168.1.40:5555
adb connect $TV
adb -s $TV install -r casa-lobo/casa-lobo.apk
adb -s $TV shell pm grant io.casalobo.home android.permission.WRITE_SECURE_SETTINGS
adb -s $TV shell settings put secure enabled_accessibility_services io.casalobo.home/io.casalobo.home.HomeWatchService
adb -s $TV shell settings put secure accessibility_enabled 1
adb -s $TV shell am start -n io.casalobo.home/.MainActivity
```

3. For the LED strip, once after a fresh install: `adb -s $TV shell pm grant io.casalobo.home android.permission.ACCESS_FINE_LOCATION`.

Never `am force-stop io.casalobo.home`: it switches the Home-button service off (the two `settings put` lines above bring it back, and `WatchGuard` does it for you within five minutes).

## Configure

1. Create a bot with @BotFather and get your numeric Telegram user id (for example from @userinfobot).
2. `mkdir secrets && cp config.example.json secrets/config.json` and fill in what you want. Every key is optional except `tg`:
   - `tg.token`, `tg.owner`, `tg.bot`: the bot and the only person it obeys.
   - `tmdbKey`: "What to watch" (free TMDB API key).
   - `ytKey`: YouTube Data API key, for playing songs by name and the morning video.
   - `llmKey`: an Anthropic API key for the sentences the rules miss. Put a monthly spend limit on it.
   - `morning.channel`: a YouTube channel id (`UC...`) for the morning video (its newest upload on Fridays, an older one other days, 15 to 70 minutes long); `morning.match` is an optional title filter (a regular expression).
   - `gemKey`: a Google Gemini key for voice-note transcription and generated pictures (`gemModel`, `gemImg`; `gemMax` caps pictures per day, default 30). Put a spend cap on the Google project too.
   - `tuya`: only if you have a Tuya alarm clock (protocol 3.5); leave `write` false unless you have read `Tuya.java`.
   - Anything in the `CFG` block at the top of `index.html` (apps order, hidden apps, feeds, wallpaper searches, cities) can be overridden here too.
3. `TV=192.168.1.40:5555 ./push-config.sh` sends it to the TV and reloads the home screen. The `set-*-key.sh` scripts read a key from the clipboard, store it in `secrets/config.json` without printing it, and push.

## Test without a TV

Serve the repo folder on localhost and open `casa-lobo/assets/index.html` in a desktop browser. A mock bridge stands in for Android: it reads `secrets/config.json`, never polls Telegram, and collects the bot's replies in `window.SAID`.

## Known limits

- HDMI input switching is guarded by Amazon permissions a third-party app cannot get; use the remote's input button.
- DRM apps (Netflix and others) show black in screenshots and screen recordings.
- Deep links into Netflix, HBO Max and Disney+ were not verified.
- The app uses around 190 MB, which is what makes Fire OS kill it now and then (hence `WatchGuard`).

## License

MIT. See `LICENSE`.
