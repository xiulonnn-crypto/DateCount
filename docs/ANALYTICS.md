# V1.1.0 数据分析

## 页面访问

| 功能 | 原生页面路径 | page_id |
| --- | --- | --- |
| 相隔天数，默认首页 | pages/interval/index | interval |
| 日期推算 | pages/offset/index | offset |
| 工作日 | pages/workday/index | workday |
| 历史记录 | pages/history/history | history |
| 说明与数据来源 | pages/about/about | about |

访问人数、访问次数、页面停留时长以微信基础页面分析按路径统计。三个顶部 Tab 使用 redirectTo 替换当前计算页，历史和说明页使用 navigateTo。计算页复用同一份 WXML、WXSS 和页面控制器。每页的参数和未完成的输入在本次小程序进程内保留，显式接收的分享和历史参数优先。冷启动从设备本地日期开始，已保存的历史仍从 schemaVersion 1 读取。

pages/index/index 保留为旧链接中转页。分享接收端先校验 V1 参数，再进入对应功能。旧参数中的 shift 继续表示日期推算，分析使用 offset。基础报表可能出现旧中转路径，统计计算功能时只选择三个功能路径。

## 事件字典

所有事件均含 page_id 和 environment。完整字段及按钮枚举见 [后台配置清单](WEDATA_SETUP.md)。

| 事件 ID | 其他字段 | 单次上报时机 |
| --- | --- | --- |
| tab_view | 无 | 功能页 onShow；首次打开、切换、从历史或后台返回都可触发 |
| tab_click | target_page | 实际点击顶部 Tab，包括点击当前 Tab |
| button_click | button_id | 业务控件绑定的点击、开关 change 或原生选择器确认／取消回调 |
| date_change | field、source | 一个实际变化的日历日期字段；交换两端可产生两条 |
| calculate_success | calc_type | 用户编辑参数后得到有效结果，且与前一次有效参数有变化 |
| calculate_error | calc_type、error_code | 用户修改后得到错误；连续相同错误参数去重 |
| action_success | action_id | 复制成功回调、本地写入或删除返回成功、恢复到目标页并得到结果 |
| share_initiated | share_source | 微信调用 onShareAppMessage，区分结果按钮与右上角菜单 |

顶部导航点击只归入 tab_click。每个业务控件只在自己的处理函数记一次点击；编辑数量的每一次键盘输入按计算结果处理，输入框点击单独统计。选择器以原生 change 和 cancel 为准，系统未交付事件的手势无法细分。选择未变化的日期或重复快捷项保留点击，跳过有效计算。复制与分享附带的自动记历史不增加主动保存次数。

初次显示、从缓存重建、打开分享、恢复历史以及重新渲染均不计有效计算。错误后恢复有效输入会产生一次有效计算。一连串数字输入若依次形成多个不同的合法参数，可对应多次即时计算。分享发起只能衡量进入微信分享流程，接收、送达和用户取消无法由此判断。

## 上报边界和复用

`services/analytics.ts` 定义事件与字段的 TypeScript 映射，运行时按枚举逐项构造发送对象。参数比较只在计算页内完成。上报中没有日期、计算值、历史文本、剪贴板、分享参数、URL、用户标识或异常原文。事件失败直接返回，页面继续运作。开发版控制台仅显示事件名和筛选后的字段。体验版和正式版关闭应用埋点日志。

模块通过微信原生 wx.reportEvent 发送。接口无入库回执；测试 reporter 可在 Node 中替换，不调用微信网络。项目没有第三方统计 SDK、事件队列或自建服务器。后续产品可复用该模块，按自身操作定义有限枚举，同时维护后台字典。微信官方接口要求基础库 2.14.4 起，官方类型定义列出旧 reportAnalytics 自 2.31.1 废弃。[微信接口参考](https://developers.weixin.qq.com/miniprogram/dev/api/data-analysis/wx.reportEvent.html) · [微信官方类型定义](https://github.com/wechat-miniprogram/api-typings)

主动分享仍需微信传送结果链接中的参数。配置基础页面报表仅使用页面路径，不额外采集 query 或将分享参数映射为事件属性。平台自身的数据处理范围以小程序后台启用的能力和隐私指引为准。

## 本版修改文件

以下目录相对仓库根目录。表中扩展名集合列出同名的实际文件。

| 目录 | 文件 | 改动 |
| --- | --- | --- |
| 根目录 | package.json、package-lock.json、README.md | 版本号及接入说明 |
| miniprogram | app.json、sitemap.json | 三条功能路径、旧中转路径收录规则 |
| miniprogram/pages/interval、offset、workday | 各目录的 index.ts、index.json、index.wxml、index.wxss | 独立注册页面、标题、共享视图与样式 |
| miniprogram/pages/shared | calculator.ts、calculator.wxml、calculator.wxss | 公共输入、结果、导航、页面状态及业务事件 |
| miniprogram/pages/index | index.ts、index.json、index.wxml、index.wxss | 兼容旧分享入口 |
| miniprogram/pages/history | history.ts | 历史相关点击、成功回调及返回失败处理 |
| miniprogram/pages/about | about.ts、about.wxml | 公开来源按钮和隐私说明 |
| miniprogram/services | analytics.ts、share.ts | 事件字典与上报、结果分享路径 |
| miniprogram/core | date-engine.ts、validators.ts | 给校验异常增加稳定错误码 |
| miniprogram/components/ad-slot | ad-slot.ts、ad-slot.wxml | 清除旧的空统计回调 |
| tests | analytics.test.ts | 埋点隐私、计算去重、快捷入口、跨页恢复与失败隔离测试 |
| docs | ANALYTICS.md、WEDATA_SETUP.md、ARCHITECTURE.md、TASKS.md、CHANGELOG.md、RELEASE_CHECKLIST.md、ROADMAP.md | 数据字典、账号配置、版本和验收记录 |
