# 微信 We 分析配置与验收

## V1.2 新增业务事件（尚未在后台配置）

保留以下 V1.1 事件和属性，不改变原统计口径。新增代码事件：`countdown_home_view`、`countdown_empty_view`、`main_tab_click`、`calculation_valid_complete`、`calculation_save_countdown_click`、`countdown_create_view`、`countdown_create_success`、`calculation_to_countdown`、`countdown_edit_success`、`countdown_delete_success`、`countdown_detail_view`、`countdown_pin_success`、`countdown_category_click`、`countdown_template_click`、`countdown_hot_click`、`countdown_hot_save`、`calculator_scene_click`、`result_share_click`、`countdown_revisit`。新增属性按事件实际发出：`source_page`、`target_page`、`calculator_mode`、`event_source`、`event_type`、`event_category`、`repeat_rule`、`environment`。均为有限枚举；不得上传事件名称、日期、备注或完整对象。`countdown_revisit` 为本地记录的上次有事件访问日早于今天时的首次展示，不等于微信后台的用户留存指标。分享点击仅代表主动点击，不代表分享完成。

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
