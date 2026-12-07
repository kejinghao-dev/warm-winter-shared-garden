# 一起开花（微信小程序历史版本）

两个人的小小花园。两个人扫同一张花园卡，就会进入同一座双人花园，领养一株由这张二维码随机绑定的植物，每天浇水、施肥，看它从种子长到盛放。

这是一个可直接导入微信开发者工具的微信小程序项目，后端使用微信云开发（CloudBase）。项目包含完整的页面、云函数、云数据库设计、批量小程序码生成和一套可维护的植物视觉素材。

![一起开花界面预览](docs/preview.png)

## 已实现

- **一码一座双人花园**：每个 8 位花园口令绑定一座花园，最多两位照料人。
- **12 种随机植物**：每张花园卡生成时抽取一种植物，包含花、草、果三类，普通 / 稀有 / 珍藏三种稀有度。
- **5 个成长阶段**：种子 → 萌芽 → 展叶 → 含苞 → 盛放，每种植物都有 5 张独立插画。
- **每日浇水 / 施肥**：每人每天各一次，云函数事务校验，客户端无法伪造成长。
- **双人默契**：同一天两个人都照顾过植物，额外获得成长与 1 点默契。
- **双人状态可见**：能看到 TA 今天是否浇过水、施过肥，以及花园最近的照顾记录。
- **不焦虑的养成**：植物不会枯死，错过几天只是长得慢一点。
- **花房图鉴**：记录已经遇见的植物，未遇见的会显示为剪影。
- **个人资料**：昵称 + 8 个预设小花头像，不读取微信头像和手机号。
- **运营后台**：批量生成花园卡、导出 CSV、保存小程序码、单张重试二维码、追加批次。
- **安全边界**：数据库默认拒绝客户端直读直写，OpenID 只在云函数内使用。

## 视觉与交互

首页是“我们一起养的花园”列表；花园卡首页用大幅植物生长场景作为主视觉，下方是双人照料卡、成长进度和今天的照顾入口。领养页会先揭晓这张卡对应的植物，再让第一位用户发起、第二位用户加入。

植物插画与头像都在 `miniprogram/assets/` 内，不依赖外部 CDN。插画源文件可以通过 `tools/generate-assets.js` 重新生成。

## 项目结构

```text
.
├─ miniprogram/                 # 小程序端
│  ├─ pages/
│  │  ├─ home/                  # 我的花园列表
│  │  ├─ adopt/                 # 扫码领养页
│  │  ├─ garden/                # 双人花园详情
│  │  ├─ handbook/              # 花房图鉴
│  │  ├─ me/                    # 我的
│  │  ├─ profile/               # 昵称 / 头像
│  │  ├─ join/                  # 输入花园口令
│  │  └─ admin/                 # 运营管理工作台
│  ├─ components/plant-scene/   # 可复用植物场景
│  ├─ data/plants.js            # 运行时植物目录
│  ├─ assets/                   # 植物、头像、图标
│  └─ config/env.js             # 云环境配置
├─ cloudfunctions/
│  ├─ garden/                   # 领养、加入、照顾、图鉴、个人资料
│  └─ admin/                    # 批量建卡、生成小程序码、批次管理
├─ design/plants.js             # 植物设定与插画参数的源文件
├─ tools/                       # 素材生成、逻辑测试、静态校验
├─ docs/                        # 部署、数据库、运营说明
└─ project.config.json
```

## 快速开始

### 1. 导入项目

1. 在微信公众平台注册一个**小程序**，拿到 AppID。
2. 用微信开发者工具导入本目录。
3. 把 `project.config.json` 里的 `appid` 改成你的 AppID，或在开发者工具的项目设置里填写。
4. 开通云开发，创建一个云环境。
5. 把云环境 ID 填到 [miniprogram/config/env.js](miniprogram/config/env.js) 的 `CLOUD_ENV`。

`touristappid` 只用于打开界面，不能调用云函数。要真正跑通双人流程，必须使用自己的 AppID 和云环境。

### 2. 建数据库

在云开发控制台创建这些集合：

```text
gardens
codes
garden_members
users
care_logs
code_batches
```

所有集合都设置为**所有用户不可读写**。小程序只通过云函数访问数据，云函数使用管理员权限，不把数据库直接暴露给客户端。

索引、字段和权限的完整说明见 [docs/DATABASE.md](docs/DATABASE.md)。

### 3. 部署云函数

在微信开发者工具里：

1. 右键 `cloudfunctions/garden` → **上传并部署：云端安装依赖**。
2. 右键 `cloudfunctions/admin` → **上传并部署：云端安装依赖**。
3. 给 `admin` 云函数配置环境变量：

```text
ADMIN_OPENIDS=你的OpenID,另一位管理员的OpenID
QR_ENV_VERSION=trial
ALLOW_ANY_ADMIN=false
```

`ADMIN_OPENIDS` 是逗号分隔的 OpenID。第一次不知道自己的 OpenID 时，可以：

- 在 `admin` 云函数环境变量里临时设置 `ALLOW_ANY_ADMIN=true`；
- 重新部署后，从「我的 → 花园管理」进去，复制页面显示的 OpenID；
- 把 OpenID 填进 `ADMIN_OPENIDS`，把 `ALLOW_ANY_ADMIN` 改回 `false`，再次部署。

`QR_ENV_VERSION` 决定生成的小程序码打开哪个版本：

- `trial`：体验版，适合上线前测试；
- `release`：正式版，适合印在实体卡片上；
- `develop`：开发版，仅开发者工具 / 开发版可用。

建议 `admin` 云函数的超时时间设置为 **60 秒**，`garden` 保持默认或 20 秒。

### 4. 生成第一批花园卡

1. 进入「我的 → 花园管理」。
2. 填写批次名称，选择数量（可一次排 120 张，后台自动按 12 张一组生成）。
3. 点击「种下这一批花园卡」。
4. 生成完成后，每张卡片会显示植物、花园口令和小程序码。
5. 点小程序码可以保存到相册，或点「复制当前页 CSV」导出这一页的卡片数据。

批量生成、打印排版和活动使用建议见 [docs/OPERATIONS.md](docs/OPERATIONS.md)。

### 5. 测试两个人的流程

因为同一个微信账号第二次扫同一张码会被识别为“已经加入”，测试两个人需要：

- 用两个不同的微信账号分别扫码；或
- 在开发者工具里用一个账号领养，再用真机 + 另一个微信账号扫码加入。

第一人扫码后会进入等待状态；第二人扫码并加入后，两边都会看到对方，才能开始浇水施肥。

## 规则与数据

### 成长规则

| 行为 | 成长值 |
| --- | ---: |
| 浇水 | 1.2% |
| 施肥 | 1.5% |
| 当天两人都照顾过，额外默契奖励 | 0.8% |

百分比以 0–100% 展示。双方每天都完成浇水 + 施肥时，大约 **17 天** 长到盛放；只有一个人照顾会明显更慢，但不会失败。

### 时间

每日重置按 `Asia/Shanghai`（UTC+8）计算，逻辑在 [cloudfunctions/garden/core.js](cloudfunctions/garden/core.js) 的 `dayKey()` 中。修改时区只需要改 `DAY_OFFSET_MS`。

### 二维码和植物

每个二维码对应一个 `scene`，scene 就是 8 位花园口令。花园卡在生成时就完成植物抽取，之后不管多少人扫，看到的都是同一株。一个批次会循环洗牌植物列表，保证相邻卡片尽量不同；超过 12 张时植物会重新组合。

如果业务需要“每张二维码对应完全不同的植物”，可以把 `design/plants.js` 扩展到更多品种，或为同一品种增加不同花色变体。

## 扩容说明

这个项目按“很多对两个人”设计，而不是“一个二维码容纳很多人”：

- 1 张花园卡 = 1 座花园 = 最多 2 位照料人；
- 1,000 位参与者 = 500 张花园卡；
- 云函数和数据库可以随请求横向扩容，加入花园和每日照顾都使用事务；
- 后台可以一次排 120 张，重复操作可以生成任意多个批次；
- 每座花园的成员关系单独存储，首页只查询当前用户加入的花园。

当前花园详情页每 15 秒轮询一次，适合常规活动规模。如果要做上万人同时在线，建议把花园详情改为云数据库 `watch` 实时监听，或引入订阅消息 / WebSocket，减少云函数轮询成本。

## 本地校验

需要 Node.js。项目不依赖 npm 包即可运行核心测试和静态校验：

```bash
node tools/test-core.js
node tools/validate.js
```

`test-core.js` 覆盖：

- UTC+8 日期边界；
- 成长阶段阈值；
- 每日浇水 / 施肥去重；
- 双人默契加成；
- 连续天数与断签重置；
- 客户端公开数据不泄漏 OpenID；
- 成长上限与约 17 天盛放模拟。

`validate.js` 会检查页面文件是否齐全、JSON 是否合法、WXML 标签是否闭合、素材引用是否存在。

## 自定义

### 换植物文案 / 增加植物

编辑 [design/plants.js](design/plants.js)，然后重新生成运行时目录和插画：

```bash
node tools/generate-assets.js
```

该脚本需要 `sharp`。素材已经生成并提交，日常改文案不需要重新生成图片；只有新增植物或改插画参数时才需要。

### 改成长速度

修改 [cloudfunctions/garden/core.js](cloudfunctions/garden/core.js) 顶部的：

```js
const WATER_GAIN = 12
const FERTILIZER_GAIN = 15
const SYNC_BONUS = 8
```

成长总上限是 1000（对应 100%）。

### 改视觉

- 页面配色：`miniprogram/app.wxss` 和各页面 `.wxss`；
- 植物插画：`tools/art.js`；
- 小程序码线条颜色：`cloudfunctions/admin/index.js` 的 `lineColor`；
- 分享封面：`miniprogram/assets/ui/share-cover.png`。

## 已知边界

- 当前仓库没有绑定真实 AppID / 云环境，无法在本地直接完成微信端联调；核心逻辑和静态结构已用 Node 测试校验。
- 小程序码生成依赖 `wxacode.getUnlimited` 权限和有效页面版本。未发布时请用 `trial`；正式印刷前先发布，再切到 `release` 重新生成。
- 未实现订阅消息提醒。若要每天提醒对方来浇水，需要在小程序后台申请订阅消息模板，再增加 `wx.requestSubscribeMessage` 与云函数发送逻辑。
- 没做删除花园 / 退出花园。双人关系一旦建立，当前设计是保留共同记录；如果需要退出机制，建议新增“解除关系”并保留只读花园。

## 部署文档

- [docs/DEPLOY.md](docs/DEPLOY.md)：从零部署的逐步清单
- [docs/DEPLOY_AND_USE.md](docs/DEPLOY_AND_USE.md)：部署、发布、发卡和用户使用说明
- [docs/DATABASE.md](docs/DATABASE.md)：集合、字段、索引、安全规则
- [docs/OPERATIONS.md](docs/OPERATIONS.md)：批量发卡、打印、活动运营与扩容

## 网页版 MVP

仓库里另有一个独立的网页版原型，面向“线下寄信 + 扫码双人共养”的活动：

```text
web/
```

它使用 Node.js + SQLite，不依赖 npm 包，内置纯 JS 二维码生成：

```bash
cd web
node server.js
```

打开：

```text
http://localhost:3000
http://localhost:3000/admin
```

管理员密钥默认是 `bloom-admin-2026`。网页版包含 24 种植物（12 花 + 12 草）、用户自选花/草、1000 张二维码生成、先后绑定、多花园、7 天揭晓和纪念证书。

网页版的部署、分享和限制见 [web/README.md](web/README.md)。

如果只想先看界面，可以直接在微信开发者工具里导入项目，使用 `touristappid` 浏览静态页面；所有云端操作会提示未连接，这是预期行为。
