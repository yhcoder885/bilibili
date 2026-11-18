# 潮痕 · TIDEMARK

白沙渡口的领航灯熄了。江心的驳船「穗禾」正等着岸台回话。你得从渡口登上粤渡三号，沿右舷的检修栈道去西汊泵房，再回来为她领航。

这是一段以珠江口旧渡运设施为背景的中文第一人称像素生存冒险。潮钟随行动推进。穿过栈道时，你可以看风向袋判断该在什么时候踏上露天桥面。

![白沙渡口实机画面](gallery/01-ferry.png)

## 开始航行

下载 [Tidemark.html](release/Tidemark.html)，用浏览器打开。这个文件内置了整部游戏的场景、程序和音效合成器。点击右上角扬声器可开启环境音。

源码入口为 [index.html](index.html)。在仓库根目录运行以下命令，也可通过本地服务游玩。

```sh
python3 -m http.server 4173
```

访问 `http://localhost:4173`。进度随行动保存在当前浏览器中。设置里可以切换场景动态，或重新开始一次航行。

| 操作 | 方式 |
| --- | --- |
| 检查、拾取、前往相邻地点 | 点击或触摸物件本身，也可以使用菱形标记 |
| 电台调谐 | 拖动调谐尺，或使用面板上的增减按钮。键盘聚焦后可按方向键 |
| 背包、消耗品与地点寄存 | 点击物品或按 B |
| 航道图、路线与背风休整 | M |
| 航行日志与抄录的线索 | J |
| 显隐交互标记 | H |
| 键盘选择及返回 | Tab、Enter、Esc |

五个随身格需要容纳备件和补给。寄存的物品留在原地。外侧栈道耗时短，迎风时盐蚀较重。内侧须等低潮通行。盐蚀达到 100 或体力耗尽时，救生索能把你带回驾驶舱。

## 实机画面

[46 秒实机录屏，含原声与结局](gallery/gameplay.mp4) · [重绘前后的白沙渡口，同机位实机对照](gallery/art-comparison.jpg)

| 粤渡三号驾驶舱 | 西汊泵房 |
| --- | --- |
| ![驾驶舱](gallery/02-wheelhouse.png) | ![泵房](gallery/03-pump.png) |
| 检修栈道 | 排水、复电后的泵房 |
| ![穿过检修栈道](gallery/06-crossing.png) | ![恢复供电的泵房](gallery/04-restored.png) |

[航道图](gallery/08-map.png) · [应急馈电柜](gallery/07-switchgear.png) · [船用电台](gallery/09-radio.png) · [归航终景](gallery/05-homecoming.png)

## 制作与复验

[像素绘制源码](tools/painting/)包含各地点的构图坐标、色板、笔刷和材质画法。渡口、驾驶舱、泵房和栈道使用 512 × 288 的原生像素画幅。船体、倒影、栈桥、泵体和柜门分别绘制。阳光穿过泵房拱窗，水位沿井壁下降时，旧盐线和水下铜箅逐渐露出来。

值班柜、电台和馈电柜另有 288 × 140 的近景。拿走熔芯后，柜架会空出一格，退回渡口仍能看见这个变化。电台的刻度和频率随调谐尺移动。西汊泵房送电后，驾驶舱和渡口的信号灯会响应。

发布包内已包含所有素材。想改画面，可以编辑绘制源码后重新出图。绘制脚本用到 Pillow、NumPy 和两套本地字体 Noto Sans CJK Bold、DejaVu Sans Condensed Bold。只重新打包时，有 Python 3 即可。

```sh
python3 tools/painting/build.py
python3 tools/pack.py release/Tidemark.html
```

[航行回归](tools/verify.py)用 Playwright 和 Chromium 从界面操作背包、寄存、读档、调谐、接线和两种归航选择。单文件测试在断网浏览器中运行。[画面回归](tools/verify_art.py)会隐藏标记，直接点船梯和设备，并取样检查拾取物、静止船壳及排水中的井壁。旧版存档可在原先的浏览器和游戏地址继续航行。

```sh
python3 tools/verify.py --url http://localhost:4173
python3 tools/verify.py --standalone release/Tidemark.html --mobile
python3 tools/verify_art.py
```
