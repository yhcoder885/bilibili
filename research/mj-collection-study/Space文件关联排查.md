> 历史研究记录：其中当时的“未取得 PNG”“尚未生图”等状态已经更新。接手先读仓库 docs/HANDOFF.md；旧观察保留用于追溯。

# Space → Page 已有文件关联排查

2026-11-10（Asia/Singapore）。目标是关联已有资料库 PNG，不重新上传、不搬动文件。

## 已确认的现场结论

用户随后实测反馈：「艾特后面跟文件夹名字搜不到，但是搜图片名有了」。因此，目标子文件夹里的图片可以通过文件名搜索被找到；不能把本例解释为「只搜索最外层」。输入文件夹名不会让这个菜单进入文件夹、列出其中内容。

已通过 Pages 工具读回「AIGC短片制作经验与复用指南」（`page_c32a2114a5dc81918aabb914648d02cc`），确认用户插入的 `13.png` 链接已经保存，块 ID 为 `528ea04e-d8e0-42a8-a4ca-d4a01d505a5f`：

```markdown
[13.png](https://chatgpt.com/api/library/files/libfile_fde3_f-9b3675d783d88191b278b680511d98e7_f25dbd5ef92081918493094c3a9e35e2/download)
```

这证明已有文件的 Page 链接已建立，无须重新上传或移动原文件。此处仅确认关联，不代表已经读取这个 PNG 的原始字节或 MJ 参数。该 HTTPS 链接没有出现在本次 `read_page` 返回的可读取 opaque references 列表中；`read_page_reference` 明确不接受 URL。随后对 `13.png` 的 Page 文件索引搜索未返回该文件的可读引用，只返回旧指南中的内容，并报告聚合的 `missing_ready_publication`；不能把该聚合原因直接归因于这一个 PNG。

用户追问后再次定向读取 Page（当前序列 61），上述 `13.png` 下载链接仍存在，选中块没有返回可读取的 opaque reference。此次直接请求的是这张新 `13.png` 的准确下载 URL（不是先前分享文件），结果为 HTTP 403，正文 `error code: 1010`，未获取原图。当前可用工具中未发现将这个 Library HTTPS 链接解析为授权可读引用的接口；没有尝试猜造内部引用、修改权限或使用其他服务的凭据。因此本例的文件关联已完成，但从当前工具读取这张原图仍未打通。

## 代码发现

已检查 ChatGPT 公开分发的前端 JavaScript，不只依赖帮助文档。代码构建来自此前取得的分享页面 HTML 所引用的资源；本次成功下载这些资源，但没有接入用户手机的实际网络请求。因此它是可核验的客户端实现证据，不等同于用户账号的实时后端响应。

1. **Page 的 @ 文件候选确实有硬上限：最多 8 个。**
2. 该调用固定传入 `cursor: null` 和 `limit: 20`。它只使用返回的 `items`，不继续使用返回游标拉取后续页。
3. 未输入关键词时，底层合并「近期文件」与资料库文件列表的首批结果，去重后交给 Page 筛选。两个请求分别使用 limit 20；不能把它描述成整个过程总共只取 20 个。
4. 输入关键词后，会切换为服务端 `/global/search` 查询，搜索 Library 的 image/document 两类结果，并非仅对已显示候选做本地筛选。搜索仍是首批 20 项，Page 过滤后最多展示 8 项。
5. Pages 自身走另一条数据来源。截图中的 7 个文件和 2 个 Page 是两个来源合并显示，**9 行不代表文件上限为 9**。
6. Space 文件夹浏览另用 `/files/library/nodes`，传入 `parent_directory_id`。Page 的这个文件候选调用没有目录导航，也没有递归枚举文件夹的逻辑。
7. Page 的 Library 搜索只请求 `type: library`、`providers: native` 的 image/document。Page 文档搜索另请求 `type: space` 且 `include_files: false`。Space 主界面的搜索还存在返回 `space_file` 的路径。**这些入口的搜索范围不能视为完全相同**；但这不足以证明某个具体 PNG 已被归入 space_file，或所有子文件夹文件都不可搜索。
8. URL 解析接受 `libfile-…` 与 `libfile_…` 标识，未发现明确拒绝 `libfile_fde3_…` 的规则。不能把新旧 ID 形式当作已经确定的原因。

## 与用户现场相符的部分

- 截图里 @ 菜单的「文件」标签显示 7 个图片/动图，以及「页面使用指南」「AIGC短片制作经验与复用指南」两个 Page。
- 用户确认：这些可选文件都在 Space 最外层；目标 PNG 在「原始图片/mj」子文件夹。
- 因为空查询的首批列表不是全库目录，数百或上千个文件只出现少数候选，并不意味着文件消失。
- 用户后续已确认：直接搜索图片名可找到目标子文件夹中的 PNG；由此排除了本例「子文件夹图片全部无法搜索」的猜测。

## 原样实现证据

来源：https://chatgpt.com/cdn/assets/async/7244.be39359176.js

Page 候选查询的关键原文：

```javascript
let {items:a} = await (0,w2.h)({
  query:e,
  cursor:null,
  entrypoint:"composer",
  providers:["native"],
  limit:20,
  signal:n
});
return a.flatMap(e => {
  let t = `https://chatgpt.com/api/library/files/${e.id}/download`;
  return e.file_name.startsWith("~$") || null == (0,X.f)(t,e.file_name)
    ? [] : [{file:e,href:t}];
}).slice(0,8);
```

完整未改写片段：`space-picker-debug/page-file-candidates-exact.js`。

底层列表/搜索实现位于 https://chatgpt.com/cdn/assets/673108.95021ed52b.js ，模块 `vvmK`。

空查询分支包含：

```javascript
safeGet("/files/library/recents", ...)
safePost("/files/library", ...)
```

非空查询分支包含：

```javascript
lanes:["image","document"]
source_requests:[{type:"library",filters:{...}}]
safePost("/global/search", ...)
```

目录浏览分支包含：

```javascript
safeGet("/files/library/nodes", {
  parameters:{query:{parent_directory_id:t.directoryId, ...}}
})
```

各原始文件 URL、字节数和 SHA-256 已保存到 `space-picker-debug/evidence-manifest.json`。

## 已排除与未确认

- 这段候选列表限制发生在网页客户端，不能归因于云端 Codex 模型不会读取 PNG。
- 之前已通过 Page 附件成功读取一张 2944×1648 PNG 及其 MJ 提示词，证明「已关联文件读取」可工作。
- 未对用户手机发出的搜索请求或返回内容抓包；没有登录态，不能冒充已实测其目标文件搜索。
- 原分享文件的正常下载入口请求返回 403 / error code 1010；没有修改权限、复制登录凭据或绕过限制。
- 未修改用户页面、移动文件、重新上传文件或生成新图。
- 当前状态页未显示与本问题对应的 Space 搜索事件，但无公告不等于没有局部故障。

## 原诊断对照（现场已得到文件名搜索成功的结果）

对同一张实际存在的 PNG，用其文件名中独特的部分：

1. 在 Space 搜索。
2. 在 Page 正文的 @ 后搜索。

两处都找到：默认候选数目有限，文件可通过检索关联。

Space 找到、Page @ 找不到：候选入口的查询范围、结果截取、可用性过滤或前端版本存在差异；不能再用「你还没上传」解释。

两处都找不到：需要再检查该文件的索引与账号/工作区范围，不能仅归因于 Page 的 8 项显示上限。

## 文档与相近报告

- [官方 Pages 文档](https://learn.chatgpt.com/docs/space/pages)：支持引用现有文件，但没有说明上面的 8 项限制及分页行为。
- [官方搜索说明](https://help.openai.com/en/articles/10056348-finding-your-chats-projects-and-files-in-chatgpt)：不同账号、工作区、来源和权限影响搜索；新内容进入搜索可能存在延迟。
- [2026-10-30 用户报告](https://community.openai.com/t/chatgpt-app-feature-request/1411195)：有 1,500 多个文件，聊天附件选择器仅显示少量近期文件或允许按名称搜索。这是相近症状，不是 Page @ 的官方故障确认。
- [2026-10-19 用户报告](https://community.openai.com/t/dot-library-search-finds-files-but-retrieval-returns-scope-violation-no-add-from-library-option/1407635)：Library 搜索可见性与文件读取范围可能不同。该报告中的 scope_violation 并未在本任务实际出现，不能拿来解释本例。
