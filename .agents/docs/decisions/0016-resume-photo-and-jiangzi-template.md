# 简历免冠照与绛紫侧栏模板

Status: accepted (2026-12-15)

参考 Reactive Resume 的 chikorita 模板（左上个人照片 + 右侧色块侧栏）与 `picture` 字段设计，为中国校招 / 实习简历补充个人照片能力，并适配全部模板。

## 决定

- `ResumeData.basics` 新增 `photo: string`（data URL，空字符串表示不上传）。服务端 `normalize` 保留并限制长度（4MB 字符），旧数据自动补默认值。
- `ResumeForm` 基本信息顶部新增「个人照片（免冠照）」上传区：
  - 支持 JPG / PNG / WebP，前端 `lib/photo.ts` 自动压缩到最大 480×640 的 JPEG（质量 0.86），避免数据库过大；
  - 提供缩略图预览、更换 / 移除照片；提示中国校招常放一寸或两寸免冠正装照，不传也可以投递。
- 全部 11 套模板均支持显示照片（有照片才显示）：
  - 经典单栏 / 现代细线 / 青蓝清新：页眉右侧 3:4 证件照位；
  - 左右分栏 / 深蓝商务：左侧栏顶部竖版照片；
  - 校招清爽 / 精品蓝灰：页眉信息块右侧照片；
  - 学术论文：页眉右上角免冠照；黑白公文：页眉右侧黑白（grayscale）照片；
  - 新增 **绛紫侧栏（`jiangzi`）** 模板：参考 chikorita 的「左上照片 + 右侧绛紫侧栏（教育背景 / 技能证书 / 荣誉奖项）」结构，主栏为中文实习简历顺序（个人简介 → 实习经历 → 项目 → 校园经历），推荐强调色 `#8E4F5C`。
- `ResumeTemplate` / `normalizeTemplate` / `TemplateId` / `TEMPLATE_LABELS` / `lib/templates.ts` / `ResumePreview` / 缩略图全部同步注册 `jiangzi`。

## 后果

- 模板总数达到 11 套，支持按「照片」「双栏」「校招」等标签筛选。
- 照片随简历 JSON 保存并随打印 / 导出 PDF 输出（print-color-adjust: exact）。
