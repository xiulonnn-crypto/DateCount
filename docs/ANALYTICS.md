# V1.1.0 / V1.2 数据分析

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

## V1.2 倒数日业务分析

### 统一服务与兼容

V1.2业务事件统一调用 `services/analytics.ts` 的 `trackBusinessEvent`。服务层只接受 `businessEvents` 中的19个固定事件 ID 和固定属性枚举，自动附加 `environment`（develop/trial/release/unknown），调用微信 `wx.reportEvent`。接口没有后台入库回执；上报异常被捕获，不会中断页面操作。新增 source 和 calculator mode 通过静态映射转换，绝不把用户输入作为属性。

V1.1原事件、属性、枚举及触发逻辑保留。V1.1日期计算三个内部功能 Tab 仍只记 `tab_click`；V1.2底部两项主导航记 `main_tab_click`。V1.1 `target_page` 值不变，V1.2 `main_tab_click` 使用 `countdown_home` 和 `date_calculator`。`separateButtonEvents` 仍为 false，后台不要另建与代码点击事件重复的可视化点击事件。

19个事件 ID、属性表和后台配置状态见 [WEDATA_SETUP.md](WEDATA_SETUP.md)。代码的本地状态与后台状态分开记录：目前V1.2代码已接入；WeData事件配置及实际数据验证仍待有权限人员在对应AppID下完成。

### V1.2页面与事件映射

| 页面/入口 | V1.2事件 | 口径 |
| --- | --- | --- |
| 倒数日首页 onShow | countdown_home_view；空事件时另发 countdown_empty_view；符合本地自然日规则时 countdown_revisit | 首页曝光和空状态曝光分别计数；筛选结果空不算全局空状态。午夜刷新不当作重新访问 |
| 底部主 Tab | main_tab_click | 只统计倒数日主 Tab 与日期计算主 Tab；日期计算页内部切换仍用V1.1 tab_click |
| 日期计算成功/场景/保存入口/分享入口 | calculation_valid_complete、calculator_scene_click、calculation_save_countdown_click、result_share_click | calculation_valid_complete 与 V1.1 calculate_success 并行，但看板不要将二者相加 |
| 新建表单 | countdown_create_view | 从首页快捷/手动、计算页面或公共事件详情进入时，来源值只使用固定页 ID 与 event_source |
| 新建保存 | countdown_create_success | 仅本地保存成功后上报；计算来源还同时发 calculation_to_countdown；公共热门来源还同时发 countdown_hot_save |
| 编辑/删除 | countdown_edit_success、countdown_delete_success | 编辑需字段实际变化且保存成功；删除须确认且本地删除成功；取消/失败不计成功 |
| 私人和公共详情 | countdown_detail_view | 页面 onShow 展示时触发；内部 setData/午夜刷新不重复触发 |
| 置顶 | countdown_pin_success | 仅存储写成功后触发，pin_action 区分 pin/unpin |
| 首页、管理页分类 | countdown_category_click | 切换到不同筛选才发；“全部”不发送 event_category |
| 快捷模板、热门列表/首页 | countdown_template_click、countdown_hot_click、countdown_hot_save | 只发送固定分类、来源等枚举；不发标题、公共事件 ID 或用户输入 |

### V1.2业务漏斗和指标

- 计算转化漏斗：`calculation_valid_complete` → `calculation_save_countdown_click` → `countdown_create_view` → `countdown_create_success` → `countdown_revisit`。
- 保存意向率 = 保存入口点击 UV / 有效计算完成 UV；计算转事件率 = 专项 `calculation_to_countdown` UV / 有效计算完成 UV。分子分母使用相同时间窗与用户去重口径。
- `calculation_to_countdown` 与 `countdown_create_success` 在一次成功计算转事件时同时触发，分别看专项转化和总创建，不相加。
- 计算器分享保留 V1.1 `button_click(button_id=share)` 并新增 `result_share_click` 专项事件；分享分析只看专项事件，不相加。禁止另开视觉自动点击事件。
- 热门保存成功会同时产生通用 `countdown_create_success` 和专项 `countdown_hot_save`；总创建量只看通用事件，热门保存率只看专项事件。
- 事件管理分析按 countdown_type、event_category、event_source、repeat_rule 和 pin_action 分组；编辑成功仅计实际字段变化。`countdown_type` 是 WeData 属性 ID，对应业务模型的 `eventType`，取值 countdown/countup。
- 热门保存率 = `countdown_hot_save` UV / `countdown_hot_click` UV。结果分享点击只代表触发入口，不代表已分享或送达。
- `countdown_revisit` 使用本地日期键，仅在存在个人事件且上次有效访问日期早于今天时发一次；不含用户 ID，也不能作为微信后台 7 日留存。微信若支持用户分群，7日留存需另用后台用户级观察窗定义，排除未满7天观察期的分母。
- 广告曝光、点击、收益和 eCPM 只从微信流量主后台读取，不由自定义事件推算。

### 数据安全和验收状态

V1.2业务事件不包含事件标题、日期、备注、本地事件 ID、完整事件对象、分享 query 或任意用户文本。后台配置状态、27个事件（含V1.1）的代码/本地/后台验收表、账号配额待核实项及真机验收步骤统一见 [WEDATA_SETUP.md](WEDATA_SETUP.md)。当前实际工程没有连接 WeData 后台的账号会话，不能将 `wx.reportEvent` 调用认定为后台入库。
