# 赤碛 · Cinder District

灰暴预计在十八点抵达。你在砖厂环线下车点醒来，眼前是被砂埋住的六路电车。沿着旧工人住宅步行，车轴修配间和三号风井都能进去。今晚的目标是找到一张能呼吸着睡下的铺位。

[下载单文件游戏](release/CinderDistrict.html) 后用浏览器打开。中文界面，鼠标、触屏和键盘均可操作。右上角的「声音」可以开启现场环境音。进度保存在当前浏览器。

![砖厂环线、修配间和三号风井的实机动态](gallery/field-motion.webp)

[63 秒带原声实机录屏](gallery/ashfall.mp4) · [环线](gallery/00-street.png) · [修配间](gallery/01-workshop.png) · [风井](gallery/02-windshaft.png) · [夜宿](gallery/03-shelter.png)

## 徒步

直接点车身、门洞、机床或风轮，也可以使用场景里的菱形标记。露天路段比较快，阵风会增大气息消耗。沿墙绕行可以少吃灰，等风时要留意时刻。三格背包里放不下的物资可以就地存放，返程时取回。

| 操作 | 键位 |
| --- | --- |
| 当前场景的三处交互 | 1、2、3 |
| 背包、手记 | B、J |
| 显隐标记、环境声音 | H、M |
| 选择操作、调节风闸、关闭面板 | Tab / Enter、方向键、Esc |

## 美术与声音

场景原生画幅为 576 × 324。炉区的烟柱用四十帧体积切片表现翻卷和扩散。前景灰沙依照风力沿路面推进，能遮住车轮，窗洞、树枝和枯草形成前后遮挡。修配间的通风叶片会截断高窗斜光。风井主叶轮吃自然风，装上皮带后从动轮才会转。街面的风噪、修配间的铁皮拍击、地下井的回声通过 Web Audio 实时合成。

[像素绘制源码](tools/paint/) · [街面动态](src/street.js) · [声音合成](src/sound.js)

## 运行与复验

源码版在仓库根目录执行以下命令，然后访问 `http://127.0.0.1:4180`。

```sh
python3 -m http.server 4180
```

打包只用 Python 标准库，PNG 已随仓库提供。修改图稿后可以用对应的绘制脚本重新出图。出图依赖 Pillow、NumPy、DejaVu Sans 和 Noto Sans CJK 字体。

```sh
python3 tools/pack.py
python3 tools/verify_game.py http://127.0.0.1:4180
python3 tools/verify_game.py release/CinderDistrict.html --mobile
python3 tools/verify_motion.py release/CinderDistrict.html
```

回归使用 Playwright 和 Chromium，实际操作拾取、存放、接水、穿越、修复、夜宿、续玩以及失息后的恢复。单文件验证给断网浏览器提供本地 HTML 并检查其资源请求。画面验证取样云烟、斜光和风轮在固定机位的变化，并检查「减少动态」的静止画面。录屏可用 [record.py](tools/record.py) 重录。
