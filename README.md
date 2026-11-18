# 赤碛 · Cinder District

灰犬的探灯扫过六路电车，金属爪沿着埋了一半的铁轨敲过来。你要穿过砖厂环线，拆下修配间的传动皮带，赶在灰犬之前钻进三号风井的防灰闸。

[下载离线游戏](release/CinderDistrict.html) 后用浏览器打开。右上角可以切换全屏和现场声音。手机竖屏跟随角色，横屏可以看到更宽的街面。任务进度保存在当前浏览器，失败后可以从最近到过的房间重试。

![灰犬追逐、横向闪避和车间逃生的实机片段](gallery/field-motion.webp)

[带原声的实机录像](gallery/ashfall.mp4) · [环线扑击](gallery/05-pursuit.png) · [修配间](gallery/01-workshop.png) · [风井](gallery/02-windshaft.png) · [手机横屏](gallery/04-touch.png) · [手机竖屏](gallery/06-portrait.png)

## 操作

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 移动、奔跑 | WASD 或方向键，按住 Shift 奔跑 | 推动左摇杆，推至外圈奔跑 |
| 潜行 | C 切换 | 点「潜行」切换 |
| 向当前方向闪避 | 方向键与空格 | 保持摇杆方向并点「闪避」 |
| 朝面向的方向扔出响片 | Q | 点「掷响片」 |
| 操作身边的物件、进出地点 | E | 走近后点「互动」 |
| 暂停、调整环境动态 | Esc | 点「暂停」 |
| 全屏、退出全屏 | F | 点右上角「全屏」 |
| 开关现场声音 | M | 点「声音」 |

奔跑会耗耐力，也会让灰犬听见脚步。它压低前腿时已经锁定了扑击方向，这时可以侧闪，再趁它失衡绕过障碍物。让电车、机床或风管隔在自己和灰犬之间，蹲下后看角色头顶的「隐蔽」。响片落地后的金属声能把它引开。修配间右侧的清水壶可以在受伤或疲惫时用一次。

## 画面与声音

三个地点共用 576 × 324 的像素画幅。角色与灰犬有独立的步态、扑击与闪避姿势，走近镜头会放大，走到机床背后会被铸铁床身挡住。探灯沿地面扫动，碰到障碍会截断。街面的灰沙、炉区烟柱、修配间被扇叶切开的光束和风井叶轮各有自己的运动。绞盘接合后，传动带驱动两只皮带轮，闸板随之升起。踩过砂砾的脚步声、蓄力时的弹簧摩擦声和灰犬的爪声由 Web Audio 实时合成，左右声像取决于声源位置。

[像素绘制源码](tools/paint/) · [人物与灰犬动作](src/actors.js) · [追踪与扑击](src/hunter.js) · [地形与掩体](src/terrain.js) · [声音合成](src/sound.js)

## 运行与复验

从仓库根目录运行本地服务器，再访问 `http://127.0.0.1:4180`。

```sh
python3 -m http.server 4180
```

打包只需要 Python 标准库。游戏素材都已放入仓库，绘图脚本使用 Pillow、NumPy 和系统字体。回归脚本使用 Playwright 与 Chromium，画面取样另外需要 Pillow 与 NumPy。

```sh
python3 tools/pack.py
python3 tools/verify_game.py release/CinderDistrict.html
python3 tools/verify_game.py release/CinderDistrict.html --mobile
python3 tools/verify_motion.py release/CinderDistrict.html
```

回归从浏览器的键盘或触摸入口执行移动、闪避、拾取、跨房和升闸，检查全屏、失败重试和进度恢复。离线测试仅向浏览器提供本地 HTML。动态回归分别取样炉烟、车间斜光和风轮，并核对减少动态时对应区域保持稳定。运行本地服务器后可以用 `python3 tools/record.py` 重录实机，需要 ffmpeg 和 ffprobe。
