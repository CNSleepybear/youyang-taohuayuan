# 重庆酉阳桃花源 · 走进大酉洞

[**在浏览器里走一遍**](https://cnsleepybear.github.io/youyang-taohuayuan/)　·　[观看 32 秒短片](https://cnsleepybear.github.io/youyang-taohuayuan/film.mp4)

[![重庆酉阳桃花源 · 大酉洞，栈道暖灯与桃花溪雾](dayou-poster.jpg)](https://cnsleepybear.github.io/youyang-taohuayuan/)

我最想带你看的，是快出洞时那一小段路。脚下是木板，身边是桃花溪。往前再走几步，山和水一下子就铺开了。

我用 AI 辅助创作了这段家乡的 3D 漫游。点 **循溪入洞** 从洞外出发，也可以选 **自由漫游**，停在喜欢的地方听水声、拍照片。手机可拖动环顾，用左侧摇杆走动。支持 WebGL 2 的桌面浏览器效果最好。

[查看无字横幅](cover.jpg)　·　[竖版海报](dayou-portrait.jpg)

## 在本机打开

安装 Node.js 后，在本目录执行 `npm start`，浏览器打开 [本机预览](http://127.0.0.1:7187/)。只需 Node.js 提供静态文件，运行时无需安装第三方包或连接网络。直接双击 HTML 会受浏览器本地模块访问限制。

推荐使用开启硬件加速的新版 Chrome 或 Edge。需要 WebGL 2、浮点颜色缓冲和 DecompressionStream。若已打开过本机服务，可直接进入页面。关闭命令窗口可停止从该窗口启动的预览。

## 走进洞里

「循溪入洞」从潭边出发，沿左岸步道抵达美池。「自由漫游」从当前取景点出发。右下角可切换八个取景点，点击地名打开列表。第八个机位是高处远眺，移动时会回到池畔。

| 操作 | 功能 |
| --- | --- |
| 拖动鼠标或手指、方向键 | 环顾。导览期间松开后，镜头缓慢回正 |
| W A S D、手机左侧摇杆 | 在主游线步道内行走，Shift 加速 |
| 空格 | 开始、暂停或继续导览 |
| 进度条、倍速按钮 | 定位到路段、调整速度 |
| 数字 1 至 8 | 跳转到取景点 |
| F、M | 开关手电筒、环境声。声音默认关闭 |
| H、P | 隐藏界面、保存当前分辨率的无界面照片 |
| Esc | 关闭面板、恢复界面或返回开场 |

右上角可以切换全屏，调整曝光、雾量、视角、间接光、体积光和行走晃动。显卡负载较高时选「流畅」。手机布局经过桌面浏览器触控模拟，实际性能取决于设备。

## 哪些尺寸有公开依据

- [重庆市规划和自然资源局《重庆穿洞地图》](https://ghzrzyj.cq.gov.cn/bsfw_186/dtfw/mzyt/202308/t20230811_12234053_wap.html)记载大酉洞长约 180 米，高、宽约 30 米，桃花溪从洞中流出。场景以米为单位，洞身沿局部纵轴设在 0 到 180 米，北口按约 30 米高宽设计。
- [酉阳县政府《桃花源国家森林公园简介》](https://youyang.gov.cn/zjyy/yymp/gjgy/202310/t20231017_12436712.html)给出美池约 70 米乘 50 米的跨度和湖心岛、亭子等景观。这里选取了靠近洞口的观景岸线。
- [重庆档案《大酉洞天 桃源真境》](https://jda.cq.gov.cn/web/article/1524697543529271296/web/content_1524697543529271296.html)和[重庆晨报《访酉阳桃花源》](https://epaper.cqcb.com/html/202603/23/content_519467.html)用于核对石刻、登高栈道与太古藏书意象。[中国天气网重庆站的游记](https://cq.weather.com.cn/zt/tqzt/1973114.shtml)提供了入口亭子的背景。

- 五张参考图分别用来比对桃花溪、太古藏书、美池、俯瞰美池和桃源洞口的视角。仓库不包含这些原图，远山和枝叶使用程序生成的纹理。

范围限于洞前水潭、大酉洞步行主线和美池近岸。沿线断面、石阶高差、建筑和植被位置按图像比例与公开文字估计。高处栈道用作可见景物，俯瞰机位为观景镜头。未做现场测量或点云配准，不能当作测绘模型使用。

## 工程和素材

- 视觉参考来自 Afterlight 的 Piscine des Ormes 场景。独立实现的大酉洞运行在 [Three.js r185](https://github.com/mrdoob/three.js/tree/r185) 上，MIT 许可见 [vendor/LICENSE](vendor/LICENSE)。镜头使用五级辉光、自动曝光、时间累积和 [Krzysztof Narkowicz 的 ACES 拟合曲线](https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/)。
- `dayou/route.js` 管理断面、河岸、行走范围与镜头。`terrain.js`、`buildings.js`、`garden.js` 和 `mesh.js` 在浏览器内按固定种子建模。
- `tools/bake.mjs` 按 25 厘米网格把实景模型离线体素化，沿 26 个邻域方向和 50 个洞口方向积分可见性。存储的是局部遮蔽与天光可达度。渲染时再结合方向阴影、间接光近似、屏幕空间遮蔽、镜像相机、水层、三维雾和自动曝光。它与泳池光照数据相互独立。
- `npm run audit` 检查导览相机经过的实体体素，植物卡片与小草不计入碰撞。修改几何后可运行 `npm run bake` 更新 `dayou/maps/bounce.bin.gz`。直接加载场景无需重烘焙。
- `tools/tour.cjs`、`tools/check.cjs`、`tools/film.cjs` 是可选测试和录制脚本，需本地 Playwright 和 Chrome，录制还需支持 H.264 与 AAC 的 FFmpeg。输出目录可用环境变量 OUT 指定。
- `tools/forest.cjs` 可选用 `sharp` 和 `@napi-rs/canvas` 重新生成远山与植物图集。横版短片由 `node tools/film.cjs` 输出，加 `--vertical` 以独立运镜录制竖版。录制前需启动网页并创建 `stills` 目录，或设置 OUT 指向已有文件夹。FFMPEG 可指定可执行文件路径。
- 地表贴图来自 Poly Haven 的 CC0 素材。岩面使用 [Marble Cliff 06](https://polyhaven.com/a/marble_cliff_06)、[Marble Cliff 04](https://polyhaven.com/a/marble_cliff_04)、[Mossy Rock](https://polyhaven.com/a/mossy_rock) 和 [Rock 3](https://polyhaven.com/a/rock_3)。岸线和建筑使用 [Cobblestone Floor 001](https://polyhaven.com/a/cobblestone_floor_001)、[Dry River Pebbles](https://polyhaven.com/a/dry_river_pebbles)、[Mossy Stone Wall](https://polyhaven.com/a/mossy_stone_wall)、[Weathered Planks](https://polyhaven.com/a/weathered_planks) 和 [Thatch Roof Angled](https://polyhaven.com/a/thatch_roof_angled)。
- 其余 CC0 材质来自 Poly Haven 的 [Rough Wood](https://polyhaven.com/a/rough_wood)、[Chinese Cedar Bark](https://polyhaven.com/a/chinese_cedar_bark)、[Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles)、[Dirt](https://polyhaven.com/a/dirt)、[Metal Plate](https://polyhaven.com/a/metal_plate) 和 [Rough Concrete](https://polyhaven.com/a/rough_concrete)。
- 毛笔字使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字形子集，字体许可随附于 `dayou/OFL.txt`。环境声由 Web Audio 实时合成。
