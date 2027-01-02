# Monsoon Drive

A single-player Three.js browser game inspired by Electronic City, Bengaluru. Story mode follows six scenes from a chance meeting through a breakup and a reunion. Choices and the last conversation determine one of three epilogues. Free roam starts outside the metro with access to the same road network.

## Run

Use Node.js 22.12 or newer with npm. Run `npm ci`, then `npm run dev`. Open the local address Vite prints. A browser with WebGL 2 and hardware acceleration is recommended.

- `npm run build` creates the static site in `dist/` with relative asset paths.
- `npm run preview` serves the built site locally.
- `npm run offline` builds `offline/Monsoon-Drive.html` with the scripts, art, textures and fonts embedded. Open the file in a WebGL 2 browser. Some browsers disable saves for local files.

## Play

Use WASD or the arrows to move. Drag to look around, hold Shift to run, and press E to talk or get into the silver car. Press F near the green and yellow auto to drive it. Both vehicles use Space to brake, H to honk and E to exit. Press V for a close-up of the protagonist. M opens the city map with six fast-travel stops. R cycles weather. Escape pauses or closes a panel. Use 1 and 2 or click to choose dialogue. On phones, use the on-screen stick, action and sprint buttons, and tap the mini-map for travel.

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

[Open the film](https://electroniccity-game.vercel.app/#again) and choose a language. The old #tamil link also opens this title. The regular [Monsoon Drive](https://electroniccity-game.vercel.app/) start screen still offers the Kannada driving story and Free Roam.

Leo and his friends change the past, then discover what it costs Kayal. The story has 17 scenes, 82 lines, four dubbed tracks and three original instrumental cues. Choose English, Kannada, Tamil, Hindi or Original mix. The mix gives Leo and Arjun Kannada lines and Kayal and Bijili Tamil lines. The optional second caption line is in English. The controls use English.

- Leave Interactive mode off to watch continuously. Use Space to pause or resume and the arrow keys to step between lines. Move the mouse or tap the scene to bring back the controls.
- Enable Interactive mode for optional stops along the way. Use the gold action, or Play to continue. World also offers exploration, motorcycle rides and the 2050 drone encounter. Tap drones before the shield runs out.
- In the world, use WASD, Shift to run, F to ride or dismount, V to switch camera and drag to turn. Touch controls are also available. Story returns to the current line. A browser-local checkpoint lets you resume an unfinished film.
- Adaptive rendering is the default. The 4K option fits the render buffer within 3840 × 2160 or the portrait equivalent, preserving aspect ratio. Texture and backdrop resolutions are lower. This setting can slow down phones and integrated graphics.
- Three.js renders articulated characters, props, lighting and a small explorable city. The cinematic camera uses illustrated background plates. Mouth movement estimates speech energy and vowel shape. Speech uses synthetic voices, so delivery and name pronunciation vary. All dialogue is scripted. No server-side dialogue service or microphone is required.

After npm run offline, use CONTINUOUS=1 node tests/cinema.mjs to check the complete Tamil audio sequence in real time. UHD=1 node tests/cinema.mjs adds a 16∶9 drawing-buffer check to the interaction tests. Set GAME_URL to a deployment with a trailing slash to run against that build.

See THIRD-PARTY.txt for asset credits and voice model dataset terms, including noncommercial terms for the Hindi training data. Check rights before commercial reuse.

## Ride with Kayal

[Choose a ride and voice track](https://electroniccity-game.vercel.app/#ride). The same rides are available from the film's World menu or the gold action in scenes 7 and 13. Continuous playback remains uninterrupted.

- Choose the lake (1.85 km) or the temple (2.40 km). The roads are fictional, with assisted bends, lane steering and traffic. The conversations follow distance. Each route has eight extra lines in all four languages. Kayal's voice uses a soft breath effect.
- On touchscreens, turn the phone sideways. Drag the left stick to steer and hold the double arrow to accelerate. The smaller pedal brakes. The driving view rotates inside the page if orientation lock is unavailable. The original city and film exploration modes also have a joystick and pedals.
- Use WASD or the arrow keys on desktop, Space to brake, P or Escape to pause and C for Cruise. Cruise follows the road and steers around slower traffic. Any manual input takes over. The pause menu also lets you skip to the next scene.
- Run node tests/motion.mjs to simulate both routes. After npm run offline, run CITY=1 node tests/ride.mjs to include touch controls in the original city.
