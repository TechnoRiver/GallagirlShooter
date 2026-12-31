# Gallagirl Shooter

Pilot a cyan dragonfly over rivers, dunes and volcanic craters. Dodge diving swarms and rescue a captured dragonfly to double your firepower. Then open the **flight path editor** and design the next attack.

**Play offline** by extracting the game and opening `index.html`. Click **Start game** or press **Enter**. The game and both editors run in your browser without a server or build step.

<p align="center">
  <a href="docs/gameplay.mp4"><img src="docs/gameplay.webp" width="392" alt="Ten seconds of Gallagirl Shooter gameplay over the rainforest river, with the dragonfly dodging diving insects and firing blue pulses"></a>
  <br>
  <a href="docs/gameplay.mp4"><strong>Watch 10 seconds of gameplay with sound</strong></a> · MP4
</p>

## Play the campaign

Choose **Start sector** to jump to any of the eight landscapes. Each sector has two waves with different entrance routes, attack paths and formations. Your objective is to clear the swarm, destroy the swallowtails or survive for 30 seconds.

| Action | Keyboard | Mouse or touch |
| --- | --- | --- |
| Start or resume | Enter | Start game or Resume |
| Move | WASD or arrow keys | Drag across the playfield |
| Fire | Hold Space or Z | Hold on the playfield |
| Pause | P or Esc | Pause |
| Toggle sound | M | Speaker button |

**Dodge the green swallowtail’s capture beam.** The swallowtail turns red when it has one hit left. If it captures your dragonfly, destroy it to free your partner. The rescued dragonfly orbits you and fires a second stream of pulses. Chain kills within 1.4 seconds to build a multiplier of up to 4×. Every 15,000 points earns an extra life.

<details>
<summary>See the arcade screen and display controls</summary>

![Arcade interface with the sector selector, dragonfly preview and display settings](docs/arcade.jpg)

Under **Flight visuals**, adjust the dragonfly and enemy sizes independently from 75% to 155%. Hit areas stay centered on the bodies. **Clouds** controls cloud cover and its shadows. **Mist** adjusts the thinner layer of haze.

</details>

## Eight terrains

Select a screenshot to see it at full resolution. In **Stages**, use **Terrain** to move a formation to a different landscape.

| Rainforest river | Dune sea | Tidal islands | Basalt gorge |
| :---: | :---: | :---: | :---: |
| [![A river winding between dense tree crowns](docs/terrains/rainforest-river.jpg)](docs/terrains/rainforest-river.jpg) | [![Sand ripples and scattered rock outcrops](docs/terrains/dune-sea.jpg)](docs/terrains/dune-sea.jpg) | [![Forested islands in blue shallows](docs/terrains/tidal-islands.jpg)](docs/terrains/tidal-islands.jpg) | [![A narrow river cutting through basalt cliffs](docs/terrains/basalt-gorge.jpg)](docs/terrains/basalt-gorge.jpg) |
| Opaline Drift | Vesper Foundry | Nacre Veil | Cinder Archive |

| Volcanic caldera | Glacial peaks | Cedar highlands | Salt canyons |
| :---: | :---: | :---: | :---: |
| [![A lava pool inside the crater rim](docs/terrains/volcanic-caldera.jpg)](docs/terrains/volcanic-caldera.jpg) | [![Snowfields broken by dark ridgelines](docs/terrains/glacial-peaks.jpg)](docs/terrains/glacial-peaks.jpg) | [![A mountain stream between conifer stands](docs/terrains/cedar-highlands.jpg)](docs/terrains/cedar-highlands.jpg) | [![A pale channel through terraced canyon walls](docs/terrains/salt-canyons.jpg)](docs/terrains/salt-canyons.jpg) |
| Ember Orrery | Rime Cathedral | Viridian Chorus | Umbra Loom |

## Flight path editor

The campaign includes **32 editable routes**. Each wave has an entrance and an attack. Drag a waypoint to change where the insects fly. Place a cue on the curve to choose when they fire, accelerate or start tracking the player.

![Flight paths editor showing the River Hook curve, numbered waypoints and attack cues](docs/routes.jpg)

### Build a pincer attack

1. Open **Flight paths**, select **Rivet Waltz · Sweep** and click **Duplicate**. Name the copy **River Hook**.
2. Drag waypoint **4** toward the top of the playfield. Click the curve to insert a point, or click empty space to extend the route. Use **Play preview** or the spacebar to check the turn.
3. Move **Timeline** to **45%**. Under **Attack cues**, choose **Accelerate** and click **+ Add cue**. The attackers now fire at 28%, accelerate at 45% and launch a three-shot burst at 63%. These percentages refer to distance along the route.
4. Open **Stages** and choose **Opaline Drift** and **Rivet Waltz**. Set **Attack path** to **River Hook** and **Direction** to **Pincer pairs**. Click **Test wave** to try the mirrored dives with live enemies and projectiles.

[Download the River Hook example project](docs/river-hook.json) and load it with **Import** in either editor. **Export** saves all routes and stages together. Export your own work before importing another project. To restore the original campaign, import `Default-flight-project.json` from the game folder.

<details>
<summary>Stage editor and fine control over flight paths</summary>

![Stage editor with River Hook selected as the attack path and Pincer pairs as the direction](docs/stages.jpg)

- **Catmull–Rom** passes through the waypoints. **Bézier** gives you handles for shaping bends. **B-spline** smooths the path between control points. **Straight lines** give you sharp turns.
- **Flight size** and **Launch gap** control how many insects dive together and how closely they follow one another. **Bank limit** controls how far they lean into a turn.
- **Play preview** shows the route and cue positions. **Test wave** adds shooting, tracking, collision detection and the return to formation. Test runs leave your high score unchanged.

</details>

## Advanced rendering techniques

Gallagirl Shooter combines **WebGL 2, GLSL and Canvas 2D**. The browser generates the terrain and insect artwork locally. It caches shaded insect bodies, wings, mist and explosions, then updates the water, cloud cover and projected shadows during play.

| Technique | What it does |
| --- | --- |
| Fractal terrain | Multiple scales of fractional Brownian motion (fBm) shape ridges, river channels and fine surface detail. Overlapping crowns form trees, and intersecting planes give boulders fractured faces. |
| Terrain lighting | A tilted orthographic projection reveals the relief. Surface normals, ambient occlusion and rays marched toward the sun bring out cliffs and shaded hollows. |
| Flowing water | Two overlapping ripple patterns move along a flow field. Depth and nearby obstacles control the bright shallows and foam behind rocks. |
| Clouds and insect shadows | Clouds and their shadows share a moving density field. The renderer captures the silhouette of each wingbeat and projects it onto the ground. Higher terrain receives a tighter shadow. |
| Insect anatomy | A shader raymarches signed distance fields (SDFs) for eyes, thorax and segmented abdomen. Thickness-based light transmission and pigment diffusion approximate subsurface scattering. Forewings and hindwings move independently. |
| Volumetric effects | The mist shader integrates scattering and extinction through 3D noise. The fire shader samples hot gas and smoke up to 24 times per pixel to generate 36 frames, which the game blends during each explosion. |

<p align="center">
  <img src="docs/strike.jpg" width="42%" alt="An enemy exploding above the river">
  <img src="docs/reactor.jpg" width="42%" alt="The player's dragonfly breaking apart in a bright shock wave">
</p>

### Performance and compatibility

**Cinematic 3D** defaults to a 1,080 × 1,389 playfield. Leave **Adaptive resolution** on to let the game lower the rendering resolution during busy waves. The simulation runs at a fixed 120 Hz, and a distance lookup table keeps flight speed consistent through bends.

Use a browser with WebGL 2 and hardware acceleration for animated water, weather and projected shadows. Without WebGL 2, the game starts in **Neon vector** mode with scrolling terrain, static lighting and particle explosions.

## Source guide

| Files | Purpose |
| --- | --- |
| `src/routes.js`, `src/studio.js` | Curve interpolation, campaign data, flight and stage editors |
| `src/game.js`, `src/paint.js` | Game simulation, controls during play, audio and scene composition |
| `src/sky.js`, `src/weather.js` | Height fields, terrain lighting, flowing water and shadows |
| `src/space.js`, `src/wings.js` | Insect body and wing shaders |
| `src/fire.js`, `src/effects.js` | Volumetric explosions, debris, pulse bolts and bombs |

To check the campaign and terrain generation, run these optional tests from the game folder with Node.js.

```sh
node tests/simulation.cjs
node tests/terrain.cjs
```

The game bundles 12 sound effects in `assets/sounds.js`. The Space Grotesk, Barlow Condensed and DM Mono font licenses are in `assets/`.
