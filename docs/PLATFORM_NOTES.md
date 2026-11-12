# 平台问题与已验证结论

更新：2026-11-12。以下区分实际观察、官方说明和推测，避免让下一对话重复失败路线。

## 原图与 Space

早期聊天附件落盘为 JPEG，无法从中找到原始 MJ 参数；未知转换发生于哪个环节。后来 Google Drive 原始下载成功，PNG 元数据确有提示词等信息。此事已解决，见原图核验报告。

Space 的 @ 文件选择默认只见少量根目录文件；用户实际测试发现输入图片文件名能搜到子目录中的文件，输入文件夹名搜不到。不能由默认列表推断资料库只有那几个文件。

Page 关联后取得的 HTTPS 引用没有变成当前工具可读取的原始文件入口，最终没通过该路线拿到目标 PNG。不要承诺“关联后一定可读”，也不要要求用户再重复关联。历史细节见 [Space 排查](../research/mj-collection-study/Space文件关联排查.md) 和 [资料库诊断](../research/mj-collection-study/资料库读取诊断.md)。

## 云端任务隔离

[官方文档](https://learn.chatgpt.com/docs/environments/cloud-environments)说明每个任务有独立工作区，新任务从预备环境开始，重新打开同一任务才能继续其保存状态。选择相同仓库或配置不意味着共享当前任务全部文件、插件状态或聊天上下文。

本轮之前研究资料位于仓库旁边的 `/workspace/mj-collection-study` 和 `/workspace/mj-research`。真正 Git 仓库是 `/workspace/bilibili`，远端为私有 `yiggeror/bilibili`。这次已将研究内容复制入仓库，后续以远端提交为共享入口。旧任务和新任务路径可能不同，代码应相对仓库根目录定位。

## 手机内存暴涨、闪退

用户报告打开旧长会话时内存上涨后闪退，历史还出现图片叠加/闪烁。没有用户设备的崩溃日志，无法确认 OOM、内存泄漏或具体渲染异常。20 张生成图一份 RGBA 像素缓冲合计约 120 MiB，仅是估算，不是 App 实测内存，也不证明 App 同时加载全部图片。

社区后续核查：

- [Android 卡死、闪退及消息流错误](https://community.openai.com/t/chatgpt-android-error-in-message-stream-interrupts-long-conversations/1399948/17)：11 月 10 日 OpenAI Support 表示已知悉并调查，没有发布具体根因/修复版本；不能认定用户遇到同一缺陷。
- [长会话网页端性能记录](https://community.openai.com/t/chatgpt-web-crashes-freezes-when-loading-specific-long-chats-client-side/1391147)：用户提供布局重算、主线程和 GC 记录，说明存在客户端性能问题；不能直接套用 Android。
- [网页端内存增长报告](https://community.openai.com/t/bug-progressive-memory-leak-in-chatgpt-web-client-causes-escalating-freezes-tab-crashes/1385936)：内存增长和回收异常由用户记录，具体代码根因仍为推测。
- [清除数据后长会话加载失败](https://community.openai.com/t/long-conversations-fail-to-load-after-fresh-installation-network-connection-lost-timeout/1405867)：有用户报告网页可用、App 重新下载失败；清缓存或重装没有稳定有效证据。
- [项目图标颜色导致登录即崩的已解决个案](https://community.openai.com/t/solved-chatgpt-android-app-crashes-after-login-illegalargumentexception-unknown-color-caused-by-a-project-icon-color/1408953)：用户日志出现 Unknown color，换预设色后恢复；触发条件与打开某个重会话不同，不能当作通用修复。

当前实用缓解是浏览器继续原任务，或携带仓库材料开启较短新任务；彻底退出重开有用户仅短暂改善。它们不等于修复客户端缺陷。后续默认给原图链接，减少整套图集内嵌，但不能承诺这会消除旧会话已有的渲染问题。

## 不应重复的结论

- 不说 PNG 不带参数：原文件已取得并解析。
- 不说 Page 引用一定能被工具读取：已发生相反证据。
- 不说另一个会话一定无法读 B 站：应分阶段实测工具、网络、媒体获取和解码。
- 不说归档自动共享全部聊天记忆：新任务须实际读取仓库。
- 不说换新对话就是根治闪退：这只是工作连续性的替代途径。
