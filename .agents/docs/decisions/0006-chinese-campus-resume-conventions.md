# 中文校招简历约定（参考智联招聘、BOSS 直聘公开信息）

Status: accepted (2026-12-15)

ResumePilot 的目标用户是中国大学生（校招 / 实习求职）。欧美简历 ATS 规范不完全适用：中文校招简历通常一页纸、
教育背景前置、包含求职意向与期望城市、校园经历与荣誉证书，平台 HR 在 BOSS 直聘 / 智联招聘上先看岗位匹配度。

## 数据字段

在原有 `Basics` 上补充：`gender`、`wechat`、`expectedCity`、`expectedSalary`、`availability`（到岗时间）。
新增区块：`campus`（校园经历：组织 / 角色 / 时间 / 要点，类型 `CampusItem`）与 `awards`（荣誉奖项 / 证书，`string[]`）。

简历预览的模块顺序：教育背景 → 实习 / 工作经历 → 项目经历 → 校园经历 → 荣誉奖项 / 证书 → 专业技能 → 自我评价。

## ATS 规则（`apps/web/src/lib/ats.ts`，纯前端确定性检查）

分类：`contact` 联系方式、`intent` 求职意向、`dates` 时间信息、`writing` 内容表达、`campus` 校园与荣誉、
`skills` 技能证书。规则要点：

- 姓名、邮箱（格式）、11 位中国大陆手机号（`^1[3-9]\d{9}$`，去掉空格/短横后判断）
- 求职意向（`jobTitle`）必填提醒；期望城市（`expectedCity`）提示
- 教育背景存在且有毕业时间（`endDate`），起止时间不能颠倒
- 实习 / 项目 / 校园经历的时间与要点不能为空
- 至少一条要点有数字或百分比（量化结果）
- 个人简介不少于 20 字；技能标签不为空
- 校园经历、荣誉奖项为空给出 info 级提示
- 要点以「负责 / 参与 / 协助 / 帮助 / 配合 / 完成」开头时提示改为强动词 + 结果

## AI 提示词（`apps/server/src/lib/ai.ts`）

- 系统提示注明：中国校招 / 实习方向，熟悉智联招聘、BOSS 直聘 HR 看简历习惯；一页纸、求职意向明确、教育背景前置、
  STAR 法则 + 量化结果、技能与荣誉证书对齐 JD；避免弱动词开头；不编造候选人没有的经历。
- `suggestions[].section` 支持 `basics | education | experience | project | campus | skills`，可选 `priority`：
  `high | medium | low`。
- 未配置 API Key 时 `buildMockAnalysis` 用本地规则给出分析结果（含 `priority` 和 `campus` 建议）。

## 实习机会示例数据

`apps/web/src/lib/opportunities.ts` 为演示岗位数据，页面明确标注「示例岗位数据」，不声称是真实在招岗位。
真实岗位判断请以企业官方招聘渠道为准。

## 后果

- 修改字段、规则、提示词或分类时，同步更新本文件。
- 不加入性别 / 年龄 / 照片 / 籍贯等非必要甚至歧视性检查；`gender` 只是可选展示字段。
- 规则文案给出可操作建议，参考但不照抄平台文案。
