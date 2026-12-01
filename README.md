# 日期有数 DateCount

原生微信小程序日期计算工具。支持日间隔、日期推算、普通及中国内地法定工作日计算；计算在本地进行，无需登录或后端。

## 环境与命令

- Node.js 24 LTS、npm、Git；微信开发者工具稳定版。Node 仅用于类型检查与自动化测试，小程序运行不依赖 Node。
- 安装依赖：`npm install`（首次安装后提交生成的 `package-lock.json`；后续使用 `npm ci`）。
- 自动化测试：`npm test`。
- TypeScript 检查：`npm run typecheck`。
- 完整检查：`npm run check`。
- 更新节假日运行时数据：`npm run sync:holidays`。年度 JSON 是维护源，命令生成供小程序加载的 `compiled.ts`；`npm run check` 会检查两者一致。
- 无独立构建命令；微信开发者工具使用 `project.config.json` 中的 TypeScript 编译插件直接编译 `miniprogram/`。

## 导入与真机测试

1. 在微信开发者工具选择“导入项目”，目录选择本仓库根目录（包含 `project.config.json`），类型选择小程序，不启用云服务。
2. 仓库中的 `touristappid` 只是占位值，当前开发者工具可能直接拒绝。导入前在开发者工具中选择本人可用的测试号或正式小程序 AppID，或在 Git 忽略的 `project.private.config.json` 中写入本人有权限使用的 AppID。不要提交私有配置。
3. 编译首页，逐一检查三种模式、选择日期、快捷日期、历史持久化、复制与分享；分别用小屏设备和大字体测试。正式 AppID 与平台权限下复测分享和广告。
4. 上传、提交审核和发布须由小程序账号持有人在公众平台执行。代码中没有任何真实 AppID 或广告位 ID。

## 正式配置

- **AppID：**在微信开发者工具“详情／基本信息”中设为账号的真实 AppID，或在本地私有项目配置中覆盖占位值；核对 `project.config.json` 的 `miniprogramRoot` 为 `miniprogram/`。
- **广告位：**在 `miniprogram/config/ad-config.ts` 填写自己的 Banner 广告位 ID 并启用 `adsEnabled`；`debugMode` 为预留配置，当前版本不输出调试日志。无 ID 时组件不渲染，加载失败时隐藏。启用前确认流量主资格和平台最新组件规则。
- **节假日：**对照国务院办公厅年度通知，按 `miniprogram/data/holidays/` 的年度格式新增 JSON；填来源、发布日期、核对日期、春节初一、放假区间和补班日期。运行 `npm run sync:holidays` 生成运行时 TypeScript 数据，更新 `docs/DATA_SOURCES.md`，增加对应测试后再开放新年度。不得推测未公布年份。
- **隐私：**按实际启用的微信分享、剪贴板、广告和统计能力，在小程序管理后台核对用户隐私保护指引；产品内“说明与数据来源”应与后台声明保持一致。

## 常见问题

- **法定工作日没有数字：**区间超出已核实的 2025—2027 年数据。请切换“普通周一至周五”；后者不考虑放假和补班。
- **广告不显示：**开发配置默认关闭；还需真实广告位、流量主权限及平台可展示环境。关闭广告不会影响计算。
- **无法导入、真机预览或分享：**当前工具可能拒绝游客占位值；改用本人测试号或正式 AppID，并在微信开发者工具登录有权限的微信号。
- **模拟器提示找不到年度 JSON 模块：**确认已运行 `npm run sync:holidays`，且 `holiday-provider.ts` 导入 `data/holidays/compiled.ts`；微信运行时不直接导入年度 JSON。
- **TypeScript 无法编译：**确认导入的是仓库根目录、开发者工具为稳定版、`useCompilerPlugins` 包含 `typescript`。
- **CLI 提示服务端口关闭：**在开发者工具“工具 → 设置 → 安全设置”中开启“服务端口”，然后重试 CLI 导入；也可从“项目 → 导入项目”手动选择仓库根目录。
- **历史为空：**输入变化不会自动保存；需主动保存、复制成功或点击分享结果。历史只在当前微信本地存储，清理微信数据后不可恢复。

## V1.1.0 数据分析

三个顶部 Tab 对应独立页面，微信基础页面分析可按路径查看人数、次数和时长。自定义事件使用 wx.reportEvent，基础库要求 2.14.4 或以上。账号管理员需在当前 AppID 配置事件、核对隐私指引，并使用体验版验证入库。[事件字典](docs/ANALYTICS.md) · [后台配置与验收](docs/WEDATA_SETUP.md)

版本状态与未验证事项见 `docs/TASKS.md` 和 `docs/RELEASE_CHECKLIST.md`。
