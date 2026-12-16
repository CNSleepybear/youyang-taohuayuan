# 复测与制片 · Reproduction notes

[回到项目](../README.md) · [使用手册](guide.md) · [街道建模](../town/MODELS.md) · [素材与许可](../CREDITS.md)

## 本地开发

本次验证使用 Windows、Node.js 24、Python 3.12 和开启硬件加速的 Chrome。运行和基础测试使用 Node.js 内置模块，Three.js r185 已放在 [vendor](../vendor/LICENSE)。服务仅监听本机回环地址。静态托管需要保留目录层级、大小写和二进制文件。运行时先识别 gzip 文件头，再决定是否需要解压。

```sh
npm start
# Alternatively, choose a free port
node tools/serve.cjs 7197
```

### 快速检查

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 交通、过街、连续行走、河岸、桥区、古城南门、广场和避让。完整清单见 [package.json](../package.json)。 |
| `npm run test:light` | 77 组日夜光照，38,076 个覆盖采样，611 次槽位检查。人为推迟一次返回，确认旧请求不会替换新场景。 |
| `npm run test:release` | 文档相对链接及大小写、脚本导入、影片、构件包、光照文件摘要、井栏投影和下水阶落差。 |
| `npm run test:server` | Range 请求、ETag、缓存和 gzip 数据。 |
| `npm run test:traffic` · `npm run test:overpass` | 四条路线与六种倍速的交通，以及天桥上下层通行。 |
| `npm run audit` | 体素化洞内几何，检查步道与实体相交。植物卡片与草不参与。 |

### 可选工具

仅浏览器测试与素材制作需要额外依赖。以下是本轮使用的版本。Chrome 需已安装。FFmpeg 需支持 H.264、AAC 和 loudness / EBU R128 分析。脚本读取 `FFMPEG` 指定的可执行文件，默认从 PATH 查找。建模需 Blender 4.0.2，街区重新烘焙还需 Embree 4，见[构件编译与光照](../town/MODELS.md)。运行浏览器以前无需重建。

```sh
npm install --no-save --package-lock=false playwright@1.62.1 sharp@0.35.5
python -m pip install numpy Pillow
```

以下命令用 PowerShell 执行。设置 `LOCAL_ASSETS` 可让支持离线模式的测试直接读本地资源。若改用服务，先在另一终端运行 `npm start`，并将 `PORT` 对应到实际端口。

```powershell
$env:LOCAL_ASSETS='1'
$env:OUT='stills/review'
npm run test:films
node tools/gate-browser.cjs --field
node tools/bijin-browser.cjs --realtime
node tools/bijin-browser.cjs --quay --mobile --rain --realtime
node tools/bijin-browser.cjs --gate --realtime
node tools/city-test.cjs
node tools/pace.cjs --only=river
node tools/inspect.cjs --pass=views bijin hejie
python tools/bake_town.py --verify --geometry
python tools/package_local.py --audit
```

`pace.cjs` 每条路线按实际时间约需 21 至 22 分钟。运行 `python tools/package_local.py` 会向上一级的「发布素材」目录写入体验包和 SHA-256 摘要。想只读校验请保留 `--audit`。重建大酉洞光照执行 `npm run bake`，它会覆盖 `dayou/maps/bounce.bin.gz`。老城和大酉洞各用一套光照数据。

### 2026 年 12 月 16 日验证范围

- 三段短线。桌面晴天与模拟触屏雨天各跑一遍，共 36 次到站。四条长线在两种环境下共八次到达美池，累计 573,864 帧。自由行走与返回导览各检查 20 段。
- 在 1024 × 576 窗口分别检查高画质与流畅画质。每档 81 组、1,386 个视角。自动检查空帧、HDR 非有限值与 WebGL 错误，抽看重点机位。视角有重叠，数量不等于独立地标数。
- 各端均为 Windows Chrome，触屏通过浏览器模拟。真实手机性能、不同耳机的定位表现、当地人看无提示画面的辨认率仍待验证。上述记录是这一版的覆盖范围，运行单条测试不会自动复现所有长时间检查。

## 从场景重新拍摄

**Step Inside Youyang** uses two independently framed camera tracks. The same bridge camera produces five synchronized passes. The historic view, modern mesh, daytime lighting, snow and blue hour are rendered by the viewer. The wireframe uses an extra depth pass. The editor changes the visible layer on the beat. The last six seconds are one continuous camera move.

下例输出到新目录，包含大体量的逐帧 JPEG，建议预留数 GB。标题使用随项目分发的毛笔字和本机字体。可用 `YOUYANG_FONTS` 指定含 simkai.ttf、times.ttf、arialbd.ttf、msyh.ttc、msyhbd.ttc 和 georgia.ttf 的目录。系统字体文件不随仓库分发。

```powershell
$env:LOCAL_ASSETS='1'
$env:OUT='stills/film'
$env:RELEASE='stills/film/export'
node tools/ormes-camera.cjs --portrait
node tools/ormes-camera.cjs
node tools/ormes-camera.cjs --world --portrait
node tools/ormes-camera.cjs --world
python tools/world_score.py
python tools/world_edit.py --preview
python tools/world_edit.py
```

[镜头](../tools/world-shots.js) · [采集](../tools/ormes-camera.cjs) · [配乐](../tools/world_score.py) · [剪辑与响度检查](../tools/world_edit.py)

`--preview` 只输出关键帧。正式剪辑在 RELEASE 生成两份 1080p 成片和封面，同时刷新仓库根部的 `youyang-tall.mp4` 与 `youyang-wide.mp4`。既有逐帧素材可用 `PLATES` 指定另一份 OUT 目录。相机脚本跳过已完成的镜头，改完内容后请换 OUT 或加 `--redo`。

复用上面的素材生成 64 秒城市片和 50 秒制作片时，继续执行以下命令。需要先生成雅浦泉的场景图。旧照只保留参考点坐标，无需原始照片。

```powershell
node tools/gate-browser.cjs --field
python tools/ormes_score.py
node tools/ormes-edit.cjs --test
node tools/ormes-edit.cjs
node tools/ormes-edit.cjs --mix
node tools/ormes-edit.cjs --web
ffmpeg -i "$env:RELEASE/酉阳老城-AI还原-这五级台阶-1216.mp4" -vf scale=720:1280 -c:v libx264 -crf 22 -c:a copy -movflags +faststart youyang-making.mp4
```

可编辑场景和原始观测照片留在研究工作区。[早期校对记录](../town/BIJIN.md)里的照片手册、扫描素材重制和部分对照脚本需要自行准备有权使用的输入。运行漫游、校验构件、拍摄上面三支影片都不依赖那些研究照片。
