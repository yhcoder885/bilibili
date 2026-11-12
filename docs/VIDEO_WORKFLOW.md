# B 站读取与抽帧

优先读取仓库已经保存的素材，入口为 [视频索引](VIDEO_SOURCES.md)。本地 MP4 可直接供 ffprobe/ffmpeg 检查，不依赖旧聊天的工具结果或临时 CDN URL。

## 最小能力检查

```bash
python tools/bilibili_probe.py BV1KY3R6bExg --probe-media
```

脚本按顺序报告页面、元数据、公开播放接口和视频前 64 KiB 的结果。普通请求使用正常 User-Agent/Referer 和当前环境网络代理；处理 gzip，解析公开页面，必要时读取公开元数据接口。不会登录、使用 Cookie、传 API key、绕过权限或调用收费接口。失败会指出阶段和 HTTP 状态，不泄露带签名的媒体地址。

2026-11-12 已在原任务验证：《天宫学院》页面 200，播放接口 code 0，媒体 Range 206、65,536 字节且 MP4 文件头正确。历史复测见 [JSON](../research/mj-collection-study/本轮环境与B站复测.json)。这只证明当时这些步骤成功，不保证其他任务、其他视频或未来仍可访问。

## 检查和抽帧

```bash
python tools/bilibili_probe.py --local research/mj-collection-study/BV1Qhp96cEyL-higher.mp4
python tools/bilibili_probe.py --local research/mj-collection-study/BV1Qhp96cEyL-higher.mp4 --time 2 --frame .scratch/frame.png
```

两条命令需要 ffprobe/ffmpeg。输出按实际解码尺寸判断，不根据视频标题的 2K/4K 宣称分辨率。

如果确需重新下载：

```bash
python tools/bilibili_probe.py BV1KY3R6bExg --download .scratch/academy-video.mp4
```

该入口获取公开接口实际返回的最高分辨率 DASH 视频，通常不含音轨；不会许诺获取登录或付费画质。原研究保存的部分 `-higher.mp4` 来自当时可读的另一公开播放格式，脚本默认入口未必返回同一清晰度。若需分析声音，先检查仓库已有 m4a/转写；转写可能错漏，不可当作作者逐字原话。

## 历史方法和失败诊断

- 原脚本在 `tools/legacy/` 原样保存，其中有旧机器绝对路径、对旧中间 JSON 的依赖及一次性逻辑。它们用于追溯，不要整体自动执行。
- 部分研究先取 480p 再取 720p；两种文件都保存，抽帧具体来源应结合旧脚本及拼图标注。
- 页面打开失败、播放接口失败、媒体 CDN 失败、解码失败是不同问题。网页搜索插件不能播放视频，并不等于 shell/公开接口/本地媒体都不可用。
- 播放地址带签名，会过期；仓库不保留旧地址。要重新请求播放接口，不能照搬旧响应。
- 遇 403、412、登录要求或地区限制，记录实际结果并停止，不能假称已观看或绕过访问控制。
- 视频图集是按时间抽样的证据，不应写成“完整逐帧观看”。

新环境需要 Python 3、ffmpeg/ffprobe。历史拼图脚本另需 Pillow，转写脚本另需 faster-whisper/numpy 和模型下载；接手已有研究不必重新安装或运行整套流程。
