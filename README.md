# Helios Racing · Mumbai Street GP

**Play online → [https://helios-racing.onrender.com/](https://helios-racing.onrender.com/)**

Race through Gully Market and along the Mumbai waterfront solo or with up to eight drivers online. Open the link on a computer. Each driver can use a keyboard and mouse or steer with their phone. No download or sign-in required.

**Race with friends**

1. **Host** — Choose **Room Race → Create Room**. Share the five-character code or select **Copy invite link**.
2. **Join** — Open the invite link, or open the [online game](https://helios-racing.onrender.com/), choose **Room Race** and enter the code. Press **Join**, then **I Am Ready**.
3. **Start** — Once everyone is ready, the host presses **Start Race**. Players can be on different networks.

[Watch an AI race](https://iamhelios04.github.io/helios-racing/demo.html#demo) · [Download the project](https://github.com/iamHelios04/helios-racing/archive/refs/heads/main.zip)

[![Helios Racing's red number 07 car on the starting grid in front of Helios Chai Point. Open the playable game.](docs/menu.jpg)](https://helios-racing.onrender.com/)

[First lap](#your-first-lap) · [Controls](#controls) · [Car setup](#car-and-race-setup) · [Events](#all-14-events) · [Installation](#local-installation) · [Phone](#phone-steering) · [Online rooms](#online-hosting) · [LAN](#lan-multiplayer) · [Troubleshooting](#troubleshooting) · [Development](#development)

## Choose how to play

| Version | How to launch | Available controls and modes |
| --- | --- | --- |
| **Online game** | Open [Play now](https://helios-racing.onrender.com/) on a desktop with WebGL 2 | Keyboard / mouse or Phone Gyro in solo events and online rooms |
| **Keyboard demo** | Open the [keyboard demo](https://iamhelios04.github.io/helios-racing/demo.html) | Keyboard or mouse, all 14 solo events, AI demo and replays |
| **Offline** | Extract the project ZIP and double-click **Helios Racing.html** | Same solo features with no server or internet connection |
| **Local server** | Follow [local installation](#local-installation) on one computer | All solo features, phone steering, CoMote, LAN races and spectators |

The screenshot above shows the local version. Your phone acts as the wheel while your computer displays the race.

## Your first lap

1. Open the [online game](https://helios-racing.onrender.com/) and click **Solo Race**. For a single timed lap without traffic, choose **Race Setup → Race → Event → Judges Cup**, then **Apply Setup** and **Judges Cup**.
2. Hold **W** during the lights. The car holds formation on a rolling start. Take control when the red lights go out. The default gearbox shifts automatically.
3. Tap **A** and **D** to steer. Follow the arrows on the road. Green means go, amber means lift off the throttle and red means brake with **S**. Slow down before turning and accelerate as you straighten the car.
4. Press **C** once from Chase for the cockpit. Press **P** to pause a solo race, or **Esc** twice to get back to the menu.

![Chase camera showing the player car, racing line, rivals and instrument panel](docs/race.jpg)

**Prefer to watch first?** Press **T** in the menu for a three-lap AI race. Press **T** again to take the wheel in Chase view and once more to hand it back. Click the game to enable audio. Demo laps never overwrite your records.

## Controls

### Driving

| Action | Keyboard | Mouse or phone |
| --- | --- | --- |
| Accelerate | **W** or **↑** | Hold the left mouse button or **GAS** |
| Brake | **S** or **↓** | Hold the right mouse button or **BRAKE** |
| Steer | **A / D** or **← / →** | Move left or right of screen centre while holding a mouse button, or tilt the phone or drag its steering strip |
| Open DRS | Hold **Space** or **Left Shift** with throttle | Hold the middle mouse button or **DRS** |
| Use ERS boost | Hold **E** with throttle | Hold **ERS** with **GAS** |
| Shift down / up | Tap **J / K** in manual mode | Tap **− GEAR / + GEAR** |
| Request or cancel a pit stop | **B** | Tap **PIT** |

### Race, view and sound

| Keys | What they do |
| --- | --- |
| **Enter** · **R** | Start, resume or advance from results · restart a solo run |
| **P** · **Esc** | Pause or resume solo · pause, then return to the menu. In LAN, **Esc** leaves the race |
| **T** | Watch AI from the menu or switch between AI and human control during a demo |
| **C** · **X** | Cycle cameras · hold for rear view |
| **G** · **H** | Toggle the racing line · toggle telemetry graphs |
| **V** | Enter or exit solo replay |
| **M** · **F** | Toggle sound · toggle fullscreen |
| **1 / 2 / 3** | Low / Balanced / High graphics |
| **← / →** while spectating | Follow the previous or next driver |

### Read the cockpit

![Cockpit view with the steering wheel, shift lights, gear, speed and the track ahead](docs/cockpit.jpg)

- **Top left** shows your position, lap and gap. **Top right** shows timing and sectors. Purple beats the local record, green beats your best in this race and yellow is slower.
- **Bottom left** shows the circuit map. **Bottom right** shows speed, gear, RPM, ERS charge, tyre wear and temperatures. In manual mode, tap **K** when **SHIFT ↑** appears at 13,900 RPM. Tap **J** as you slow down.
- **DRS** opens the rear wing on the dry main straight. Hold it when the indicator is ready and keep accelerating. Braking closes the wing. **ERS** uses battery charge for acceleration. Brake to recover energy.
- **Pit service** starts on the right just past the line if you requested a stop. The game limits speed to 80 km/h and handles entry, tyres, fuel, repairs and rejoining. Request the stop before crossing the line.

## Car and race setup

Open **Race Setup** on the main menu. Choose your options across the tabs, then press **Apply Setup** to save them in this browser. **Cancel** discards the edits.

| Race | Assists |
| --- | --- |
| ![Race setup with the Mumbai circuit map, Judges Cup, clear weather and sunset](docs/setup.jpg) | ![Assists showing manual gears, steering sensitivity, traction control and ABS](docs/assists.jpg) |
| Choose the event, distance, weather, light, starting tyres and start type. Some events lock settings. | Switch between automatic and manual gears. Tune steering, traction control, ABS, damage, voice, music and speed effects. |

### Customise your car

![Driver tab with the blue number 27 car, racing name, paint and helmet colours](docs/driver.jpg)

1. Choose **Driver** and enter a racing name of up to 12 characters.
2. Pick a number from **1–99**. Select **Car paint** and **Helmet** to open the colour pickers. Check the live preview before saving.
3. Under **Assists**, start with **Automatic**, steering **1**, traction control and ABS **On**. Try **0.85** if the car turns too sharply or **1.15** if you need quicker steering. Choose **Manual** for full control of all eight gears.
4. After a race, open **Records** for badges, recent results and championship standings. Records live in the current browser profile. The public site, local server and offline file can each have different saves.

### Tyres and weather

| Wet start in Chase view | Night lap from the cockpit |
| --- | --- |
| ![Rain Master with wet tyres and the DRS off warning](docs/rain.jpg) | ![Driver passing under the gateway in rain as the wheel shows the seventh gear shift cue](docs/night.jpg) |

In **Race Setup → Race**, set **Weather** to Clear, Rain or Changing. Set **Light** to Circuit, Day, Sunset, Night or Transition. For the conditions above, choose **Rain Master** and **Night**.

| Choose | When to use it |
| --- | --- |
| **Auto** | Start on Medium in clear or changing conditions and Wet in rain |
| **Soft** | A short dry run with extra grip and faster wear |
| **Medium** | A balanced dry race |
| **Hard** | Longer dry runs where wear matters |
| **Intermediate** | A damp circuit as conditions change |
| **Wet** | Heavy rain, including Rain Master |

Following a rival closely gives you a slipstream on straights and less grip in corners. Leave space before braking. Every third sustained track departure adds three seconds. With damage enabled, worn tyres can puncture and severe damage can end your race.

## All 14 events

All events use the same **3.54 km Mumbai Street GP** circuit. For a fast local competition, run **Judges Cup** with the same weather for each driver. A top-five finisher can click **YOU** on the results screen and enter three initials.

| Event | Objective |
| --- | --- |
| Quick | Race the field for 1, 2, 3, 5 or 8 laps |
| Grand Prix | Complete practice and qualifying, then race from your earned grid position |
| Time Trial | Beat your best lap against a non-colliding cyan ghost |
| Qualifying | Beat four target times in a single lap to take pole |
| Elimination | Avoid last place when a driver drops out every 35 seconds |
| Speed Challenge | Set the highest peak speed in one lap |
| Overtake Challenge | Make as many passes as possible in 90 seconds |
| Survival | Finish without contact or leaving the track |
| Championship | Collect points over eight rounds |
| Team Battle | Race four against four and score by finishing order |
| AI Showcase | Watch the race and take over with **T** |
| Practice | Learn the route alone with unlimited laps |
| Rain Master | Race in heavy rain with DRS disabled |
| Judges Cup | Set a one-lap time for the local leaderboard |

![An aerial view of the cars passing the shops and spectators at Gully Market](docs/market.jpg)

### Cameras, replay and telemetry

Press **C** to cycle through Chase, Cockpit, Halo, Nose, Helmet, Trackside, Helicopter, Director, Free and Rear. Director changes shots automatically. In Free, drag to orbit the car and scroll to zoom.

| Live telemetry · **H** | Solo replay · **V** |
| --- | --- |
| ![A car approaching the gateway with the telemetry graph visible above the minimap](docs/graphs.jpg) | ![Trackside replay with a timeline, playback speed and camera controls](docs/replay.jpg) |
| The graph tracks speed in green, acceleration and braking in orange, and cornering forces in purple. Compare two approaches to the same corner. | Review the last 20 seconds. Drag the timeline, use **Space** to pause or play, and click the speed control for 1×, ½× or ¼×. Press **V** or **Esc** to return. |

## Online hosting

The [online game](https://helios-racing.onrender.com/) runs on Render in Singapore. The [GitHub Pages home page](https://iamhelios04.github.io/helios-racing/) embeds the same game and provides a separate keyboard demo.

To host your own copy, use [Deploy on Render](https://render.com/deploy?repo=https://github.com/iamHelios04/helios-racing) to create the free Node.js Web Service defined in `render.yaml`. Render supplies the public HTTPS address and port. On another Node host with an HTTPS reverse proxy, set `HELIOS_PUBLIC_URL` to your public HTTPS origin and forward HTTP and WebSocket upgrades to the app’s `PORT`.

- **Solo.** Choose **Keys** to drive immediately. Choose **Phone Gyro** to display your controller QR. Scan it with your phone camera, open the wheel in the phone browser, tap **Enable motion**, and recenter. Start the race from the computer or the wheel.
- **Room Race.** Open **Room Race → Create Room** and share the displayed five-character code. Friends open the same hosted URL, enter the code and press **Join**. Each player chooses **Keyboard / mouse** or **Phone Gyro**. Phone players scan their own controller QR and enable motion. Once the players are ready, the host starts the race.

Render’s free service [sleeps after 15 minutes without incoming traffic](https://render.com/docs/free). Let the game load before scanning a QR. Active rooms live in server memory and expire if the service restarts.

## Local installation

Use this version for phone controls or multiplayer on your own network. Only the host needs the project files. Other racers open the host’s address in a browser.

### 1. Get the game

Install [Node.js](https://nodejs.org/) 22.12 or newer with npm and [OpenSSL](https://www.openssl.org/) 3. Check that each command is available in your terminal.

```sh
node --version
npm --version
openssl version
```

[Download the ZIP](https://github.com/iamHelios04/helios-racing/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `package.json`. If you have Git, you can clone the project instead.

```sh
git clone https://github.com/iamHelios04/helios-racing.git
cd helios-racing
```

### 2. Start the host

```sh
npm ci
npm run dev
```

The first command installs the locked dependencies. The second builds the game and creates a local certificate under `.apex/`. Wait for **Verified game page** and keep this terminal open. On later visits, run `npm run dev` or double-click **Play Helios Racing.command** on a Mac.

| Device | What to open |
| --- | --- |
| Host computer | [https://localhost:5173](https://localhost:5173/) or [https://127.0.0.1:5173](https://127.0.0.1:5173/) |
| Another computer on the same Wi-Fi | The exact **LAN** URL printed in the host terminal. Localhost on another device points to that device. |
| Phone used as a wheel | The fresh controller QR from your own racing screen. Use the correct scanner below. |

### 3. Check the network

- Put the computers and phones on one trusted private network. If macOS asks, allow Node to receive incoming connections on that network. Keep the host awake.
- The game and browser controller use **HTTPS/WSS on 5173**. CoMote uses **unencrypted HTTP/WS on 5174** for native compatibility. Keep the ports on your LAN and personal wheel codes off shared screens.
- A locally generated certificate can trigger a browser warning. Check the address against the host terminal and only proceed if you trust that host. Keep the certificate’s private key on the host. The game never asks for a password.
- Press **Ctrl+C** in the host terminal to stop the server after racing. Restarting ends active rooms. Restart after editing source files so the server rebuilds the game.

## Phone steering

Choose **one** of the following methods. Both give you a steering wheel, pedals and live dashboard. Each driver pairs to their own racing tab. The newest controller replaces the previous one for that driver.

### iPhone with Safari

![Phone controller in landscape with live fifth gear telemetry, brake on the left, steering in the middle and gas on the right](docs/phone.jpg)

1. On your computer, choose **Phone** in the menu or **Phone gyro · Safari** in the LAN lobby. Enlarge the QR if needed.
2. Scan with the iPhone **Camera** and open the page in **Safari**. Hold the phone sideways with the display facing you. If it stays portrait-locked and appears upside down, tap **Flip 180°**.
3. Tap **Enable motion**, allow access, hold the phone level and tap **Recenter**. Turn gently left and right. **Invert** reverses steering without swapping the pedals.
4. Look for **PHONE LINKED** on the computer. Hold **GAS** and turn the phone. Check that the pedal label and steering percentage respond together before starting.
5. Start the first race on your computer to enable audio. You can use **Start / Retry** on the phone for the next run. If motion is unavailable, drag **STEER** with one thumb while holding **GAS** with the other.

### CoMote v3

![CoMote WebView with gear buttons, pit request, ERS, DRS and the touch steering strip](docs/comote.jpg)

1. Choose **CoMote** on the racing computer. Scan its QR with the scanner **inside CoMote v3**. The Safari and CoMote codes are different.
2. Allow local network access, start streaming and open the **WebView**. Turn the phone sideways and tap **Recenter** while holding it level.
3. Confirm **LINKED** on the wheel and **COMOTE LINKED** on the computer. Hold **GAS**, steer both ways, release the gas and test **BRAKE**.
4. Drag **TILT OR DRAG** to override tilt steering. Release the strip to return to tilt. With the WebView closed, the native A and B buttons control gas and brake.

### Tune the wheel

![Controller settings for sensitivity, deadzone, pedal swap and haptic testing](docs/wheel-settings.jpg)

Tap the **gear icon**. Start at **100% sensitivity** and a **2° deadzone**. Increase the deadzone if the car wanders when held level. Lower sensitivity if small tilts turn too sharply. **Swap pedals** changes sides.

**Race vibration** builds as the engine approaches redline under throttle, pauses briefly during a gear change, and uses separate pulses for kerbs and impacts. Try **Test haptic** on the wheel. Vibration requires browser and device support. iPhone Safari can steer and operate the pedals without these vibrations.

The orange pointer shows phone input. The wheel icon follows the car. The dashboard shows speed, gear, RPM, shift lights, battery and tyre wear. It clears after 1.5 seconds without telemetry. The phone screenshots show the browser layouts connected to a local test race.

> **If the link drops**, the race keeps running. Switch to WASD or press **P** to pause solo. During silent Wi-Fi gaps, the last input may persist for up to 350 ms with Phone Gyro or 650 ms with CoMote. The **CONTROLLER OFFLINE · WASD** message clears when input returns.

## LAN multiplayer

![LAN lobby showing driver name, team, host settings, room creation, join and spectator controls](docs/lan.jpg)

*The address in this screenshot belongs to a local test. Share the LAN address printed by your own server.*

1. **Host** — Open **LAN Race**, enter a driver name and select a team. Expand **Host settings** to choose laps, weather, standing start and team scoring. Check **Fill grid with AI** to race with computer drivers or test a room alone.
2. **Invite** — Click **Create Room** and share the five-character code, **Copy invite link** or **Show room QR**. The room invitation is separate from each driver’s private controller QR.
3. **Drivers** — Open the host’s LAN address on each computer, choose **LAN Race**, enter the code and press **Join**. Pick **Keyboard / mouse**, **Phone gyro** or **CoMote**. Check the steering dot and pedal labels, then click **I am ready**.
4. **Start** — The host presses **Start Race** once everyone is connected and ready. Up to eight drivers can race, including the host. Physics and timing run on the host. Switching tabs does not pause a LAN race.
5. **Spectators** — Enter the same code on another computer and choose **Watch live**. The director follows drivers automatically. Press **← / →** to follow a specific car.
6. **Next round** — Guests can vote for a rematch. The host returns everyone to the lobby, keeping the room points. If the host driver leaves, another active driver takes over. Keep the original server running.

The race ends when all drivers finish or retire, 60 seconds after the winner, or at the time limit, whichever comes first. The limit is ten minutes or 170 seconds per lap, whichever is longer. If the connection drops, leave the tab open for automatic recovery. Reload that same tab if needed. The server releases stale input after 400 ms and can retire a driver after 30 seconds offline.

## Music and sound

Click **▶** on the menu to play *Afterglow*, the built-in synth track. Click **＋ Add song** or drop a playable MP3 or unprotected AAC/M4A onto the menu to use your own music. Streaming links do not work. The track stays on that device. Click **×** to restore *Afterglow*.

Music pauses when racing or when the tab is hidden. The menu volume slider and **M** control the whole mix. In **Race Setup → Assists**, enable **Local radio voice** for spoken messages when supported.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No phone QR or room button | Open the [online game](https://helios-racing.onrender.com/) and select **Phone Gyro**, or follow [local installation](#local-installation) for LAN play. |
| Cannot connect to localhost | Start the launcher or run `npm run dev`. Wait for the verification message. Try IPv4 loopback on the host. Check `.apex/launch.log` if the Mac launcher failed. |
| Port is busy | On macOS or Linux, try `PORT=5180 COMOTE_PORT=5181 npm run dev`. Use the new addresses printed in the terminal. |
| QR will not load | Check that both devices use the same network. Guest Wi-Fi can block local devices. Try a private hotspot. Restart the server after changing networks and scan a new code. |
| Wrong network address | Set `HELIOS_HOST` to the host’s current LAN IPv4 address before launching. Check VPN routing if the server picked a different interface. |
| Local certificate warning | Verify the host, clock, port and Wi-Fi address. Reopen the current address directly in Safari. If you cannot verify the host, play the solo version. |
| **CHECK MAC QR** or **REPLACED** | Close old controller tabs, choose the correct mode and scan a fresh wheel QR from your own game tab. Reopen WebView for CoMote. |
| **Drag to steer · check streaming** | Touch steering is available. Start the native CoMote stream for tilt, then recenter. In Safari, tap **Enable motion** and allow the request. |
| **HTTPS** instead of **WSS** | The game has fallen back to HTTP requests over TLS. Leave the tab open while it retries WebSocket. |
| Blank scene or low frame rate | Check WebGL 2 support. Open the game URL or **Helios Racing.html**. The source **index.html** needs the build step. Try **1**, close GPU-heavy tabs or reduce the window size. |
| No sound | Click inside the game on the computer, raise the menu volume and press **M**. Starting from the phone alone may leave browser audio suspended. |

## Development

The client uses Three.js and Vite. A Node.js server hosts the built pages, relays wheel input and runs multiplayer races. Solo physics advances at 120 Hz. Models, sounds and scenery run locally after setup.

| Area | Start here |
| --- | --- |
| Driving, gears, tyres and pit service | [Car](src/car.js) · [Strategy](src/strategy.js) |
| Circuit, buildings and waterfront | [Route](src/circuits.js) · [Track](src/track.js) · [Mumbai](src/mumbai.js) · [Waterfront](src/waterfront.js) |
| Events, AI and scores | [Race](src/race.js) · [Season](src/season.js) · [Garage](src/garage.js) |
| Rendering and replay | [View](src/view.js) · [Cameras](src/director.js) · [Instrumentation](src/ui.js) |
| Input and phone steering | [Controls](src/input.js) · [Phone](src/controller.js) · [CoMote](comote.mjs) · [Dashboard](src/pad.js) |
| Hosting and multiplayer | [Server](server.mjs) · [Relay](relay.mjs) · [Rooms](rooms.mjs) · [LAN client](src/lan.js) |

### Test and build

Run these commands from the project root after `npm ci`. Use a separate checkout during live races because tests and builds can rewrite `dist/`.

| Command | Result |
| --- | --- |
| `npm test` | Runs the race, rendering, network, controller and audio tests |
| `node scripts/grid-check.mjs` | Tests eight drivers, dashboards, a spectator and reconnection on loopback ports 5296 and 5297 |
| `node scripts/render-check.mjs 2` | Counts draw calls, triangles and geometry buffers at Balanced quality. Use 1 or 3 for the other presets. This does not measure GPU frame rate. |
| `npm run build` | Builds the server pages under `dist/` |
| `npm run standalone` | Refreshes the offline **Helios Racing.html** file |
| `node scripts/build-solo.mjs` | Creates the static browser demo and `build-day/Helios-Racing-Solo.zip` |

### Refresh GitHub Pages

Run the following commands from the project root on macOS or Linux to refresh the keyboard demo. Test the generated page, then commit `docs/demo.html`. GitHub Pages serves `/docs` on the `main` branch. Keep local certificates, keys, runtime logs and controller codes out of the repository.

```sh
node scripts/build-solo.mjs
cp build-day/helios-racing/dist/index.html docs/demo.html
```
