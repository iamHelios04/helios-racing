# Helios Racing

[Play Mumbai Street GP](https://iamhelios04.github.io/helios-racing/) · [Watch an AI race](https://iamhelios04.github.io/helios-racing/#demo)

Race through Mumbai’s markets and along the seafront in a 3D open-wheel racing game. On a desktop browser, press **Enter** to start, drive with **WASD** or the arrow keys, and press **C** for cockpit view. Press **T** to take over from the AI.

The public demo supports solo racing with a keyboard or mouse. Run the local server for phone steering, CoMote, and LAN races with up to eight drivers.

![Cockpit view of the Mumbai Street GP](docs/cockpit.jpg)

All 14 solo events and LAN races run on **Mumbai Street GP**, an original 3.54 km street circuit. The sunset route leaves the market grid, follows the seafront past the cable bridge, goes under a stone gateway and crosses beneath the moving local trains. Watch for Helios Chai Point and Pit Stop Vada Pav at the start. The shops, parked autos and spectators stay behind the barriers.

Driver settings carry over. Mumbai uses separate lap records, ghosts, race history and championship standings so older courses cannot affect results here. All models, textures, sounds, signs, the QR code and the controller run locally. No account, external asset host or internet connection is needed during play.

## Start the local server

Install Node 22.12 or newer and OpenSSL 3. From the project folder, run the following commands. Keep the terminal open while playing.

```sh
npm ci
npm run dev
```

Wait for **Verified game page** in Terminal. Open **https://localhost:5173** in Safari, or **https://127.0.0.1:5173** if localhost fails. Use the laptop URL printed by Terminal if you changed the port. Keep Terminal open and use Control-C to stop the game server.

On a Mac with dependencies installed, double-click **Play Helios Racing.command** to start the server and open Safari. The launcher and dev command use Vite to bundle both pages, then serve only the built files over HTTPS. Restart the command after editing source files.

**Emergency demo** — Open **Helios Racing.html** in Safari directly for the keyboard and mouse game. This file contains the entire game and needs no server. Phone pairing requires the server. Safari may store file-based records separately from HTTPS records.

## Home music

Press **▶** in the upper right to hear **Afterglow**, an original synth loop. To use your own copy of **Lose My Mind** from *F1 The Movie*, click **＋ Add song** or drop a playable audio file on the menu. MP3 and unprotected AAC/M4A are good choices. A streaming link or subscription download will not work. Press **▶** if Safari asks for a click. Music pauses when the race starts or the tab is hidden. The volume slider and **M** control the entire mix.

Safari keeps one song in local browser storage when available. Return to the same address and browser profile to use it again. Private windows and the emergency HTML file may only keep the track for the current session. **×** clears the saved song and restores Afterglow. Audio stays on the device that selected it.

## Watch an AI test race

Choose **Watch AI** or press **T** at the main menu. The [direct demo link](https://localhost:5173/?watch=1#demo) starts a three-lap race automatically. Click the track once to enable sound in Safari. Press **T** during the demo to take over or give control back to the AI, **C** to cycle cameras, **P** to pause, or **R** to restart the demo. Press **Esc** twice during the race to return to the main menu. Demo laps never change your saved times, ghost or leaderboard.

## Hackathon demo

1. Press **2** for Balanced or **3** for High. Open **Race Setup**, choose **Sunset** or **Night** and set the weather. **Driver** lets you preview car colour, racing number and helmet. **Assists** includes manual gears, ABS, traction control, steering gain, local speech and menu music. Press **Apply Setup**.
2. Press **T** to show the AI race with automatic camera cuts. Use **C** for camera, **X** for rear view, **H** for live speed and G-force graphs. Press **T** again to take over. **V** opens a replay of the last 20 seconds of solo driving. Scrub, change speed, press **C** to change cameras and press **Esc** to return. Free camera orbits by dragging and zooms with the scroll wheel.
3. Choose **Judges Cup** for one timed lap per person. Enter initials on the results screen. The best five times are saved on this Mac per event, circuit, weather, distance and start type. **Records** shows driver badges, recent races and championship standings.
4. Choose **LAN Race** to host or spectate. One host can race alone against seven AI drivers by selecting **Host settings → Fill grid with AI**.

### Driving strategy

Hold **E** for ERS and brake to recover charge. Follow a rival closely for slipstream and allow extra braking space in dirty air. **Space** opens DRS on the main straight in dry conditions. **B** requests or cancels a pit stop. The car automatically enters on the right just after the start line, limits speed to 80 km/h, takes tyres and fuel, repairs damage and rejoins. Select your starting compound in setup. The crew picks a replacement based on weather. Each third sustained track departure adds three seconds. Damage mode adds wear-related punctures, reduced engine power, a safety car speed limit after serious contact and retirement at full damage. These are simplified driving models.

**Grand Prix** runs one practice lap, one qualifying lap against time targets and a race. Advance using the results button. **Championship** awards points over eight rounds on Mumbai Street GP. **Team Battle** uses two four-car teams. **Elimination** retires the last driver every 35 seconds. **Survival** ends on a collision or leaving the track. **Overtake Challenge** counts passes in 90 seconds. **Speed Challenge** uses peak speed. **Time Trial** runs one clear lap. **Practice** runs continuously. **Rain Master** forces rain. **AI Showcase** runs the demonstration. Solo demos never save times.

## LAN racing for 2–8 people

1. Run **one** server on the host Mac. Everyone uses the same Wi-Fi. Each racer opens the LAN address printed by Terminal on their own computer. Keep the host Terminal running.
2. Choose **LAN Race** and a driver name. The first driver selects **Create Room** and shares the five-character room code. Other drivers type it under **Join**. Alternatively, use **Copy invite link** so guests open the lobby with the code filled in. A room holds eight people including the host.
3. Each driver chooses **Keyboard / mouse**, **Phone gyro** or **CoMote**. A phone is optional. Scan only the personal QR on your racing screen. Use the steering dot and pedal labels to check inputs. The keyboard remains available.
4. Guests press **I am ready**. The host clicks **Start Race**. The host can choose weather, laps, team scoring, standing starts and AI fill before creating the room. Use **Show room QR** to share an invitation. Each wheel QR is separate. Enter the room code and select **Watch live** on an additional computer for the spectator view. The director changes drivers automatically until you press Left or Right to choose one. Guest rematch votes are advisory. The host returns to the lobby for the next round. Points persist within the room. The server runs physics and timing. LAN races keep running if a player switches tabs. Press Esc to leave. The most recently connected active driver takes over if the host leaves.

The grid and race HUD show the current transport and round-trip delay. **WSS** is the usual connection. **HTTPS** appears during automatic fallback. If Wi-Fi drops, leave the tab open. A reload in the same tab can restore the driver while the server still has the slot. After about 30 seconds offline a driver can be retired. The host Mac must stay awake and the server must stay open. Restarting the server clears all rooms.
5. Reload the same racing tab to rejoin after a connection loss. The server releases stale input after 400 ms. After 30 seconds without updates a driver retires. The race ends when everyone finishes, 60 seconds after the winner, or after ten minutes. The host can return everyone to the lobby for another race.

## Phone dashboard

Gear, numeric RPM, shift lights, speed, tyre wear and ERS update during racing over WebSocket. The orange indicator shows phone input and the wheel icon follows the car. The display resets after 1.5 seconds without telemetry. From Chase, press **C** once to see the live wheel in the cockpit. The controls include ERS, PIT and manual gear buttons. The settings gear opens steering sensitivity, deadzone, pedal swap and haptic test. The Safari controller displays estimated round-trip delay when data is available. Wake lock, haptic feedback and offline English speech require OS support. CoMote telemetry uses a second local WebSocket from its WebView. Scan a fresh QR after upgrading. The WebView address now carries the driver key in its path so apps that strip fragments can connect.

## Native CoMote app

Choose **CoMote** on the Helios Racing menu or in the LAN lobby. Click the QR to enlarge it and use the scanner **inside CoMote v3**. Give the app local network access. Start streaming. Open the WebView and turn the phone sideways even if the CoMote app stays in portrait mode. Both phone layouts rotate inside a locked viewport. If the labels are upside down, tap **Flip 180°**. Hold the phone like a steering wheel, level with the screen facing you, and press **Recenter**. Brake is on the left, gas is on the right. **Invert** reverses steering direction without moving the pedals. The first gravity sample sets the centre. Open CoMote’s WebView for GAS, BRAKE, DRS, Invert and Recenter. With the WebView closed, native A/B buttons control gas and brake. The game also accepts laptop pedals during phone steering.

The app QR encodes a CoMote settings link. The Safari phone QR encodes a different, HTTPS address. Old QR codes and generic controller bookmarks do not select a driver. Use the current QR for your own game tab. The green linked status on the racing computer confirms incoming data. The iPhone wheel sends pedals and touch steering directly through its dashboard connection. Look for **LINKED** on the wheel and **COMOTE LINKED** on the Mac. Turn the phone and hold GAS to check the percentage and pedal indicator on the Mac menu. Slide a finger along **TILT OR DRAG** to steer without the sensor. Release the strip to return to tilt. If the phone says **CHECK MAC QR**, select CoMote in the current game tab and rescan its QR. **REPLACED** means a newer wheel took over.

For native compatibility only, CoMote uses a separate **unencrypted** HTTP and WS listener on port 5174 by default. It serves the pedal page and receives controller data. The game and Safari controller stay on HTTPS/WSS port 5173. Use a private trusted LAN, allow both ports and keep personal pairing codes private. Set COMOTE_PORT to change the native port and restart the server. If local peer traffic is blocked, switch to a private hotspot or use keyboard control.

## Pair an iPhone using Safari

1. Put both devices on the same trusted Wi-Fi. Allow Node to receive incoming connections if macOS asks.
2. Choose **Phone** or **Phone gyro** on your racing screen. Scan the new QR with Camera and open it in Safari.
3. The server generates its own certificate with OpenSSL. A trust warning is expected. Verify that the host matches your own Mac's address before continuing through the details for this site. The game never asks for a password or an account.
4. Hold the phone sideways, tap **Flip 180°** if the labels are upside down, tap **Enable motion** and allow the request. Hold the phone like a wheel with its screen angled toward you. Hold it level and tap **Recenter**. Check the orange pointer by turning gently. Tap **Invert** if needed.
5. Check for **PHONE LINKED** on the Mac. Click **Start race** on the Mac for the first race so Safari can enable audio. Hold **GAS** through the lights. Move the phone a few degrees for small corrections. Tap **BRAKE** before tight corners. Hold **DRS** with gas when the indicator turns green.
6. Between drivers, tap **Start / Retry** on the phone from the results screen or press **R** on the Mac. A top-five finisher can click the highlighted YOU field to enter three initials. Press Enter to leave that field.

The newest controller on a driver’s channel takes over that channel only. Use a private network for the demo because other people on the LAN can also open the controller. The game releases stale controls after 350 ms for Phone Gyro and 650 ms for CoMote. The longer CoMote timeout covers short Wi-Fi interruptions, so the last input may persist for up to 0.65 seconds during a silent dropout. The race keeps running. After a second the HUD shows **CONTROLLER OFFLINE · WASD**. Use the keyboard immediately or keep driving with the phone when its signal returns. Press **P** to pause a solo race yourself.

## Laptop controls

| Key or input | Action |
| --- | --- |
| Enter | Start, resume or race again |
| W / ↑ and S / ↓ | Gas and brake |
| A / ← and D / → | Steer. Tap briefly on straights |
| Mouse | Hold left for gas or right for brake. Steer by moving left or right of screen centre |
| Space / left Shift / middle mouse | Hold DRS on the start straight |
| C / X / G | Cycle ten camera modes / hold rear view / toggle racing line |
| V / H | Solo replay / telemetry graphs |
| E / B | ERS boost / request or cancel pit service |
| J / K | Downshift / upshift in manual mode |
| T | Watch AI or toggle takeover during a demo |
| P / Esc | Pause or resume / pause then return to menu |
| R | Restart immediately |
| M / F | Toggle sound / fullscreen. The menu slider controls volume |
| 1 / 2 / 3 | Low / balanced / high graphics |

## Driving and scoring

The first 3.5 seconds are a rolling start. The car holds formation until the fifth red light goes out. Follow the arrows through the corner. Green is clear, amber means lift and red means brake. Tight steering at speed scrubs the tyres. Grass and gravel slow the car, and contact costs speed. DRS opens the rear wing on the main straight, from 135 metres before the line until 226 metres after it. Brake to close it.

Purple sectors beat the local record, green beats your best in this race, yellow is slower. The cyan ghost replays the best recorded lap and cannot collide with you. The gap is an estimate based on distance and speed. Cars still racing when you finish show metres remaining. The top five total times, best lap trace and sector records stay in this browser's local storage.

## Troubleshooting

- **Safari cannot connect to localhost.** Start **Play Helios Racing.command** from Finder on the Mac. Opening a URL alone cannot start the server. If the launch fails, Terminal shows the error and saves a copy to `.apex/launch.log`. If you see `listen EPERM` in a restricted editor, use macOS Terminal or Finder. On a second device, use the LAN URL printed at launch.

- **The QR page does not load.** Use the Mac's LAN address on the phone. Check both devices are on the same network. Guest networks may isolate devices. Try a private hotspot, disconnect a VPN if it intercepts local traffic, and restart the server after switching networks. To select a specific local IPv4 address, use e.g. `HELIOS_HOST=192.168.1.25 npm run dev` with the actual Mac address.
- **Safari shows a certificate warning.** Check the Mac and phone clocks, the LAN address and the port. Open the controller directly in Safari. The certificate is renewed automatically on a changed IP or near expiry. For an existing locally trusted mkcert setup, put the leaf certificate and matching private key at `.apex/cert.pem` and `.apex/key.pem` with localhost, 127.0.0.1 and the Mac's LAN IP included. Keep all private keys on the Mac. If you cannot trust the local site at the venue, use Helios Racing.html and the laptop controls.
- **RECONNECTING or HTTPS appears.** Normal steering uses same-origin WSS at roughly 60 Hz. The controller retries and can fall back to same-origin HTTPS at up to 30 Hz. HTTPS on the phone indicates that fallback is active. If the controller says REPLACED, close any other controller tabs and reload the intended one.
- **No steering or sensor permission.** Tap Enable motion directly on the iPhone. If the sensor is unavailable, drag the centre STEER pad with one finger while holding gas with another. Recenter after changing orientation. Haptic feedback is best effort and may be silent on iOS. Keep the phone screen awake during the race.
- **No sound.** Click the game on the laptop, check the menu volume slider and press M. Starting solely from the phone may leave audio suspended until Safari receives a local gesture.
- **Low FPS.** Start at balanced quality on Intel Iris. Press 1 for a smaller render buffer. High mode adds bloom, antialiasing and higher resolution. The game remembers the preset you select. It adapts resolution during the race and can temporarily drop a level below 40 FPS. Low uses shorter scenery distances and omits 3D balcony trim. Close other GPU-heavy tabs and reduce the Safari window size if needed. The menu intentionally renders at about 30 FPS. The racing target is 60 FPS.
- **Port busy or server blocked.** Use `PORT=5180 npm run dev` if another app owns 5173. Run the server from the Mac's own Terminal if an editor sandbox blocks local listening.
- **A blank 3D view.** Use Safari with WebGL 2 available, reload, and check that the Mac has free graphics memory. Opening index.html directly skips Vite. Use Helios Racing.html for the single-file build.

## Development checks

- To refresh the GitHub Pages demo, run `node scripts/build-solo.mjs` and copy `build-day/helios-racing/dist/index.html` to `docs/index.html`. Publish the `docs` directory from the `main` branch.

- `node scripts/grid-check.mjs` runs an eight-driver, eight-dashboard and spectator integration check using loopback ports 5296 and 5297. Run with the regular server stopped. It closes both listeners when done.

- `npm test` builds both pages, tests local HTTPS and WSS with in-memory TLS sockets, simulates controller events, drives three complete laps and checks scene geometry and camera switches with a recording renderer.
- `node scripts/render-check.mjs 2` measures geometry buffer sizes, triangle counts and draw calls across 120 chase camera positions with four rivals. Use 1 or 3 to compare Low or High. This CPU-only check excludes post-processing and textures and does not measure GPU frame rate.
- `npm run build` refreshes dist. `npm run standalone` rebuilds Helios Racing.html.
- Before the demo, verify actual Safari WebGL output, iPhone sensor permission, multi-touch, sound and FPS on the target devices. Disconnect the phone once and test keyboard recovery.

Physics runs at a fixed 120 Hz in src/car.js. Track samples are shared by the renderer, AI, guide and HUD. src/race.js owns timing, AI, contacts and records. src/view.js coordinates the Three.js scene. src/audio.js synthesizes the race sounds. src/music.js plays the menu soundtrack. src/poses.js smooths motion between physics steps. server.mjs and relay.mjs serve the game and relay controls.
