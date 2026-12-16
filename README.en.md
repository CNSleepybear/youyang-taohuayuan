# Step Inside Youyang

**A walk through Youyang, Chongqing, China** · [中文](README.md) · [Watch the 36-second film](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#wide) · [Start walking](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin)

[![The windows of Bijin Bridge reflected in the Youcheng River at dusk](docs/youyang.jpg)](https://cnsleepybear.github.io/youyang-taohuayuan/films.html)

What if you could step inside an old photograph? We started at Bijin Bridge in our hometown of Youyang. [Stand on the riverbank in 1983](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=1983) and press **T**. A covered bridge rises where the old crossing once stood. Press **B** to leave the photograph's viewpoint and walk into town.

## Find your way

The viewer's controls are in Chinese. These links take you straight to a route or a viewpoint.

- Try the [six-stop bridge walk](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin), [overpass and riverbank](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=quay), or [south gate at dusk](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=nanmen&weather=blue). Each takes roughly two and a half minutes.
- Stop for [tea in Xishangou](https://cnsleepybear.github.io/youyang-taohuayuan/?spot=酉州茶馆), find the [noodle shop](https://cnsleepybear.github.io/youyang-taohuayuan/?house=H04&side=lane), or [step out onto the river stones](https://cnsleepybear.github.io/youyang-taohuayuan/?spot=河畔石阶).
- For a longer walk, choose [the river route](https://cnsleepybear.github.io/youyang-taohuayuan/?route=river) and press Space. Follow the town north into Dayou Cave and on to Peach Blossom Spring.

Drag to look around, use **WASD** to walk and **Space** to pause or resume the guide. **M** toggles sound, **H** hides the interface and **P** saves a picture. On a phone, use your left thumb to walk and your right thumb to look. Try [lower graphics settings](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin&q=low) first.

## From a photograph to a footpath

[![The historical reconstruction, a depth-tested wireframe and the modern bridge share one moving camera](docs/bridge.webp)](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#wide)

A reference photograph showed the steps down to the river. It didn't show how a person got from the bottom landing onto the first stone. In our model the gap was 77 cm. We tried five extra steps, then discovered a flower bed blocked the turn. The [stairs](town/landing.js), [geometry](town/water-steps.js) and [return route](town/rejoin.js) now use the same dimensions. The five steps are our interpretation. We would love to hear how people actually reached the water.

The scene uses Three.js, WebGL 2, Web Audio and 95 Blender component groups. A worker prepares nearby streets. Five lighting slots stream daylight and lamp data from 77 overlapping zones. Dayou Cave has its own voxel field. AI assisted coding and texture creation. The browser runs locally without a model service.

## Run and verify

```sh
git clone --depth 1 https://github.com/CNSleepybear/youyang-taohuayuan.git
cd youyang-taohuayuan
npm start
```

Open [the local viewer](http://127.0.0.1:7187/) or [the film page](http://127.0.0.1:7187/films.html). Use Node.js and a hardware-accelerated browser with WebGL 2, floating-point color buffers and DecompressionStream. No package install is needed for playback or the following tests.

```sh
npm test
npm run test:light
npm run test:server
npm run test:release
```

[Build and film notes](docs/development.md) · [Camera paths](tools/world-shots.js) · [Music synthesis](tools/world_score.py) · [Report an issue or share a memory](https://github.com/CNSleepybear/youyang-taohuayuan/issues)

This is an artistic reconstruction. The 1983 scene covers only the bridge area. Building dimensions, businesses and routes are approximate. Please do not use the scene for navigation. [Sources](town/SOURCES.md)

Original code is licensed under [GPL-3.0-only](LICENSE). Rights in original artwork, model assets, music and films are reserved separately. Third-party assets retain their own terms. See [credits and scope](CREDITS.md).
