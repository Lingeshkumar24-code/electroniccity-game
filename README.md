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

## Iru Vaanam Oru Idhayam · இரு வானம் ஒரு இதயம்

[Open the Tamil game](https://electroniccity-game.vercel.app/#tamil) and select **Enter the story**. This replaces the earlier Tamil short. Lingesh has no mandatory spoken lines. Listen, type your own answer in Tamil or English, or use Mic on a supported browser over HTTPS. Tamil recognition shows interim results for review. Press Send when ready. Your browser may send voice data to its speech service. Typing interrupts the current line. Continue or the right arrow moves on without a reply.

**Chapters** revisits a scene with the same relationship history. **Journal** shows personal goals and recent conversations. Its reset button clears the local Tamil story after confirmation. This save uses the iru-v1 key, separate from the Kannada story. **World** starts a conversation or puts you at one of 16 connected stops. Walk with W/S, turn with A/D or drag, hold Shift to run, E to talk and V to change camera. Touch controls are on screen. Try talking to an acquaintance and following their request. Return to the story at any time. Chapter 14 offers five possible paths. Romantic choices depend on trust and boundaries. The world stays open after chapter 15.

The browser version uses Three.js with articulated models, facial morph targets, procedural walking and recorded speech amplitude for jaw motion. It uses synthesized Tamil dialogue and an original festival instrumental. Scenes combine 3D props with six photographic backdrops. Exploration uses a simplified 3D map and scheduled characters. Some supporting roles share facial assets. This is a browser prototype. UE5, full performance capture, phoneme-level animation and human voice acting are outside this build.

### Replies and optional server

The default local engine recognizes a limited set of Tamil and English phrases, retrieves memories by keyword and uses authored responses. The local game does not require an API token. Saves remain in the current browser profile. No microphone is required. Game files and dialogue clips are embedded in the offline build.

The optional FastAPI application in api/dialogue.py runs a LangGraph pipeline for each speaker. It retrieves memories, requests a constrained Tamil response and stores the turn if storage is configured. For a private server, install requirements.txt with Python 3.12, set OPENROUTER_API_KEY and a long private DIALOGUE_TOKEN, and optionally set OPENROUTER_MODEL. Keep secrets out of client bundles. On Vercel the site calls /api/dialogue over HTTPS. For standalone WebSockets install uvicorn[standard], run `uvicorn api.dialogue:app --host 127.0.0.1 --port 8000` from the repository root and build the client with VITE_DIALOGUE_WS pointing to the server’s /ws URL. Use WSS for an HTTPS page. Do not publish a shared token. Use a private deployment with access controls and provider spending limits.

When the service is enabled, paste the access token in Journal for that session. The client sends the current line, its story context, emotional state and up to three memories. Cloud text uses an installed Tamil speech synthesis voice if available, otherwise captions. A timeout, rejected output or missing provider falls back to bundled audio. WebSocket service requires a separate persistent host.

To enable server memory, apply db/memory.sql in PostgreSQL with pgvector installed and set DATABASE_URL only on the server. The table scopes turns by random player UUID and character. Similarity uses hashed character trigrams, which measure lexical overlap. The database can retain messages after local reset. Delete server rows separately when required. The UUID is a private save identifier. Before public multi-user use add account authentication, retention rules and rate limits.

Run `npm test` for the browser checks. Run `PYTHONPATH=. python tests/dialogue.py` with requirements installed for HTTP and WebSocket checks with a simulated provider. No live model, microphone or database is needed for those checks.
