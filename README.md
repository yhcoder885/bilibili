# 潮痕 · TIDEMARK

白沙渡口的领航灯熄了。江心的驳船「穗禾」正等着岸台回话。你得从渡口登上粤渡三号，沿右舷的检修栈道去西汊泵房，再回来为她领航。

这是一段以珠江口旧渡运设施为背景的中文第一人称像素生存冒险。行动推进潮钟；穿过栈道时，横风会实时改变盐雾暴露量。

![白沙渡口实机画面](gallery/01-ferry.png)

## 开始航行

下载 [Tidemark.html](release/Tidemark.html)，用桌面浏览器打开。这个文件内置了整部游戏的场景、程序和音效合成器。点击右上角扬声器可开启环境音。

源码入口为 [index.html](index.html)。在仓库根目录运行以下命令，也可通过本地服务游玩。

```sh
python3 -m http.server 4173
```

访问 `http://localhost:4173`。进度随行动保存在当前浏览器中。设置里可以切换场景动态，或重新开始一次航行。

| 操作 | 方式 |
| --- | --- |
| 检查、拾取、前往相邻地点 | 点击或触摸场景中的菱形标记 |
| 背包、消耗品与地点寄存 | 点击物品或按 B |
| 航道图、路线与背风休整 | M |
| 航行日志与抄录的线索 | J |
| 显隐交互标记 | H |
| 键盘选择及返回 | Tab、Enter、Esc |

五个随身格需要容纳备件和补给。寄存的物品留在原地。外侧栈道耗时短，迎风时盐蚀较重；内侧须等低潮通行。盐蚀达到 100 或体力耗尽时，救生索能把你带回驾驶舱。

## 实机画面

[45 秒实机录屏，含原声与结局](gallery/gameplay.mp4)

| 粤渡三号驾驶舱 | 西汊泵房 |
| --- | --- |
| ![驾驶舱](gallery/02-wheelhouse.png) | ![泵房](gallery/03-pump.png) |
| 检修栈道 | 排水、复电后的泵房 |
| ![穿过检修栈道](gallery/06-crossing.png) | ![恢复供电的泵房](gallery/04-restored.png) |

[航道图](gallery/08-map.png) · [应急馈电柜](gallery/07-switchgear.png) · [船用电台](gallery/09-radio.png) · [归航终景](gallery/05-homecoming.png)

## 制作与复验

场景采用生成式图像辅助绘制，并统一为 800 × 450 像素画幅。水面采样限制在各自岸线内。风扇叶片在静止的网罩后逐帧转动，栈道盐雾沿涵洞风道运动。排水、供电和归航都有对应的环境变化。物品图标、潮汐图、灯号和环境音由程序制作。

重新生成单文件版只需要 Python 3。游玩无需安装开发依赖。

```sh
python3 tools/pack.py release/Tidemark.html
```

[实机回归脚本](tools/verify.py) 使用 Python Playwright 和 Chromium，沿正常界面操作验证背包寄存、读档、错误频率、未排水的柜锁、错误接线保护和两种回港选择。第一条命令连接已启动的本地服务。第二条在断网浏览器中载入单文件并检查外部资源请求。

```sh
python3 tools/verify.py --url http://localhost:4173
python3 tools/verify.py --standalone release/Tidemark.html --mobile
```
