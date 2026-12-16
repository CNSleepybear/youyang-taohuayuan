# 酉阳老城 · 建筑与街巷

## 使用

[2026 年 12 月 15 日碧津校对记录](BIJIN.md)收录了广场和旧影对位、河街 13 段立面、六站步行与独立 Blender 场景。启动后可直接走[碧津漫步](http://127.0.0.1:7187/?walk=bijin)，或打开[旧照机位](http://127.0.0.1:7187/?photo=1983)。这里用默认端口举例，服务改用其他端口时请以终端为准。

运行 `npm start` 后打开 [老城](http://127.0.0.1:7187/)。在网址末尾加 `?spot=城南汽车站`、`?spot=县人民医院`、`?spot=西山沟` 或 `?spot=红军路` 可以直接检查相应位置。西山沟从茶馆与油茶汤铺之间上行，空格可沿原路接回导览。

在地图底部选择「酉州茶馆」，也可以[从茶馆门口开始](http://127.0.0.1:7187/?spot=酉州茶馆)。选择自由漫游，向前走到柜台，回头看穿过窗格的街道。桌椅两侧和柜台后留给陈设，通行区域为中央走道。普通街铺只建到能从街上看见的深度。

## 参考范围

南北汽车站的门头和县人民医院正面楼群主要依据[已收集的照片](SOURCES.md)。文字轮廓、百叶、板缝、立柱等参照正面比例制作。站房侧翼、医院两翼进深和庭院、雨篷及后部仍有推演。普通住户、商铺、车辆、学校、广场和西山沟坡巷均是艺术化设计。街区的间距和坡度不能用作测绘或现场导航。

## Blender 构件

[构建脚本](../tools/build_street.py) 是构件的可重建源文件。在项目目录执行以下命令，可用 Blender 4.0.2 重建。需要楷体、黑体和 Times New Roman Bold 三个本地字体文件，默认读取 Windows Fonts，也可用环境变量 `YOUYANG_FONTS` 指定目录。

```powershell
& 'C:/Program Files/Blender Foundation/Blender 4.0/blender.exe' -b -t 6 --factory-startup --python-exit-code 1 -P tools/build_street.py
```

命令会覆盖上级目录的 `酉阳街景-建筑构件.blend` 和本项目的 `town/street.bin.gz`、`town/tea-light.bin.gz`。如果已手改 Blender 模型，重建前请另存副本。当前网页构件包解码后有 95 个条目。下表为早期构件示例，后续增加了桥楼、南门、商业街、旅店、车辆和陈设等分组。完整街道的拼装、招牌图集、窗户及店内贴图、灯光、雨后反射由 WebGL 负责。直接保存 .blend 不会更新网页。运行网页无需安装 Blender 或这些字体。

| 集合 | 网页中使用的位置 |
| --- | --- |
| south、north | 汽车站雨篷、立体站名、金属框、门扇和柱子 |
| clinic | 住院楼、外科楼、门急诊楼、屋顶字和连廊 |
| bay、loggia、ac | 凸窗、敞开阳台、空调及托架 |
| produce、stove | 果蔬摊筐、早餐铺汤锅 |
| tea | 西山沟酉州茶馆，含折门、木窗、壶与盖碗、茶柜和灯具 |
| sedan、van | 出租车、小客车和厢车车身，车轮和顶灯由运行时补齐 |

模型使用米制坐标，X 向右，负 Y 朝街，Z 向上。脚本先把文字转成网格，使用 Blender 的 BVH 做局部遮蔽采样，再把分面、顶点色及材质编码写进 gzip。解码见 [kit.js](kit.js)。建筑按照各自地块的弦线定位后合批，车辆保留实例渲染。预生成程序只向前台传递几何缓冲，材质和贴图由主线程共享。幕墙使用山景和街对面立面的近似反射，水面与路面沿用平面反射。

## 茶馆的四个机位

先生成街景构件，再运行以下命令。[茶馆渲染脚本](../tools/tea_print.py) 会从构件文件中追加茶馆网格，为离线渲染增加曲面细分、倒角、程序材质、五盏室内灯和门外的面光源。

```powershell
& 'C:/Program Files/Blender Foundation/Blender 4.0/blender.exe' -b -t 8 --factory-startup --python-exit-code 1 -P tools/tea_print.py
```

默认重建上级目录的 `酉州茶馆-灯下.blend` 和 `发布素材/酉州茶馆-Cycles-1.png` 到 `-4.png`。工程时间线第 1 至 4 帧依次切换进门、盖碗、门槛、靠窗。每帧独立取景。附加 `-- 960 16 1` 可单独渲染 960 像素宽的盖碗校样，编号从 0 开始，不覆盖正式工程。

## 对照爱丁堡工程后采用的方法

参照相邻的 `Edinburgh-Through-the-Lens` 工程阅读施工记录和源码。模型、成片、贴图、测绘数据都没有转入酉阳。两地的资料覆盖范围不同。

| 参考项目里的方法 | 在酉阳的实现和限制 |
| --- | --- |
| `docs/survey.md` 和 `docs/camera.md` 用路网、建筑轮廓、高程和多处锚点核对取景 | 现有酉阳照片可核对北站可见窗格和门头。楼层、进深、地块退线、道路纵坡仍需要连续现场资料。茶馆及相邻店铺均为创作。 |
| `src/joinery.py` 和 `src/shop.py` 让门窗、陈设处在不同进深 | [普通住宅窗](openings.js)在近景拆分窗洞、窗台和窗扇。[沿街店铺](shops.js)把原有店铺图集分到后墙、侧壁、顶面和地面，货架、灯具独立建模。[茶馆](../tools/tea_room.py)有完整室内几何。 |
| `src/weather.py` 让水迹从真实的构件位置开始 | [实时材质](light.js)按窗台下沿和滴水端点控制墙面变色。屋檐、树木遮挡由[两个方向的深度图](skylight.js)近似，角色接收遮挡，移动阴影单独投射到地面。 |
| `src/roadsurface.py` 和 `src/rainbed.py` 区分路床、湿膜与局部积水 | [街面](streets.js)把标线、路缘、盲道与沥青放进同一套湿地着色程序。路缘距离、轮迹及不平度参与积水估计，水深没有实测依据。 |
| `docs/process.md` 用正面、斜面和近景反复试拍 | 以网页渲染检查靠近、穿过和回望门口。茶馆地面及两面侧墙按真实桌椅和五个灯位烘焙三张 320 × 320 遮挡与照明图。离线工程可另行检查间接光和景深。 |

下一段街区先对齐同一栋楼两个方向的檐线、角点、窗列与人行道边缘，再调整材质。新版对照页位于上级目录 `发布素材/酉阳老城-街巷与茶馆.html`，内嵌七组同机位新旧画面和四组相近视角网页与 Cycles 画面。

## 街道光照与天气

街区分成 47 个重点区域和 30 个连续覆盖两岸的分区。日间和夜间各 77 个文件，连续的街面由重叠区域混合。[分区表](surveys.js)与[运行时加载器](probes.js)共用分区编号。12 月 16 日补烘后，日间文件合计 43.94 MiB，灯光文件合计 16.70 MiB。首次只取附近文件，夜间贴图在雨暮和蓝调入夜时额外载入。切换 1983 年时停用现代烘焙层。

在子项目根目录用装有 NumPy 的 Python 和 Node.js 执行。Windows 下 [Embree 接口](../tools/embree4.py)会查找标准安装目录内 Blender 的 `blender.shared/embree4.dll`，也可用环境变量 `EMBREE4` 指定。以下示例仅覆盖所列分区，去掉 `gate bridge plaza` 后重建全部。重建前保留手改的源模型与贴图。

```powershell
node tools/export-light.mjs --list
python tools/bake_town.py gate bridge plaza
python tools/bake_town.py --verify --geometry
npm run test:light
```

日间统一使用 96 个样本、24 条路径、6 次反弹，灯光使用 8 个样本。[烘焙脚本](../tools/bake_town.py)按区共享一次几何导出，逐区核对模型、灯位、算法、参数和压缩文件指纹后跳过可复用的数据。中断后可用相同命令继续，`--force` 会重算指定范围。`--verify` 仅读取现有记录与输出，加 `--geometry` 会重新导出当前几何和灯光做对比。记录见 [surveys.json](baked/surveys.json)。街面有独立纹理，墙体按三维探针插值。灯具强度与气象属于视觉推演。几何或反射环境改变后，在项目根目录设置 `$env:LOCAL_ASSETS='1'`，再运行 `node tools/capture-reflections.cjs` 更新四处反射。

网页加 `?weather=rain` 或 `?weather=blue` 可以查看雨暮和蓝调入夜。已有 `?spot=河街` 时在后面接 `&weather=blue`。[降雨](shower.js)将周边建筑、树冠及地面高度缓存，另逐帧更新人物雨伞、移动车辆等近处遮挡。`npm run test:rain` 检查雨帘、飞溅、涟漪、遮蔽与停雨，近看伞沿和树下漏雨仍需人工复查。

## 验证

`npm test` 不需要安装额外依赖。以下浏览器检查使用本机 Chrome 和 Playwright，先启动服务，可用 `PORT` 指定端口。截图可用 `OUT` 指定已有输出目录。

```powershell
New-Item -ItemType Directory -Force stills
node tools/check.cjs --guide
node tools/tour.cjs
node tools/tour.cjs --mobile
node tools/city-test.cjs
node tools/city-test.cjs --mobile
npm run test:bijin
npm run test:photo
npm run test:recovery
npm run test:server
```

`check.cjs --guide` 使用从 0 起的 63 个地点编号，0 至 52 为街景，53 至 62 为桃花源。省略开关保留原桃花源 10 站编号。`city-test.cjs` 以 8 倍速、每步 1/12 秒驱动实际渲染和导览逻辑，检查进度、终点、分区缓存、异步预生成和 WebGL 错误。手机模式使用 Chrome 的竖屏触控模拟，包含双指测试。测试时间不能换算成实际设备帧率。

[开发手册](../docs/development.md)列出分区检查、离线测试与影片重制命令。拍摄工具使用 Playwright 和 sharp。在本机检查时设置 `$env:LOCAL_ASSETS='1'` 可用本地文件代替预览服务。

## 2026 年 12 月 16 日 · 鲤鱼桥与雅浦泉

河畔石阶用 [landing.js](landing.js) 统一管理 26 级主阶、斜岸边界、花坛、灯杆、5 级下水阶和 13 块汀步。[water-steps.js](water-steps.js) 据此生成台面、踏步、墙、压顶与栏杆。[rejoin.js](rejoin.js) 从汀步先回到内凹梯口，从斜岸内侧绕开栏杆。主阶高差 2.99 米。模型中余下的 0.77 米分成 5 级，每级 0.154 米。照片无法证明实地有这样的踏步。保留河道尽头的边界。按 B 或用 `?photo=steps` 查看对照构图，`?spot=河畔石阶` 到外侧汀步。

雅浦泉取景用 `?photo=spring`。以 950 × 628 的照片画幅计算 28 个对应点的二维欧氏残差，旧参数约 110.9 像素，调整后的均方根误差为 4.26 像素。取点和投影见 [field-projection.mjs](../tools/field-projection.mjs)。调整包括井栏几何和相机，两者共同影响结果。误差只对应这张参考图，不能换算成实测精度。对照原图及未证实信息见 [SOURCES.md](SOURCES.md)。

本轮分两批更新日夜光照，首批为雅浦泉，再根据几何和灯位变化更新关联分区。高采样参数沿用上文设置。新增的机位和双向返回可用 `node tools/gate-browser.cjs --field` 验证。重新生成静帧和校对页时设置 `REVIEW_DATE=1216` 可保留旧文件。
