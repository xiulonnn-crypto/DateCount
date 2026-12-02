# 技术架构

## V1.2 信息架构

`pages/countdown/home` 是普通入口及一级 Tab；`pages/interval/index` 是日期计算一级 Tab，`offset` 与 `workday` 保持原有独立计算路由。倒数日编辑、个人详情、管理与公共列表为二级页面，公共详情单独使用可公开路由。`sitemap.json` 排除私人首页、编辑、管理、详情及历史。

`core/countdown.ts` 负责年度重复、事件状态、排序及进度；`services/countdown-storage.ts` 使用独立 `datecount.countdown`、schemaVersion 1，写入失败不修改旧数据；`services/calculation-event.ts` 将三种计算参数适配为事件草稿。计算草稿通过内存传递给编辑页，不把私人日期写入页面链接。公共事件配置在 `data/public-events.ts`，仅包含确定的公历固定日期。

原生微信小程序，`project.config.json` 指向 `miniprogram/` 并开启 TypeScript 编译插件。`app.json` 声明双一级 Tab、三个计算页、旧分享中转页、倒数日二级页、历史和说明页。无服务端、云数据库或运行时 NPM 依赖。

`app.json` 开启页面与组件按需注入。广告是唯一自定义组件，在三个计算页和倒数日首页声明；无可用广告配置时页面不渲染它。日期计算结果由输入即时更新。

## 分层

- `core/date-engine.ts`：公历日期校验、UTC 日期序号、区间、星期、推算；只接收日期字符串，不接触时区时间戳。
- `data/holidays/*.json` 是已核实年度数据的维护源。`scripts/sync-holidays.mjs` 生成 `data/holidays/compiled.ts`，供 `core/holiday-provider.ts` 在微信运行时加载；`npm run check` 验证两者一致。`core/workday-engine.ts` 根据口径统计。
- `core/quick-dates.ts`：设备当前日期对应的快捷日期，春节读取 provider。
- `services/storage.ts`：微信 Storage 适配、schemaVersion 1、去重与恢复；`services/share.ts`：分享参数编解码与校验；`services/analytics.ts`：按类型和有限枚举校验后调用微信原生 wx.reportEvent，开发环境附带脱敏日志。
- `pages/`：输入状态和视图模型；`components/ad-slot/`：广告启停及错误隐藏。广告不参与核心计算。

## 关键约定

业务日期 `YYYY-MM-DD`，支持 1900—2099。区间排序后默认排除较早日、计入较晚日，开启首尾均计入则两端都算。法定工作日查询跨越任何未收录年度时返回 `uncovered`，不提供似是而非的数字。分享链接含版本号与用户主动选定的当前参数，不含历史或计算结果；接收后重新计算。

设计值集中在 `styles/tokens.wxss`。首版只实现浅色主题；后续抽象以实际第二款产品需求为准。

三个计算页各自调用 Page 注册，视图和交互复用 pages/shared/calculator。Tab 使用 redirectTo，进程内按模式保存输入。页面分析按原生路径统计，事件配置和口径见 [数据分析](ANALYTICS.md)。
