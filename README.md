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

The sky and road use Poly Haven's CC0 [Sunset Fairway](https://polyhaven.com/a/sunset_fairway) and [Asphalt 02](https://polyhaven.com/a/asphalt_02). Building textures and portraits are generated artwork. Audio uses locally bundled sound effects generated with Sound. Web Audio layers road traffic, rain, thunder, train movement, engine and tyre noise with speed, distance and direction cues. Footfalls follow the walking and running animations. The animated 3D heads use facial landmarks measured with MediaPipe on the generated portraits, a custom triangulated surface and morph targets for blinking and speech. Mouth motion follows the audio envelope.

Kannada dialogue uses two synthetic voices from SYSPIN, [KannadaMale](https://huggingface.co/SYSPIN/tts_vits_coquiai_KannadaMale) and [KannadaFemale](https://huggingface.co/SYSPIN/tts_vits_coquiai_KannadaFemale), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lines were rendered locally and adjusted for pace, pitch, silence, encoding and loudness. The voices do not imitate the player. The shipped game uses pre-rendered clips without microphone access or a speech service. See THIRD-PARTY.txt for the notices.

## Browser checks

Run `npm test` with Chromium installed. Set `CHROMIUM_PATH` if the executable is outside `/usr/bin/chromium`. The test runs the self-contained HTML in Chromium, blocks external requests, drives both vehicles, changes weather, checks speech playback and replay, completes a story route, switches modes and finishes both interior activities. Set GAME_URL to test a deployed version instead.

## One Minute · ஒரு நிமிடம்

Select **Tamil Cinema** on the home screen or open [the Tamil premiere](https://electroniccity-game.vercel.app/#tamil). This standalone interactive short follows a radio producer, Iniya, her colleague Revathi and the player through six scenes in Bengaluru. It uses the game's actors in original roles and leaves the Kannada story save untouched.

Tamil dialogue plays automatically with English and Tamil subtitles. Space pauses and resumes playback. Use the arrow keys to step through lines, the scene menu to jump in time, and 1 or 2 to decide how to answer Iniya at the platform. At the end, use Other ending to watch the alternate outcome. Escape returns to the game menu.

All 45 Tamil clips were synthesized with two locally run [Piper Tamil Voices](https://huggingface.co/Jeyaram-K/piper-tamil-voices) from Jeyaram-K, with pitch and pacing variations for three roles. See THIRD-PARTY.txt for attribution. No movie footage, soundtrack or script is included.

The second part of `npm test` checks Tamil autoplay, pausing, replay, scene navigation, both endings and the original save slot. To check the published film directly, run `GAME_URL=https://electroniccity-game.vercel.app/ node tests/cinema.mjs`.
