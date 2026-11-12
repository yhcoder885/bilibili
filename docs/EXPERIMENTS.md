# 20 次纯文字试验

每张均为工具原始输出，未后期去噪或放大；未提交参考图；模型版本和 seed 没有在接口暴露。用户没有认可最终风格。尺寸与哈希见 [experiments.json](../manifests/experiments.json)。

| 编号 | 场景/修改 | 原始输出 | 完整提交提示词 | 观察 |
|---|---|---|---|---|
| 01 | 学院基线 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/01-v1-academy.png) | [TXT](../research/mj-collection-study/text-only-style-test/01-prompt-v1.txt) | 光影偏平，未匹配目标 |
| 02 | 学院强化高光 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/02-v2-academy.png) | [TXT](../research/mj-collection-study/text-only-style-test/02-prompt-v2.txt) | 加强高光，未取得认可 |
| 03 | 户外群像 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/03-v2-group.png) | [TXT](../research/mj-collection-study/text-only-style-test/03-prompt-v2-group.txt) | 用于群像迁移观察 |
| 04 | 大建筑 | [PNG 1052×1495](../research/mj-collection-study/text-only-style-test/04-v2-architecture.png) | [TXT](../research/mj-collection-study/text-only-style-test/04-prompt-v2-architecture.txt) | 竖图尺寸未严格遵从所写画幅 |
| 05 | 群像画面响应 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/05-v3-group.png) | [TXT](../research/mj-collection-study/text-only-style-test/05-prompt-v3-group.txt) | 更柔和灰调，目标仍未匹配 |
| 06 | 学院同文试验 A | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/06-v3-academy.png) | [TXT](../research/mj-collection-study/text-only-style-test/06-prompt-v3-academy.txt) | 与 07 提示词逐字相同 |
| 07 | 学院同文试验 B | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/07-v3-academy-repeat.png) | [TXT](../research/mj-collection-study/text-only-style-test/07-prompt-v3-academy-repeat.txt) | 与 06 同文但图像不同，不足以证明稳定 |
| 08 | 暖光与阴影 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/08-v4-light.png) | [TXT](../research/mj-collection-study/text-only-style-test/08-prompt-v4-light.txt) | 暖光和阴影调整 |
| 09 | 扩散与颗粒描述 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/09-v5-diffusion.png) | [TXT](../research/mj-collection-study/text-only-style-test/09-prompt-v5-diffusion.txt) | 提示词含颗粒/斑驳，可能助长脏点 |
| 10 | 干净表面 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/10-v6-clean-surfaces.png) | [TXT](../research/mj-collection-study/text-only-style-test/10-prompt-v6-clean-surfaces.txt) | 移除颗粒、约束表面 |
| 11 | 干净材质 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/11-v7-clean-materials.png) | [TXT](../research/mj-collection-study/text-only-style-test/11-prompt-v7-clean-materials.txt) | 进一步约束木石和布料 |
| 12 | 雨夜 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/12-v7-rain-night.png) | [TXT](../research/mj-collection-study/text-only-style-test/12-prompt-v7-rain-night.txt) | 用户明确否定地面、人物和光影 |
| 13 | 雪中动作 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/13-v7-snow-action.png) | [TXT](../research/mj-collection-study/text-only-style-test/13-prompt-v7-snow-action.txt) | 跨场景测试，未获最终认可 |
| 14 | 成人特写 | [PNG 1086×1448](../research/mj-collection-study/text-only-style-test/14-v7-face-closeup.png) | [TXT](../research/mj-collection-study/text-only-style-test/14-prompt-v7-face-closeup.txt) | 偏真人摄影式微纹理 |
| 15 | 空建筑 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/15-v7-empty-observatory.png) | [TXT](../research/mj-collection-study/text-only-style-test/15-prompt-v7-empty-observatory.txt) | 空建筑压力测试 |
| 16 | 年轻成人特写 | [PNG 1086×1448](../research/mj-collection-study/text-only-style-test/16-v7-younger-closeup.png) | [TXT](../research/mj-collection-study/text-only-style-test/16-prompt-v7-younger-closeup.txt) | 仍有摄影微纹理漂移 |
| 17 | 雨夜重写 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/17-v8-rain-reworked.png) | [TXT](../research/mj-collection-study/text-only-style-test/17-prompt-v8-rain-reworked.txt) | 连续反射与受光面局部改善 |
| 18 | 人物特写重写 | [PNG 1086×1448](../research/mj-collection-study/text-only-style-test/18-v8-close-reworked.png) | [TXT](../research/mj-collection-study/text-only-style-test/18-prompt-v8-close-reworked.txt) | 更明确的三维设计，仍有微纹理 |
| 19 | 继续限制石材纹理 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/19-v9-rain-cleaner.png) | [TXT](../research/mj-collection-study/text-only-style-test/19-prompt-v9-rain-cleaner.txt) | 湿石板/栏杆仍有颗粒，失败边界 |
| 20 | 正向倒影与浅水洼 | [PNG 1672×941](../research/mj-collection-study/text-only-style-test/20-v10-positive-puddles.png) | [TXT](../research/mj-collection-study/text-only-style-test/20-prompt-v10-positive-puddles.txt) | 仅水洼内反射较连贯；外部石材、人物和光影仍有差距 |

06/07 为相同文本的两次输出。其余迭代可能同时改变风格词、场景或构图，不能当作严格单变量试验。第 20 张使用浅水洼，不能证明所有粗糙湿石板问题已解决。

## 逐轮报告

- [实验说明](../research/mj-collection-study/text-only-style-test/实验说明.md)
- [第三轮-脏点与伪细节](../research/mj-collection-study/text-only-style-test/第三轮-脏点与伪细节.md)
- [第二轮-光影修正记录](../research/mj-collection-study/text-only-style-test/第二轮-光影修正记录.md)
- [第五轮-雨夜与人物重写](../research/mj-collection-study/text-only-style-test/第五轮-雨夜与人物重写.md)
- [第四轮-换场景与镜头](../research/mj-collection-study/text-only-style-test/第四轮-换场景与镜头.md)
- [逐轮结果与使用说明](../research/mj-collection-study/text-only-style-test/逐轮结果与使用说明.md)

## 风格核心与观察用裁剪

风格核心 TXT 保留在同目录。`analysis/` 为诊断裁剪和拼图，不能作为原始输出或声称传入过生成工具。
