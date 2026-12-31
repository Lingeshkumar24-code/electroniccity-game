# Monsoon Drive

A single-player Three.js browser game inspired by Electronic City, Bengaluru. Story mode follows six scenes from a chance meeting through a breakup and a reunion. Choices and the last conversation determine one of three epilogues. Free roam starts outside the metro with access to the same road network.

## Run

Use Node.js 22.12 or newer with npm. Run `npm ci`, then `npm run dev`. Open the local address Vite prints. A browser with WebGL 2 and hardware acceleration is recommended.

- `npm run build` creates the static site in `dist/` with relative asset paths.
- `npm run preview` serves the built site locally.
- `npm run offline` builds `offline/Monsoon-Drive.html` with the scripts, art, textures and fonts embedded. Open the file in a WebGL 2 browser. Some browsers disable saves for local files.

## Play

Use WASD or the arrows to move. Drag to look around, hold Shift to run, and press E to talk or get into the silver car. Use Space to brake and H to honk. M opens the city map with six fast-travel stops. R cycles weather. Escape pauses or closes a panel. Use 1 and 2 or click to choose dialogue. On phones, use the on-screen stick, action and sprint buttons, and tap the mini-map for travel.

The blue point marks your car. The yellow pin marks the current chapter. Progress saves at chapter boundaries in local storage if available. Sound begins when you start a mode. Change the volume or mute it in Settings. Performance mode reduces drawing distance and disables shadow maps and mirror reflections. Automatic weather changes every 70 seconds of play.

## Scope and assets

The streets and distances are compressed and fictionalized. Buildings are exterior sets. The game does not use Google imagery or live map data. Characters, traffic, and buildings use procedural meshes. Ananya, Karthik, Nisha and the events are fictional. The hero's appearance and the generated cover and character artwork are based on supplied reference photos. Raw photos are excluded.

The sky and road use Poly Haven's CC0 [Sunset Fairway](https://polyhaven.com/a/sunset_fairway) and [Asphalt 02](https://polyhaven.com/a/asphalt_02). Building textures and portraits are generated artwork. Audio uses locally bundled sound effects generated with Sound. Web Audio layers road traffic, rain, thunder, train movement, engine and tyre noise with speed, distance and direction cues. Footfalls follow the walking and running animations. Dialogue is displayed as text. See THIRD-PARTY.txt for runtime software and font notices.

## Browser checks

Run `npm test` with Chromium installed. Set `CHROMIUM_PATH` if the executable is outside `/usr/bin/chromium`. The test runs the self-contained HTML in Chromium, blocks external requests, drives the car, changes weather, completes a story route and switches modes.
