# 仙侠图像风格研究与完整交接

本仓库保存 B 站审美研究、原始 PNG 核验和 20 次纯文字生图试验。**目标风格尚未复现成功，用户没有认可最终方案。**

交接专用分支：`style-handoff`。后续研究资料保存在这个分支。

## 新对话从这里开始

1. 阅读 [全面交接](docs/HANDOFF.md)：目标、用户约束、进展、失败结论及下一步。
2. 阅读 [最新雨夜与人物修正报告](research/mj-collection-study/text-only-style-test/第五轮-雨夜与人物重写.md)。
3. 根据 [试验索引](docs/EXPERIMENTS.md) 打开原图与完整提示词。这里只提供链接，不一次展开所有图片。
4. 对照 [原始 PNG 参数核验](research/mj-collection-study/GoogleDrive原图参数核验.md) 和仓库中的原图观察目标。

## 材料入口

| 内容 | 入口 |
|---|---|
| 全面交接 | [docs/HANDOFF.md](docs/HANDOFF.md) |
| 20 张试验图及逐张提示词 | [docs/EXPERIMENTS.md](docs/EXPERIMENTS.md) |
| 收藏视频、教程、分辨率及本地证据 | [docs/VIDEO_SOURCES.md](docs/VIDEO_SOURCES.md) |
| 公开视频获取、媒体检查与抽帧 | [docs/VIDEO_WORKFLOW.md](docs/VIDEO_WORKFLOW.md) |
| 用户认可的 10 张原始 PNG | [原图目录](research/mj-collection-study/drive-originals) |
| 原图 MJ 参数和元数据 | [核验报告](research/mj-collection-study/GoogleDrive原图参数核验.md)、[JSON](research/mj-collection-study/GoogleDrive原图元数据.json) |
| 五条主参考及同作者扩展分析 | [审美方向与提示词](research/mj-collection-study/审美方向与提示词.md) |
| 通用 MJ 技巧研究 | [学习笔记](research/mj-research/学习笔记.md) |
| 上传、Space 关联及手机闪退记录 | [docs/PLATFORM_NOTES.md](docs/PLATFORM_NOTES.md) |
| 文件哈希和来源 | [files.json](manifests/files.json)、[provenance.json](manifests/provenance.json) |

## 验证与接续

已有旧检出的任务，应先检查工作区是否有未提交修改，再 `git fetch origin` 并切换到跟踪 `origin/style-handoff` 的分支；不要为读取交接强制重置别的工作。新克隆可直接指定 `--branch style-handoff`，然后读 `AGENTS.md` 和 `docs/HANDOFF.md`。

在仓库根目录运行：

```bash
python tools/verify_handoff.py
python tools/bilibili_probe.py BV1KY3R6bExg --probe-media
```

第一条离线校验归档；第二条检查公开视频访问，只读取一个小片段，不调用生成服务。Python 3 用于校验和网络探测，ffmpeg/ffprobe 用于媒体信息和抽帧。历史脚本位于 `tools/legacy/`，不是新环境首选入口。

本轮检查结果见 [归档验证](docs/VALIDATION.md)。

仓库包含媒体，首次克隆需要下载数百 MB。图片按原始字节存档，没有为入库重新压缩。这里保存的是研究材料、输出和整理的上下文，**不是整段聊天逐条日志，也不会自动恢复模型上下文**。新任务需更新仓库并阅读入口文档。

未收录密钥、凭据、网页会话状态、过期签名播放地址、重复 ZIP 和无关前端缓存。原作者作品保留来源，用于本次私人研究。
