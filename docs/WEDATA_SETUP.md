# 微信 We 分析配置与验收（V1.1 / V1.2）

## V1.2 新增业务事件（代码已接入；后台尚待配置）

保留以下 V1.1 事件和属性，不改变原统计口径。V1.2 的19个业务事件 ID 均已在统一服务中定义并接入。V1.1 的 `tab_view`、`tab_click`、`button_click`、`date_change`、`calculate_success`、`calculate_error`、`action_success`、`share_initiated` 及 `page_id`、`target_page` 等原枚举保持不变；日期计算页内部 Tab 仍用 `tab_click`，底部主 Tab 使用 `main_tab_click`。V1.2 的业务属性由服务层按白名单校验，所有业务事件自动附加 `environment`；不得上传事件名称、日期、备注、事件 ID 或完整对象。`countdown_revisit` 是本地自然日访问标记推导的模块回访事件，不等于微信后台 7 日留存。分享点击只表示点击分享入口，不代表分享成功。

后台先核对账号对自定义事件及属性的配额和可用报表能力，再按代码 ID 创建事件和字符串属性。建议看板：自然搜索来源、三计算页访问、有效计算→点击保存→创建成功→后续回访、公共事件访问及保存、分享点击、流量主官方曝光和收益。计算完成率、结果保存率等 UV 指标需在相同时间范围和去重口径计算；7 日内回访率分母应仅含已满 7 日观察窗的创建用户。若 WeData 无法做跨日用户分群，不能把本地 `countdown_revisit` 事件直接宣称为 7 日留存，应使用后台可支持的替代口径并记录限制。代码上报成功、后台配置和实际入库为三个不同状态，目前只验证了代码与本地测试。

## 接入准备

1. 由具备数据管理权限的成员登录对应 AppID 的微信公众平台，从小程序数据分析进入 We 分析（微信数据助手）。核对应用名称、AppID 及测试设备所属环境。
2. 在自定义事件管理中按下表登记代码上报事件，设置英文 ID、中文显示名及字符串属性，保存并按本账号界面提示使配置生效。若相同 ID 已存在，先核对原用途与字段。避免另外为同一按钮设置可视化点击采集。
3. 逐项核对后台生成的上报示例与服务层的事件 ID、属性 ID 和大小写。将各属性设为可筛选或可分组维度（如后台提供该项），按账号界面核实权限和配额。[微信数据分析](https://developers.weixin.qq.com/miniprogram/analysis/) · [事件上报 API](https://developers.weixin.qq.com/miniprogram/dev/api/data-analysis/wx.reportEvent.html)

## 默认创建的事件

每行均登记 page_id、environment 两个字符串属性，再加入该行列出的字符串属性。

| 事件 ID | 中文显示名 | 附加属性 |
| --- | --- | --- |
| tab_view | 功能页面曝光 | 无 |
| tab_click | 顶部导航点击 | target_page |
| button_click | 业务按钮点击 | button_id |
| date_change | 日期字段变化 | field、source |
| calculate_success | 有效计算 | calc_type |
| calculate_error | 计算错误 | calc_type、error_code |
| action_success | 操作成功 | action_id |
| share_initiated | 发起微信分享 | share_source |

## 属性配置

| 属性 ID | 类型 | 中文描述及可选值 |
| --- | --- | --- |
| page_id | 字符串 | 动作所属页。interval 相隔天数、offset 日期推算、workday 工作日、history 历史、about 说明。恢复历史归入 history |
| environment | 字符串 | develop 开发版、trial 体验版、release 正式版、unknown 无法读取 |
| target_page | 字符串 | 点击的导航目标。interval、offset、workday |
| button_id | 字符串 | 业务按钮，使用下表完整枚举 |
| field | 字符串 | start 开始日期、end 结束日期、base 基准日期 |
| source | 字符串 | picker 日期选择器、quick 快捷日期、swap 交换、reset 恢复今天 |
| calc_type | 字符串 | interval 相隔天数、offset 日期推算、weekday 普通工作日、official 法定工作日 |
| error_code | 字符串 | invalid_input 参数格式无效、out_of_range 超出日期或数值范围、uncovered 缺少官方年度数据、unknown 其他异常 |
| action_id | 字符串 | copy 复制结果、save 主动保存、history_restore 恢复、history_delete 单条删除、history_clear 清空、source_copy 复制来源链接 |
| share_source | 字符串 | button 主动分享当前结果、menu 右上角菜单普通分享 |

### button_id 全量取值

同一行多个 ID 与右侧名称顺序对应。来源按钮的年份为固定的公开通知编号维度。

| ID | 控件 |
| --- | --- |
| date_start、date_end、date_base | 开始、结束、基准日期输入 |
| date_confirm、date_cancel | 日期选择确认、取消 |
| swap、reset_today、include_both | 交换日期、恢复今天、首尾均计入 |
| direction_before、direction_after | 之前、之后 |
| amount_input、unit_day、unit_week | 数量输入框、天、周 |
| quick_amount_7、quick_amount_30、quick_amount_90、quick_amount_100、quick_amount_365 | 对应五个快捷天数按钮 |
| quick_today、quick_yesterday、quick_tomorrow、quick_monthEnd、quick_weekend | 今天、昨天、明天、本月最后一天、本周末 |
| quick_newYear、quick_springFestival、quick_nationalDay | 元旦、春节、国庆节 |
| policy、policy_confirm、policy_cancel、fallback_weekday | 打开口径、确认、取消、切换为普通工作日 |
| copy、share、save | 复制结果、分享结果、保存记录 |
| history_entry、about_entry | 历史记录、说明与数据来源 |
| history_restore、history_delete、history_clear | 恢复一条、删除一条、清空入口 |
| clear_confirm、clear_cancel | 清空确认、清空取消 |
| source_2025、source_2026、source_2027 | 复制相应年度的官方来源链接 |

## 报表与兼容方案

- 在基础页面分析按 interval、offset、workday 的完整页面路径分别查看访问人数、访问次数及停留时长指标，按界面区分总时长或平均时长。只看功能访问时排除旧中转、说明和历史页。[路径与指标口径](ANALYTICS.md)
- 在事件分析选择 button_click，以 button_id 分组，按需筛选 page_id，分别选择事件次数和触发用户数。顶部导航用 tab_click 按 target_page 分组。用同一个测试用户对同一按钮点两次，验证所选时间窗内次数为 2、去重人数为 1。跨按钮、跨天的去重人数不可直接相加。
- 若当前账号不能按属性分组或筛选后计算去重人数，先核实事件配额，再改用独立事件。为上表每个按钮创建 `btn_` 加小写 ID 的事件，例如 btn_quick_springfestival、btn_copy；为三个顶部导航创建 tab_interval、tab_offset、tab_workday。各自沿用 button_click 或 tab_click 的原字段。将 analytics.ts 的 separateButtonEvents 设为 true，测试并随新版本发布。该模式只替换点击事件名，其他六个事件保持原配置。报表按切换日期和应用版本分段，点击人数以各独立事件的触发用户数为准。

## 分环境验收

1. 开发者工具编译，查看 develop 的 [DateCount] 日志。冷启动预期只有 tab_view；点当前 Tab 一次只出现一次 tab_click。跨页再返回检查参数和页面栈。
2. 在日期推算点击一个不同的快捷天数两次，预期两次 button_click、一次 calculate_success。输入非法数量后修正，分别检查 calculate_error 与 calculate_success。在工作日页选超出官方覆盖的区间并切到普通口径，检查 uncovered 和随后有效计算。
3. 真机分别执行复制、保存、历史恢复与清空取消。核对点击和成功记录。分别发起普通分享和结果分享，确认 share_source、接收路径和参数恢复；取消发送同样只表示曾发起。
4. 按账号支持的事件调试或测试设备流程核对后台收到的事件、字段及环境。开发日志只表明客户端走到构造事件步骤。体验版使用 trial，应用不打印开发日志；记录测试时间、版本和动作以便与后台核对。
5. 发布后在有真实访问的日期选择正式版。自定义报表筛选 environment=release；基础报表使用平台提供的版本及日期筛选。按后台标识的处理周期复核三条路径和每按钮次数、人数。查不到先核实账号、配置生效、版本、基础库、时间窗及数据更新进度。账号权限、报表分组能力及实际入库结果须在对应后台确认。

## V1.2 事件及触发配置

每个事件都自动附加 `environment`。下表列出除它之外的属性；属性是有限字符串枚举。未列出的字段不发送。

| 事件 ID | 中文名称及触发条件 | 其他属性 |
| --- | --- | --- |
| countdown_home_view | 倒数日首页曝光；首页每次真实 onShow 一次 | source_page |
| countdown_empty_view | 空状态曝光；仅个人事件总数为0，且仅在真实首页展示时 | source_page |
| main_tab_click | 底部倒数日／日期计算主 Tab 点击 | source_page、target_page |
| calculation_valid_complete | 用户操作产生新参数且得到有效计算结果；与原 calculate_success 同一有效节点并行上报 | source_page、calculator_mode |
| calculation_save_countdown_click | 有效结果页点击“保存为倒数日”入口 | source_page、calculator_mode |
| countdown_create_view | 新建事件表单实际展示；编辑已有事件不触发 | source_page、event_source |
| countdown_create_success | 新事件已成功写入本地 | source_page、event_source、countdown_type、event_category、repeat_rule |
| calculation_to_countdown | 从计算结果创建事件且本地保存成功 | source_page、event_source、countdown_type |
| countdown_edit_success | 编辑实际改变事件字段并成功保存；未改变、保存失败不触发 | source_page、event_source、countdown_type、event_category、repeat_rule |
| countdown_delete_success | 确认删除且本地记录成功移除 | source_page |
| countdown_detail_view | 私人事件详情或公共事件详情实际显示/重新显示 | source_page、event_source、countdown_type、event_category |
| countdown_pin_success | 主卡片状态成功改变后触发一次 | source_page、pin_action |
| countdown_category_click | 首页或管理页从当前分类切换到另一筛选项；再次点击当前筛选不触发 | source_page；具体分类时另含 event_category，“全部”不发送 event_category |
| countdown_template_click | 点击恋爱、考试、生日、旅行快捷模板 | source_page、event_category |
| countdown_hot_click | 点击首页或热门列表中的公共事件 | source_page、event_category |
| countdown_hot_save | 公共事件成功保存为个人事件 | source_page、event_source、countdown_type、event_category |
| calculator_scene_click | 点击固定场景快捷入口 | source_page、calculator_mode |
| result_share_click | 点击计算结果或事件结果的分享入口；不代表微信分享完成 | source_page；计算器入口另含 calculator_mode |
| countdown_revisit | 当前至少有一个个人事件，且有效上次访问日期早于本次日期；本地自然日最多一次 | source_page |

### 属性及枚举

| 属性 ID | 有限值 | 说明 |
| --- | --- | --- |
| source_page | countdown_home、countdown_create、countdown_edit、countdown_detail、countdown_manage、countdown_hot_list、date_calculator、interval、offset、workday、history、about | 行为来源/页面上下文；不含 query、事件标题或用户输入 |
| target_page（V1.2） | countdown_home、date_calculator | 仅 `main_tab_click` 使用。V1.1 `tab_click.target_page` 仍只接受 interval、offset、workday |
| calculator_mode | interval、offset、weekday、official | `shift` 页面映射为 offset；工作日页面按普通/法定口径映射为 weekday/official |
| event_source | manual、quick_add、calculator、hot_event | 分别映射本地来源 manual、template、calculation、public |
| countdown_type | countdown、countup | 名称：记录类型；描述：区分倒数日与正数日；类型：字符串 |
| event_category | anniversary、exam、birthday、travel、work、life、other | 固定分类 ID；不含“全部”筛选项 |
| repeat_rule | none、yearly | 不重复、每年重复 |
| pin_action | pin、unpin | 置顶、取消置顶；仅真实成功变化时上报 |
| environment | develop、trial、release、unknown | 服务层读取微信 `getAccountInfoSync()`；读取失败为 unknown |

同名的 V1.1 `target_page` 与 V1.2 `target_page` 属于不同事件上下文：V1.1 `tab_click` 的 ID 和枚举不变；后台若为属性建立全局枚举，应将允许值合并登记，并在看板按 event ID 区分。

### 计算转事件漏斗

按同一时间范围、同一用户去重口径建立：

`calculation_valid_complete` → `calculation_save_countdown_click` → `countdown_create_view` → `countdown_create_success` → `countdown_revisit`

- 保存意向率 = 保存入口点击 UV / 有效计算完成 UV。
- 计算转事件率 = `calculation_to_countdown` UV / 有效计算完成 UV。
- `calculation_to_countdown` 与 `countdown_create_success` 会在计算保存成功时同时触发；二者用途不同，不相加统计创建总量。
- 计算页结果分享入口保留 V1.1 `button_click(button_id=share)`，并触发 V1.2 `result_share_click`；V1.2分享分析只看后者，不把两个事件相加。不要再配置视觉自动点击去重创建第三条同义事件。
- `countdown_create_success` 会与 `calculation_to_countdown` 或 `countdown_hot_save` 在对应来源成功保存时同时触发；通用创建量只看前者，专项转化分别看后两者，不相加。
- 若用户从区间结果选择日期后取消系统选择器，不会进入创建页；保存入口点击仍保留，因为按钮已被主动点击。
- 回访是客户端本地日期标记导出的模块行为，不是微信用户身份留存。只有 WeData 确实支持跨日用户分群时，才能单独构建创建用户次日/7日留存；7日分母排除未满7日观察窗者。

### 看板建议

1. **首页及自然流量**：用基础页面分析查看 `pages/countdown/home` 访问人数/次数；事件分析看 `countdown_empty_view` 和 `main_tab_click`，按 target_page 分组。自然搜索来源使用平台来源报告，不从自定义事件猜测。
2. **日期计算转化**：按上面的事件漏斗设置计算完成、保存点击、创建页曝光、创建成功及回访。UV 指标统一用户去重范围；不要把通用创建成功与专项转化相加。
3. **事件管理**：详情访问、创建、编辑、删除、置顶/取消置顶分别按次数和 UV 查看；按 countdown_type、event_category、event_source、repeat_rule 分组；分类点击按 source_page 和 event_category 分析。
4. **热门事件**：点击 UV/次数来自 countdown_hot_click，保存 UV/次数来自 countdown_hot_save；保存率 = 保存 UV / 点击 UV。不得使用事件标题、用户 ID 或动态公共事件名作为属性。
5. **分享**：result_share_click 只衡量点击；分享成功/送达不能由它推断。计算页原有 share_initiated 保持原口径，用于确认进入微信分享流程。
6. **流量主**：广告曝光、点击、收益及 eCPM 只采用微信流量主后台官方报告；不新增自定义广告事件。

### 后台人工配置步骤

当前状态：19个 V1.2 业务事件已在客户端代码接入；WeData 后台配置状态未取得确认；后台实际收到并验证状态未取得确认。开发环境的 `wx.reportEvent` 调用或控制台日志不代表后台已建事件或已入库。需由有权限的成员在对应 AppID 后台完成：

1. 对照“V1.2 事件及触发配置”逐个搜索/创建19个英文事件 ID，核对中文名称，不创建重复 ID。
2. 为每个事件登记 `environment` 及该行所列属性；属性类型均为字符串。`source_page`、`target_page`、`calculator_mode`、`event_source`、`countdown_type`、`event_category`、`repeat_rule`、`pin_action` 的值域按上表配置。`countdown_type` 的后台名称为“记录类型”，描述为“区分倒数日与正数日”，值域为 countdown、countup。按 WeData 实际限制核对事件数和属性配额。
3. 原样保留8个 V1.1 事件及原枚举，不为日期计算三个内部 Tab 另建 `main_tab_click` 替代事件，也不改 `separateButtonEvents=false`。
4. 在体验版安装并执行每个代表性操作，记录 AppID、版本、环境、测试日期时间和操作；用后台事件调试/报表确认事件 ID、属性和值。取消删除、取消分享、失败保存不得出现对应成功事件。
5. 等待后台处理周期后，再分别核对 trial/release 环境数据。只有后台实际显示记录才标记“数据已验证”。

后台状态不可由仓库代码证明；需在确认账号配额、字段限制及数据调试能力后填写验收表，不得根据客户端返回值自行勾选。

### 代码、本地验证及后台状态

| 事件 ID | 代码接入 | 本地自动化/静态核对 | 后台配置 | 后台数据验证 |
| --- | --- | --- | --- | --- |
| tab_view | 已接入（V1.1） | 原有页面事件测试；仍需设备流程复验 | 待人工核实 | 待体验版验证 |
| tab_click | 已接入（V1.1） | 原有页面事件测试；枚举未改 | 待人工核实 | 待体验版验证 |
| button_click | 已接入（V1.1） | 原有白名单及隐私测试 | 待人工核实 | 待体验版验证 |
| date_change | 已接入（V1.1） | 原有页面事件测试 | 待人工核实 | 待体验版验证 |
| calculate_success | 已接入（V1.1） | 原有计算去重测试 | 待人工核实 | 待体验版验证 |
| calculate_error | 已接入（V1.1） | 原有错误去重测试 | 待人工核实 | 待体验版验证 |
| action_success | 已接入（V1.1） | 原有操作成功边界测试 | 待人工核实 | 待体验版验证 |
| share_initiated | 已接入（V1.1） | 原有分享路径测试 | 待人工核实 | 待体验版验证 |
| countdown_home_view | 已接入 | 页面生命周期静态核对；自动化仅覆盖服务/辅助函数 | 待人工配置 | 待体验版验证 |
| countdown_empty_view | 已接入 | 全部个人事件计数逻辑静态核对 | 待人工配置 | 待体验版验证 |
| main_tab_click | 已接入 | 与 V1.1 tab_click 分开；需设备复验 | 待人工配置 | 待体验版验证 |
| calculation_valid_complete | 已接入 | 同一成功去重节点并行发送；需页面操作复验 | 待人工配置 | 待体验版验证 |
| calculation_save_countdown_click | 已接入 | 成功结果入口前置检查；需页面操作复验 | 待人工配置 | 待体验版验证 |
| countdown_create_view | 已接入 | onShow 曝光逻辑静态核对 | 待人工配置 | 待体验版验证 |
| countdown_create_success | 已接入 | 保存成功后发送；映射/白名单有测试 | 待人工配置 | 待体验版验证 |
| calculation_to_countdown | 已接入 | 与通用创建事件并发；需页面保存操作复验 | 待人工配置 | 待体验版验证 |
| countdown_edit_success | 已接入 | 字段实际变化比较有自动化测试 | 待人工配置 | 待体验版验证 |
| countdown_delete_success | 已接入 | 仅确认后删除函数成功位置发送；需模拟器复验 | 待人工配置 | 待体验版验证 |
| countdown_detail_view | 已接入 | onShow 与数据刷新分离；需页面操作复验 | 待人工配置 | 待体验版验证 |
| countdown_pin_success | 已接入 | pin_action 枚举白名单有测试 | 待人工配置 | 待体验版验证 |
| countdown_category_click | 已接入 | 相同筛选跳过；需页面操作复验 | 待人工配置 | 待体验版验证 |
| countdown_template_click | 已接入 | 模板仅传固定分类，不传文案 | 待人工配置 | 待体验版验证 |
| countdown_hot_click | 已接入 | 首页/热门列表仅传固定分类 | 待人工配置 | 待体验版验证 |
| countdown_hot_save | 已接入 | 仅保存成功后按来源映射发送 | 待人工配置 | 待体验版验证 |
| calculator_scene_click | 已接入 | 固定场景 ID 不上传；需页面操作复验 | 待人工配置 | 待体验版验证 |
| result_share_click | 已接入 | 点击入口统计与分享发起分离；需页面操作复验 | 待人工配置 | 待体验版验证 |
| countdown_revisit | 已接入 | 日期先后/空事件/无效日期有单元测试 | 待人工配置 | 待体验版跨日验证 |

**尚待人工确认**：WeData 自定义事件配额、属性值域配置方式、去重/漏斗能力、体验版与正式版入库结果。当前没有可访问后台的账号会话，以上未标记为后台已配置或数据已验证。
