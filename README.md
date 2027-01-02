# Monsoon Drive

A single-player Three.js browser game inspired by Electronic City, Bengaluru. Story mode follows six scenes from a chance meeting through a breakup and a reunion. Choices and the last conversation determine one of three epilogues. Free roam starts outside the metro with access to the same road network.

## Run

Use Node.js 22.12 or newer with npm. Run `npm ci`, then `npm run dev`. Open the local address Vite prints. A browser with WebGL 2 and hardware acceleration is recommended.

- `npm run build` creates the static site in `dist/` with relative asset paths.
- `npm run preview` serves the built site locally.
- `npm run offline` builds `offline/Monsoon-Drive.html` with the scripts, art, textures and fonts embedded. Open the file in a WebGL 2 browser. Some browsers disable saves for local files.

## Play

Use WASD or the arrows to move. Drag to look around, hold Shift to run, and press E to talk or get into the silver car. Press F near the green and yellow auto to drive it. Use G near your motorcycle, T to take a nearby traffic vehicle, or the Metro button at Electronic City station to operate the train. Road vehicles use Space to brake, H to honk and E to exit. Press V for a close-up of the protagonist. M opens the city map with six fast-travel stops. R cycles weather. Escape pauses or closes a panel. Use 1 and 2 or click to choose dialogue. On phones, use the on-screen stick, action and sprint buttons, and tap the mini-map for travel.

The blue point marks your car and the green point marks your auto. Press B at Infosys or Alliance University to enter on foot. You can also jump directly inside from the map. Use E at the gold seat to start a shift or class and B to leave the room. Each activity has three questions. Your best score is saved locally.

In dialogue, use E to continue and the speaker button to hear a line again. Kannada speech includes the protagonist’s own answers, the other characters’ lines and the office and classroom exercises. English captions accompany the Kannada text. Voice and effects volume follow the Settings menu.

The yellow pin marks the current chapter. Progress saves at chapter boundaries in local storage if available. Sound begins when you start a mode. Change the volume or mute it in Settings. Performance mode reduces drawing distance and disables shadow maps and mirror reflections. Automatic weather changes every 70 seconds of play.

## Scope and assets

The streets and distances are compressed and fictionalized. Infosys and Alliance University have fictional, explorable interiors. The other landmarks are exterior sets. The game does not use Google imagery or live map data. Characters, traffic, and buildings use procedural meshes. Ananya, Karthik, Nisha and the events are fictional. The hero's appearance and the generated cover and character artwork are based on supplied reference photos. Raw photos are excluded.

The sky and road use Poly Haven's CC0 [Sunset Fairway](https://polyhaven.com/a/sunset_fairway) and [Asphalt 02](https://polyhaven.com/a/asphalt_02). Building textures and portraits are generated artwork. Audio uses locally bundled sound effects generated with Sound. Web Audio layers road traffic, rain, thunder, train movement, engine and tyre noise with speed, distance and direction cues. Footfalls follow the walking and running animations. Arms and ears use the CC0 MakeHuman base mesh. Finger shapes, wrist rotation and a two-bone reaching solver handle grips and contact in the cinematic scenes. The animated 3D heads use facial landmarks measured with MediaPipe on the generated portraits, a custom triangulated surface and morph targets for blinking and speech. Mouth motion follows the audio envelope.

Kannada dialogue uses two synthetic voices from SYSPIN, [KannadaMale](https://huggingface.co/SYSPIN/tts_vits_coquiai_KannadaMale) and [KannadaFemale](https://huggingface.co/SYSPIN/tts_vits_coquiai_KannadaFemale), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lines were rendered locally and adjusted for pace, pitch, silence, encoding and loudness. The voices do not imitate the player. The shipped game uses pre-rendered clips without microphone access or a speech service. See THIRD-PARTY.txt for the notices.

## Browser checks

Run `npm test` with Chromium installed. Set `CHROMIUM_PATH` if the executable is outside `/usr/bin/chromium`. The test runs the self-contained HTML in Chromium, blocks external requests, drives both vehicles, changes weather, checks speech playback and replay, completes a story route, switches modes and finishes both interior activities. Set GAME_URL to test a deployed version instead.

## Meendum Mudhal Murai · மீண்டும் முதல் முறை

[Open the film](https://electroniccity-game.vercel.app/#again) and select **Watch film** before choosing a language. The old #tamil link also opens this title. The regular [Monsoon Drive](https://electroniccity-game.vercel.app/) start screen still offers the Kannada driving story and Free Roam.

Leo and his friends change the past, then discover what it costs Kayal. The story has 17 scenes, 82 lines, four dubbed tracks and three original instrumental cues. Choose English, Kannada, Tamil, Hindi or Original mix. The mix gives Leo and Arjun Kannada lines and Kayal and Bijili Tamil lines. The optional second caption line is in English. The controls use English.

- [Play story](https://electroniccity-game.vercel.app/#journey) follows a gold route on the map. Tap the radar or press M for the map and optional fast travel. Use Vehicles or G to choose a motorcycle, sedan, auto, nearby traffic vehicle or railway shuttle. The train runs on a fixed track. Pull back to reverse.
- Tap Enter scene or press E within six metres of the marker. Follow the story through both playable bike rides and the 2050 encounter. The map campaign and film have separate local saves.
- In Watch film, leave Interactive mode off to watch continuously. Use Space to pause or resume and the arrow keys to step between lines. Move the mouse or tap the scene to bring back the controls.
- Enable Interactive mode for optional stops along the way. Use the gold action, or Play to continue. World also offers exploration, motorcycle rides and the 2050 drone encounter. Tap drones before the shield runs out.
- In the world, use WASD, Shift to run, F to ride or dismount, V to switch camera and drag to turn. Touch controls are also available. Story returns to the current line. A browser-local checkpoint lets you resume an unfinished film.
- Adaptive rendering is the default. The 4K option fits the render buffer within 3840 × 2160 or the portrait equivalent, preserving aspect ratio. Texture and backdrop resolutions are lower. This setting can slow down phones and integrated graphics.
- Three.js renders articulated characters, props, lighting and a small explorable city. The cinematic camera uses illustrated background plates. Mouth movement estimates speech energy and vowel shape. Speech uses synthetic voices, so delivery and name pronunciation vary. All dialogue is scripted. No server-side dialogue service or microphone is required.

After npm run offline, use CONTINUOUS=1 node tests/cinema.mjs to check the complete Tamil audio sequence in real time. UHD=1 node tests/cinema.mjs adds a 16∶9 drawing-buffer check to the interaction tests. Set GAME_URL to a deployment with a trailing slash to run against that build.

See THIRD-PARTY.txt for asset credits and voice model dataset terms, including noncommercial terms for the Hindi training data. Check rights before commercial reuse.

## Ride with Kayal

[Choose a ride and voice track](https://electroniccity-game.vercel.app/#ride). In Free Roam, get off your vehicle and select Ride with Kayal. Pause the ride and select Free Roam to return to the city. Both rides are also available from the film's World menu or the gold action in scenes 7 and 13. Continuous playback remains uninterrupted.

- Choose the lake (1.85 km) or the temple (2.40 km). The roads are fictional, with assisted bends, lane steering and traffic. The conversations follow distance. Each route has eight extra lines in all four languages. Kayal's voice uses a soft breath effect.
- On touchscreens, turn the phone sideways. Drag the left stick to steer and hold the double arrow to accelerate. The smaller pedal brakes. The driving view rotates inside the page if orientation lock is unavailable. The original city and film exploration modes also have a joystick and pedals.
- Use WASD or the arrow keys on desktop, Space to brake, P or Escape to pause and C for Cruise. Cruise follows the road and steers around slower traffic. Any manual input takes over. The pause menu also lets you skip to the next scene.
- Run node tests/motion.mjs to simulate both routes. After npm run offline, run CITY=1 node tests/ride.mjs to include touch controls in the original city.

## The Fourth Bell

[Enter the house](https://electroniccity-game.vercel.app/#escape). Recover the foyer key, collect both library pages, restore the cellar breakers and light the west wing candles in order. Ring each bell to save the next level. A capture restarts the current level on retry.

Move with WASD or the stick. Turn by dragging or with the left and right arrows. Follow the gold marks, interact with E or the on-screen button and use Space or Flash to stun the keeper. The keeper is an animated billboard in a first-person 3D environment. The game includes lightning flashes and sudden sounds.

After building the offline file, run `node tests/adventure.mjs` for map, vehicle and Free Roam checks. Run `npm run test:escape` for a real-time browser chase and accelerated keyboard runs through all four levels. The accelerated run skips rendering. Browser tests use Chromium and support CHROMIUM_PATH.

## Graphics

Choose **Settings → Graphics** from the main menu. Performance bypasses the depth composite. Balanced adds screen-space ambient occlusion, depth-based dialogue focus, colour grading and a six-sample approximation of moving low fog. High adds a 1K HDR sky for city and mission lighting, HDR reflections for the bike ride, and a local planar reflection of the wet ride. The city mirror also runs on Balanced in the rain. The motorcycle routes retain their illustrated skyline. On software WebGL, Balanced falls back to Performance.

The Electronic City asphalt uses a tessellated plane with displacement, bump, occlusion and roughness maps. Mission streets use bump, occlusion and roughness. Vehicle bodywork uses clearcoat. The rides include particle spray driven by speed. Higher settings and 4K rendering can be demanding on phones. Run `GAME_URL=http://127.0.0.1:4173/ node tests/graphics.mjs` with the preview running to check the High path. Use SHOTS to save test frames.

## Desktop, touch and local saves

On computers, use WASD or the arrow keys. Shift runs, Space brakes and J operates the metro near the station. In the mapped story, use F to mount or dismount, G for vehicles, M for the map, V for the camera, X to sit and E to enter a scene. On dedicated rides, C toggles cruise and P pauses. In the house, use WASD to move, left and right arrows or drag to look, E to interact and Space to flash. Joysticks and pedals appear on primary touch devices.

Open **Settings → Local player** from the main menu for ten slots in the current browser. Player 1 keeps earlier checkpoints. The progress panel shows mission totals and best scores. The game tracks completed chapters, bells and rides separately from the current checkpoint, so replaying keeps previously earned credit. A ride counts when the bike arrives. Starting a different browser profile, device or site origin gives a fresh set of slots. Clearing site data removes saves. Players sharing a browser can switch to any slot. Sound and graphics settings apply to the browser. Blocked storage falls back to temporary memory.

The film renderer draws background plates on demand, shares vertices and batches scenery by area. Adaptive mode temporarily reduces internal resolution under sustained load while keeping the same animation and material effects. Selecting 4K keeps the original fixed resolution.

Run `node tests/progress.mjs` for save compatibility checks. With the preview server running at 127.0.0.1 on port 4173, run `node tests/players.mjs` to test desktop keyboard movement, a mission, switching slots, browser reload and ten isolated browser contexts. Set LOGIC_ONLY=1 to skip GPU draw calls in players and adventure tests.
