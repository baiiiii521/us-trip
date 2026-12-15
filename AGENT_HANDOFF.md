# 接手提示词（给本地 agent）

你要接手继续开发「美东圣诞篮球行」网站。先读 README.md 和本文件，再动手。回复和界面文案用中文，每一处英文面向用户的内容都要有对应中文。

## 项目
- 仓库：https://github.com/baiiiii521/us-trip（私有，main 分支）
- 线上：https://trip.byb521.com （硅谷 43.153.33.188 是主入口，49.233.168.199 是国内节点，两条线路内容一致；HTTPS 证书到 2027-02-03）
- 用途：2 人，2026-12-18 至 12-31，波士顿 → 华盛顿 → 费城 → 纽约 → 洛杉矶，看 NBA 圣诞球赛。移动端优先，旅途中用。
- 技术：Vite 6 原生 JS 单页应用，哈希路由，无框架。测试：`npm test`（node:test，66 项）。构建：`npm run build`。单文件版：`npm run build:single`。

## 目录
- `src/data/`：行程（days.js 的 buildDays(state)）、景点 pois.js（66 个）、球赛 games.js、机票 flights.js、住宿 hotels.js、交通 legs.js、路线几何 map-geo.js、订单格子 bookings.js、大字卡 travelcards.js
- `src/lib/`：纯函数和浏览器能力（calc、today、weather、money、sync、exif、recap、sharecard、notify、pwa、storage、geo、route）
- `src/views/`：home days guide tickets money more wallet cards memories info；`src/components/`：shell、settings、poi-sheet、gameday、trip-route 等
- `src/main.js`：路由、弹层、事件委托（ACTIONS、FORMS）。新交互都走 data-action / data-form
- `src/state.js`：状态存 localStorage（键 hoops-trip-v3）。可同步记录都带更新时间 u，删除写 `{del:true,u}`，合并取较新（lib/sync.js）。照片和订单附件在 IndexedDB，不同步
- `api/sync.js`：云同步接口（密文）；`deploy/`：trip.byb521.com 发版脚本、nginx、systemd、sync 服务；`public/`：sw.js、manifest、图标、行程 PDF
- `scripts/verify-network.mjs`：联网核对景点照片 / Open-Meteo 天气 / Frankfurter 汇率，缺一项退出码 1
- `video/`：介绍视频源码（huashu 流程）；`video/out/` 不在 git 里

## 必须遵守
- **证件和订单（#vault，查询密码在 private/itinerary.json 的 pin）**：护照号、PNR、票号、酒店确认号、公寓房号、行程单 PDF 由 `scripts/build-vault.mjs` 加密成 `private/vault.enc.json`，`deploy/deploy.sh` 把它传到硅谷 `/var/lib/us-trip-sync/vault.enc.json`（不在网站目录）。`/api/vault` 只比对密码证明并限速（同 IP 15 分钟 5 次、全站 1 小时 20 次）。手机本机只缓存密文。附件放 `private/files/`。
- **提交前跑 `git status`，新建的文件要 `git add`。** 2026-11-07 那次提交漏了 flights.js、hotels.js、map-geo.js（原因：.gitignore 的 `data/` 把 src/data/ 也忽略了，已改成 `/data/`），GitHub 上的 main 一度无法构建（11-14 已重建，flights/hotels 的人民币金额是按房价换算的约数，以携程订单为准）。
- **个人信息不进仓库、不进 public/。** 护照号、PNR、票号、订单号、邮箱、公寓房号放在 `private/itinerary.json`（已 gitignore，格式见 `private/itinerary.example.json`）。`tests/drive.test.js` 会扫描 src/、public/、scripts/，发现这些号码就失败。生成的行程单 PDF 只存在电脑和订单夹，不放网站。
- 交通（2026-11-14 起）：默认 `state.rent = 'jfk'`——已订 Sixt（宝马 X5 级 SUV），12/18 13:00 JFK 取车、12/24 13:00 在曼哈顿下城 Sixt Battery Park（20 Morris St）还车，四段城际全自驾。门店营业时间两个来源不一致（携程 07:00–18:00；Sixt 官网节假日 07:30–13:00），所以 12/24 计划 12:00 还车，测试锁住了 12:30 前；`bos`=12/18 坐火车、12/21 波士顿取车；`none`=原来的火车/大巴。自驾数据在 `src/data/drive.js`，页面在 `#drive`。纽约住 AVA Fort Greene（343 Gold St, Brooklyn），房号只放订单夹。
- 视觉：taste-skill 规则——中性色加唯一强调色 #C04A0A，不用紫色，正文 16px，间距按 4px 倍数，动效克制并尊重 reduced-motion。不要新增颜色，用 tokens.css 的变量。
- 新增状态要决定是否同步；同步的集合加进 `SYNC_KEYS`，并为 mergeDocs 补测试。
- 改行程内容后跑 `npm test`：有测试检查每个行程里的票都有对应订单格子。
- 12/20 已固定为方案 C（看凯尔特人 20:00，12/21 早上南下），`state.plan` 恒为 'C'，不再有 A/B/C 三选一。自驾下 12/21 07:30 出发、中午停纽黑文（耶鲁 + Frank Pepe 披萨，2026-11-16 加），18:00 前后到华盛顿；前一晚 22:30 散场，行程里已有风险提示。
- 不要把密钥、口令写进仓库。云同步口令只存本机。
- 离线：`public/sw.js` 的 `MEDIA_HOSTS` 必须列出照片实际用的域名。维基 `pageimages` 现在返回 `thumb.wikimedia.org`（不是 `upload.wikimedia.org`），漏了就会出现"在线有图、离线全没"。改了缓存内容就升 `VERSION`。

## 已完成
每日行程、景点图鉴、机票与住宿、路线图、火车/大巴切换、买票链接、预算；今天模式、天气和暴雪预案、订单夹、球赛日卡片、英文大字卡、记账和两人结算、景点打卡、PWA 离线、出发提醒、两人同步（同步码 + 加密云同步）、回忆（照片导入、回忆视频、每日分享卡）、12/30 住宿切换。

## 已在真实网络验证（2026-11-07）
1. 景点照片：66/66 有图、66/66 带许可信息。补过 4 个：MIT 大圆顶改用 `Killian_Court`，威尼斯海滩改用 `Venice_Beach_Boardwalk`，NBA Store 补 `NBA_Store`；华尔街铜牛条目首图是非自由版权（美国对雕塑没有全景自由），改走 Commons 指定文件 `Shooting Charging Bull.jpg`（pois.js 的 `photoFile` 字段，photos.js 会读它的缩略图和作者/许可）。
2. 天气与汇率：Open-Meteo 5 城 × 16 天正常；汇率原来打 `api.frankfurter.app`，它会 301 跳到 `.dev` 且跳转响应不带 CORS 头，浏览器里必然失败，已改成 v2 端点 + v1 兜底。
3. 离线：线上 HTTPS 首次访问后断网重载，总览 / 行程 / 订单夹 / 大字卡全部可用，66 张景点照片来自缓存。
4. 提醒：授权后 Service Worker 的 `showNotification` 可用；排程逻辑有测试（60 / 15 分钟前、24 小时窗口），页面每分钟重排一次，事件进入窗口后仍会响。iPhone 仍需"添加到主屏幕"，页面被系统杀后台就不会响——浏览器限制，不是 bug。
5. 回忆视频：Chrome 上 MediaRecorder 支持 mp4(avc1) 和 webm，录制管线（canvas.captureStream + MediaRecorder）实测出片，mp4 优先有测试。iPhone 真机录制还要出发前亲手试一次。

## 待办（按优先级）
1. 出发前一周核对：车次时间、球赛开球时间、票价、景点开放时间（content.js 里有核对日期）。
2. 12/30 默认仍是"机场过夜"，设置里可切到机场酒店；用户倾向未定，不要擅自改默认。
3. 真机走一遍：手机上操作记账、订单夹、大字卡全屏、同步码来回同步、回忆视频录制。
4. 可选：把介绍视频放进网站"更多"页。`video/out/` 现在不存在（成片没进 git），要先重新渲染或找回成片才能做。
5. 真机清单见 `DEVICE_CHECKLIST.md`。

## 球赛核对状态（2026-11-14）
6 场全部按 ESPN 各队赛程页核对过（美东时间）：12/20 凯尔特人 vs 活塞 20:00、12/22 奇才 vs 猛龙 19:00、12/23 76人 vs 火箭 19:30、12/25 尼克斯 vs 马刺 12:00、12/26 篮网 vs 鹈鹕 18:00、12/27 尼克斯 vs 篮网 18:00（原来写“待定”）。出发前 48 小时用 NBA App 再看一次。

## 今天模式的规则（2026-11-14）
- 时间只要以 `HH:MM` 开头就算数（“10:55 落地”“02:30 叫车”）；“落地”“+2h”“起飞前 5h”不算，夹在两个有时间的条目之间时按顺序列在“接着按顺序”。
- 凌晨 0–5 点：前一天还有没到的凌晨安排（12/30 的 02:30 叫车），仍显示前一天。
- “导航到”按钮依次找：条目的 `nav` 字段 → 景点 → 球馆 → 开车段的目的地酒店 → 取车/还车点；先看下一项及后两项，再看当前项。
- 条目的 `slot` 字段把它挂到订单夹格子上（航班用），出现在“今天要出示的订单”里。
- 提醒除了城际交通和球赛，还包括取车、起飞、叫车去机场、到柜台；开车的前一晚 21:00 提醒看天气（`lib/tools.js` 的 driveEves）。

## 旅途小工具（2026-11-14，`src/lib/tools.js`，测试在 `tests/tools.test.js`）
- 结账计算：花费 → 记账页顶部。税率表 `TAX`（餐馆账单，估算值），小费按税前算，“按总额记一笔”直接进账本。
- 紧急情况 `#sos`（`views/sos.js`、`data/sos.js`）：911、12308、三个使领馆领保电话（11-14 按官网核对，不一定 24 小时）、酒店电话、租车救援、丢护照步骤、英文求助大字卡。当前城市对应的领馆排第一。
- 今天卡片新增：退房前检查（换住处的早上，勾选存在 `todo` 的 `out-<天>-<项>`，参与同步）、车停在哪（`state.parking[城市]` 存车位文字和定位并同步；照片 IndexedDB kind=parking 只在本机）、今天的花费、紧急情况按钮、下一项的圣诞营业标记。
- 圣诞营业：12/24、12/25 条目的 `xmas: { s: 'open'|'check'|'closed', note }`。11-14 核对：布莱恩公园市集平日 11:00–20:00 开到 2027-01-03；洛克菲勒圣诞树 12/2 点灯、每日亮灯时间官网未公布；中央公园 6:00–次日 1:00。其余标“待确认”，出发前一周再查（Rockefeller、Macy's、MTA 官网会拦自动抓取，要用浏览器看）。

## 发版
```bash
bash deploy/deploy.sh        # 测试 → 构建 → 硅谷 → 经硅谷中转到国内节点 → 线上核对 index.html 哈希
bash deploy/deploy.sh -s     # 只发硅谷（快速预览）
```
Mac 直连 49.233 的 rsync 会卡死（跨境），国内节点必须经硅谷中转，脚本已处理。云同步服务在硅谷 `us-trip-sync.service`（:8796，只存密文），`deploy/sync-server.mjs` 没变就不会重启。

## 界面（2026-11-14）
- 底部导航 5 个：总览、行程、景点、花费、随身（原“更多”）。票务、自驾是“随身”下的子页，旧链接 #tickets、#drive 照常能开。
- 触控区域：按钮 ≥40px，主要控件 44px。不用粗的彩色左竖线（impeccable 检测会报），状态色放在图标或细边上。
- 今天卡片：导航主按钮 → 一行三个常用入口 → 订单 → 可折叠的实时路况、退房清单、停车；花费是一行链接。

## 做事方式
先复现或读代码，再改；每次改动跑 `npm test`、`npm run build`、`node scripts/verify-network.mjs`；界面改动用浏览器在 390×844 手机尺寸截图检查，确认无横向溢出；完成后提交并推送到 main。提交信息用英文祈使句。

## 2026-11-16 行程优化 + 节奏/倒时差/行李清单

- 行程按“不走回头路、看球前留休息、头三天照顾时差”重排：12/19 波士顿从西往东一条线；12/21 自驾中午停纽黑文（`DRIVES.s2.via`，导航带途经点）；12/22 华盛顿下午改成 林肯 → 马丁·路德·金 → 杰斐逊 → 鱼市；12/23 费城先西后东；12/25 球赛后再去唐人街，D 线直达 Dyker Heights；12/26 从曼哈顿一头过桥走回公寓；彩纸试飞从 12/30 挪到 12/29（往年都是 12/29 11:00）；12/31 洛杉矶写了具体时间。
- 每天有 `pace: { km, lv, cut }`（步行公里、强度 1–3、累了先砍哪项），显示在每日行程、首页一览和今天卡片。数据和倒时差、行李清单在 `src/data/wellbeing.js`。
- 资料页多了“行李清单”“倒时差”两个标签；出发前 14 天内首页顶部有出发准备卡片。行李勾选存在 `state.todo`（id 前缀 `pk-`），随两人同步。
- 每日行程改成时间轴样式（`features.css` 末尾）；今天卡片摘要用 `firstSentence`，不再半句截断。
- 没核实到的：Frank Pepe 开门时间（10:30 / 11:00 两种说法）、2026 年彩纸试飞日期、国家圣诞树 2026 年亮灯时间、纽黑文到华盛顿的实际车程（按约 5.5 小时估）。

## 2026-11-17 十个旅途小功能 + 3D 行程片

- 数据在 `src/data/extras.js`，计算在 `src/lib/extras.js`，页面在 `src/views/extras.js`，测试 `tests/extras.test.js`。
- 备注和改时间：`state.notes['<天>@<原定时间>'] = { t, text, u }`，在 `buildDays` 末尾套上（`it.t0` 是原定时间，`it.note` 是备注）；每日行程每项下面有按钮。随两人同步。
- 待确认看板：资料页“待确认”标签，`CONFIRMS`，勾选存 `state.todo`（`cf-` 前缀）。首页今天卡片和待办卡片显示剩余件数。
- 值机：`CHECKINS` 用 UTC 写起飞时间；起飞前 4 天到起飞之间首页显示值机盒子，提醒里加了“可以值机了”。
- 吃什么 `#eats`、离我最近 `#near`（挂在“景点”下）、旅行总结 `#recap`（挂在“随身”下）。坐标是约数，只用来排远近。餐馆营业时间没逐家核实，页面给“看营业时间”按钮。
- 花费页多了“购物清单”（`state.shop`，同步）和“换算”两个标签。
- 两地时钟：真实时间用时区算；预览模式按当地钟点 +13 / +16 小时推北京时间。
- 3D 行程片：源码 `video/intro3d/`（huashu-motion，`om render . --blur` 重新出片）；网站用的是压过的 `public/media/intro.mp4`（720p，4.7MB），出发前在首页，之后在旅行总结页。Service Worker 不缓存 mp4。

## 2026-11-17 微信小程序（名字暂定「行前行后」）

- 目录 `miniprogram/`，AppID `wx678ed2bc735ec846`。首页是旅行列表，点进去是这趟美东旅程；结构按多趟旅行写，但只做这一趟。
- **共用代码**：`node scripts/mp-sync-shared.mjs` 把 `src/data/*`、`src/lib/{calc,today,extras,route,tools,index,geo,exif,money,store}.js`、`src/state.js` 生成到 `miniprogram/shared/`。`shared/` 是生成物，**不要手改**；改内容改 `src/` 那份再跑同步（`--check` 只比对，测试里会跑）。
- **存储层**：`src/lib/store.js` 是一个接口，网页用 localStorage，小程序的同位置换成 `wx.getStorageSync`（由同步脚本写入）。所以 `state.js` 两边共用一份逻辑。
- **上传流水线**：服务器 49.233.168.199，`/opt/node20`（不动系统 node 12）+ `~/us-trip-ci`（miniprogram-ci 2.1.31）。密钥 `~/.mp-ci/private.wx678ed2bc735ec846.key`（600），只在命令里引用路径，不读内容、不进仓库。
  ```bash
  # 在 49.233.168.199 上
  cd ~/us-trip-ci && PATH=/opt/node20/bin:$PATH node scripts/mp-upload.mjs \
    --key ~/.mp-ci/private.wx678ed2bc735ec846.key --version 0.2.0 --desc "..." 
  ```
  产物 `.mp-out/preview.png`（其实是 jpg），预览码约 25 分钟有效。上传失败多半是 IP 白名单或密钥不对。
- **代码怎么同步到服务器**：Mac 直连 49.233 rsync 会卡死，必须经硅谷中转（和 `deploy/deploy.sh` 一个道理）：`rsync miniprogram/ silicon:/tmp/us-trip-mp/ → silicon 上再 rsync 到 49.233:~/us-trip-ci/miniprogram/`。
- **已做**：旅行列表、今天卡片（两地时钟/现在·下一项/倒计时/导航主按钮/时间轴/节奏）、14 天行程（日期条、球类/取还车/城际/圣诞标记、可切三种租车方案）、景点图鉴 68 个 + 详情（导航用 `wx.openLocation`，没有坐标就复制英文地址）、吃什么 34 家（按城市分组、一键导航）、花费（只读预算：总数/人均/分类占比/明细）、随身（911、12308、三家领馆电话可直接拨、方案设置、租车信息）。
- **没做**：记账 + 两人 AA、订单夹、证件包（小程序没有 WebCrypto，PBKDF2 + AES-GCM 与现有密文的兼容还没验证）、两人同步、订阅消息（要后端存 openid）、维基照片（国外域名，必须经 `/api` 中转）、回忆/分享卡、大字卡、票务、自驾页、提醒。
- **域名**：`trip.byb521.com` 已加进小程序的 request 合法域名（2026-11-17 由 Barry 在后台添加，说明备案没问题）。正式版要把 `project.config.json` 的 `urlCheck` 打开。
- **测试**：`npm test` 105 项，含小程序代码包的隐私扫描（规则在 `scripts/private-patterns.json`，和网站那份同一个文件）、结构检查、共用代码是否同步、今天卡片的日期逻辑。

## 2026-11-17 小程序设计系统：地铁线路图（替换掉之前 Apple 那套）

Barry 说旧样子「太素、像表格、东西不好找」，让新设计不必守旧规范；两轮选风格后定了「地铁线路图」。完整规则在根目录 `DESIGN.md`（令牌在 `miniprogram/app.wxss` 的 `page {}` 变量里）。要点：
- 午夜蓝 #0E1A3A 做顶栏和线路区，瓷白做阅读区；五城线色 波士顿 #2FB36B / 华盛顿 #E63A3A / 费城 #2F6BFF / 纽约 #FFC233 / 洛杉矶 #19B5C9，只画线和站点。
- 琥珀 #FFC233 是唯一的操作色；911 用红。
- 所有页面都用 `top-bar` 组件（不再用系统导航栏）。
- 今天页的「现在」按行程所在地的钟点算（美东 UTC−5，洛杉矶 UTC−8），和三地时钟、城市图早晚切换同一个来源。
- 城市图：白天实拍、晚上 codex 夜景，放在 trip.byb521.com/media/mp/（`node scripts/mp-media.mjs` 生成，随网站发版）。
- 电脑端预览：`node scripts/mp-preview.mjs [页面…]`，截图在 `mp-preview/shots/`（不进仓库）；`NOW=2026-12-22T15:00Z` 假装是旅途中某个时刻（用 UTC 写），`FULL=1` 出整页长图。
- 守门测试：`tests/mp-design.test.js`。
- 还没做：订单夹按日期分段画成线路。
- 节日彩蛋（2026-11-17）：美东 12/24 平安夜整套换松针绿、12/25 圣诞节换酒红，顶栏挂彩灯、全屏下雪，首页和今天页当天第一次打开弹贺卡（codex 节日图）。逻辑在 `miniprogram/lib/festive.js`，`app.js` 包了一层 Page 把 `festive` 塞进每页，每页第一行 `<page-meta page-style>` 盖配色；组件 `components/festive`。预览：`NOW=2026-12-24T22:00Z node scripts/mp-preview.mjs today`。
- 图上不再标「AI 示意图」（Barry 2026-11-17 要求）；真实照片的作者署名保留（许可要求），首页底部那行说明还在。

## 2026-12-16 三家酒店改订（只改了网站，小程序暂不同步）

- 波士顿：Hampton Inn（811 Massachusetts Ave）→ DoubleTree by Hilton Boston Bayside，240 Mt Vernon St（多切斯特，红线 JFK/UMass 站走 5 分钟），停车约 $27/天。
- 华盛顿：Hilton Garden Inn U.S. Capitol 不变（房型两张大床）。
- 费城：Wyndham（400 Arch St）→ Live! Casino & Hotel，900 Packer Ave（南费城体育场区，76人主场走 15 分钟，住客免费停车）。12/23 行程按新位置重排：先停车，宽街线去市中心，散场走回酒店；独立厅定时票改订 14:30 前后。
- 订单号、确认号只在 `private/itinerary.json` 的 hotelRefs（随证件包加密上服务器），不进仓库。
- Barry 要求小程序先不改：`miniprogram/.sync-hold` 写了原因，`tests/miniprogram.test.js` 的同步检查因此跳过。小程序要跟上时删掉该文件、跑 `node scripts/mp-sync-shared.mjs`，并改 `miniprogram/pages/days/days.js` 的 HOTEL_LL 坐标。
- 打印版行程单：`node scripts/print-itinerary.mjs` → `print/美东行程单.pdf`（中文 A4，不印确认号）。
