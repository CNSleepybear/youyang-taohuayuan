<div align="center">

# 酉阳老城 · 从城南走到桃花源

**Step Inside Youyang**　｜　Chongqing, China

[**进入老城**](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin)　 · 　[**看 36 秒双语短片**](https://cnsleepybear.github.io/youyang-taohuayuan/films.html)　 · 　[**English**](README.en.md)　 · 　[开发手册](docs/development.md)

[![酉阳，重庆。夜色中从酉城河回望亮灯的碧津桥。点击观看中英双语短片《走进一张老照片》](docs/youyang.jpg)](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#wide)

</div>

如果能走进一张老照片，你会先去哪儿？

我们选了重庆酉阳的碧津桥。站在河边，按一下 **T**，眼前的双层桥楼退去，换成 1983 年旧照里那座低矮的桥。再按一下，回到今天。你可以沿着河街看看哪家店开了门，也可以就此出发，一直走到桃花源。

这是一座能在浏览器里步行的三维老城。我们用 AI 辅助写代码、制作贴图，用 Blender 做构件，再用 Three.js 和 WebGL 2 把街巷、灯光、行人和声音放回各自的位置。**在线漫游与本地源码运行的是同一个场景。**

## 从桥上出发

| 想看什么 | 直接去看 |
| --- | --- |
| 第一次来酉阳 | [碧津漫步 · 六站](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin)　[天桥望河 · 五站](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=quay)　[南门漫步 · 七站](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=nanmen&weather=blue) |
| 找记忆里的街坊 | [西山沟的茶馆](https://cnsleepybear.github.io/youyang-taohuayuan/?spot=酉州茶馆)　[河街烙粉铺](https://cnsleepybear.github.io/youyang-taohuayuan/?house=H04&side=lane)　[雅浦泉](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=spring) |
| 看同一座桥的不同模样 | [1983 年](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=1983)　[今天](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=today)　[雪后](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=winter)　[雨暮](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin&stop=6&weather=rain) |
| 想一路走到美池 | [穿城](https://cnsleepybear.github.io/youyang-taohuayuan/?route=town)　[主街](https://cnsleepybear.github.io/youyang-taohuayuan/?route=avenue)　[河街](https://cnsleepybear.github.io/youyang-taohuayuan/?route=river)　[东岸](https://cnsleepybear.github.io/youyang-taohuayuan/?route=east)　每条约 21 至 22 分钟 |

**WASD** 自由走，拖动转头，**空格** 暂停或接回导览，**G** 搜地点，**M** 听街声，**H** 隐藏界面，**P** 保存照片。手机左手推摇杆、右手转头。第一次加载需要下载场景资源，可先试[流畅画质](https://cnsleepybear.github.io/youyang-taohuayuan/?walk=bijin&q=low)。[完整操作与实景依据](docs/guide.md)

## 从一张照片到一条能走的路

[![碧津桥的 1983 年局部推演、三维模型线框与今日桥楼。三种画面共用一条相机轨迹](docs/bridge.webp)](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=1983)

*同一条运镜，先看旧桥，再看模型里的梁柱，最后看桥楼。旧影由场景重新绘制，原始照片只用于对照。*

### 河边少了 77 厘米

在[鲤鱼桥旁](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=steps)，照着参考画面排好 26 级石阶，平台和第一块汀步之间还差 77 厘米。试走时又发现，走到梯口会撞上花坛。我们让[造型](town/water-steps.js)、[脚下的高度](town/landing.js)和[返回街道的路径](town/rejoin.js)共用一份尺寸，调整花坛和灯杆，补了五级下水阶，再从 13 块汀步走回岸上。

这五级台阶是**为了让模型走通做出的推演**。真实的下水口在哪里，正是我们想请当地人帮忙核对的地方。[看 50 秒制作过程](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#making) · [亲自走一遍](https://cnsleepybear.github.io/youyang-taohuayuan/?spot=河畔石阶)

### 井栏和照片差了多远

给[雅浦泉](https://cnsleepybear.github.io/youyang-taohuayuan/?photo=spring)的井栏、石碑等选出 28 个对应点，把三维点投回 950 × 628 的参考画幅。调整相机和模型后，均方根误差从 110.9 像素降到 **4.26 像素**。这个数字只衡量该视角的重合程度。井台背后和照片之外的街巷仍靠推演。[投影计算](tools/field-projection.mjs) · [建模记录](town/MODELS.md)

## 怎样把整段路装进浏览器

| 环节 | 实现与源码 |
| --- | --- |
| 街屋与远景 | [Blender 导出](tools/build_street.py)的 95 组构件按需组合。河街 13 段的临水面与内街共用[分段表](town/hejie-plan.js)。[Web Worker](town/district-worker.js)在前方准备街区，走远后[回收几何体](town/town.js)。 |
| 白天和入夜 | [77 个分区](town/surveys.js)各有日间与灯光数据，按位置和天气装入 [5 个光照槽位](town/probes.js)。切回旧桥时停用现代灯光。[烘焙脚本](tools/bake_town.py)按几何、灯位与参数指纹判断哪些区域需要重算。 |
| 溪雾与水面 | [大酉洞烘焙](tools/bake.mjs)用 25 厘米体素记录遮蔽和天光。运行时结合[镜像相机、时间累积、自动曝光与辉光](dayou/render.js)，从暗处走向洞口时视野逐渐适应。 |
| 脚步与街声 | [步行控制](dayou/walk.js)处理转向、惯性和路面切换。[空间声源](town/soundscape.js)跟随听者的距离和朝向改变。戴上耳机，在茶馆门口转身试试。 |
| 实机拍摄 | 以 30 fps 固定步长重放[相机轨迹](tools/world-shots.js)，同一机位渲染不同年代、天气和线框，再用[剪辑脚本](tools/world_edit.py)和[原创配乐](tools/world_score.py)合成。横竖画幅分别取景，影片帧率不代表设备实时性能。 |

[36 秒中英双语主片](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#wide) · [手机竖版](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#tall) · [50 秒 AI 制作过程](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#making) · [64 秒城市片《沿着酉城河》](https://cnsleepybear.github.io/youyang-taohuayuan/films.html#river)

## 在本机运行

安装 Node.js 后执行以下命令。运行漫游无需安装 npm 依赖，无需 API 密钥，也无需在线 AI 服务。

```sh
git clone --depth 1 https://github.com/CNSleepybear/youyang-taohuayuan.git
cd youyang-taohuayuan
npm start
```

打开 [127.0.0.1:7187](http://127.0.0.1:7187/)。端口占用时执行 `node tools/serve.cjs 7197`。使用启用硬件加速、支持 WebGL 2、浮点颜色缓冲和 DecompressionStream 的浏览器。无法运行三维场景时可打开[放映室](https://cnsleepybear.github.io/youyang-taohuayuan/films.html)。

```sh
npm test
npm run test:light
npm run test:server
npm run test:release
```

12 月 16 日回归检查中，桌面和触屏模拟分别跑完了三条短线、四条长线和二十段自由步行。高画质与流畅画质各检查 1,386 个视角。手机真机的长时间帧率、发热和内存仍待实测。[复测与重制说明](docs/development.md)

## 你记得的酉阳是什么样子

欢迎[留下街景线索或报告问题](https://github.com/CNSleepybear/youyang-taohuayuan/issues)。写下大致年份、站在河的哪一岸、面向哪里，还有你记得的招牌或转角。只分享有权公开的材料，照片请先遮去人脸、车牌和私人信息。

老城与桃花源是艺术化重建。1983 年仅覆盖碧津桥附近。路宽、坡度、商铺、行人和声音有创作成分，场景不适用于测绘或导航。[实景与数据来源](town/SOURCES.md) · [桥区校对](town/BIJIN.md) · [贴图制作](town/ART.md)

**原创代码**按 [GPL-3.0-only](LICENSE) 开源。原创美术、模型资产、海报、配乐和影片单独保留权利。Three.js、字体、开放数据及其他第三方素材沿用各自许可，详见[使用范围与鸣谢](CREDITS.md)。
