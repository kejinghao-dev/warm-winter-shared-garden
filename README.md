# 暖冬书信漂流 · 双人共植平台

面向跨校书信漂流活动开发的双人共植 Web/H5 应用。两位参与者扫描同一张活动二维码，共同领养一株神秘花草，连续三天浇水、施肥、晒太阳并积攒能量，最终揭晓植物并生成共同养育证书。

项目包含移动端 H5、注册登录、双人花园、完整花草图鉴、个人信息、活动证书、批量二维码后台，以及一套独立的微信小程序历史实现。

## 在线地址

- 活动页面：<https://yimahuayuan.cn>
- 运营后台：<https://yimahuayuan.cn/admin>

## 核心功能

- 唯一昵称和六位数字密码注册登录
- 二维码领养、双人绑定和第三人拦截
- 12 种花与 12 种草，共 24 种植物图鉴
- 三天成长阶段、每日照顾和 0–100 能量体系
- 双方三天全勤奖励，以及 80 格能量揭晓规则
- 已收集植物彩色点亮，未收集植物灰化展示
- 花园、图鉴、个人信息三栏移动端界面
- 共同养育证书，包含活动主题、学生会 logo 和双方祝福
- 最多 1000 张/批的二维码生成、打印与状态追踪
- HTTPS、账号 Cookie、错误登录限流和 SQLite 数据备份

## 页面预览

| 花园 | 图鉴 | 个人信息 |
| --- | --- | --- |
| ![花园](docs/web/garden.png) | ![图鉴](docs/web/collection.png) | ![个人信息](docs/web/profile.png) |

![共同养育证书](docs/web/certificate.png)

## 技术栈

- 前端：原生 JavaScript、HTML5、CSS3、Canvas
- 后端：Node.js 原生 HTTP 服务
- 数据库：SQLite `node:sqlite`
- 部署：Linux、Nginx、PM2、Let's Encrypt
- 二维码：本地 QR Code 生成器，不依赖外部图片服务
- AI 辅助开发：OpenAI Codex

## Web/H5 项目结构

```text
web/
├─ server.js                 # HTTP 服务、账号、花园和后台 API
├─ config.js                 # 活动、能量与运行配置
├─ plants-source.js          # 24 种植物运行数据
├─ public/
│  ├─ index.html
│  ├─ app.js                 # 注册、领养、花园、图鉴、个人信息与证书
│  ├─ style.css
│  ├─ admin.js / admin.html  # 运营后台
│  ├─ scripts/smoke.js       # 接口级完整流程测试
│  └─ assets/                # 植物插画、学生会 logo
└─ vendor/                   # 内置二维码依赖
```

其他目录：

- `miniprogram/`：早期微信小程序实现
- `cloudfunctions/`：早期微信云开发后端
- `design/`、`tools/`：植物素材与预览生成工具
- `docs/`：部署和运营说明

## 本地运行

需要 Node.js 24 或更高版本。

```bash
cd web
node server.js
```

默认地址：

```text
http://127.0.0.1:3000
```

可用环境变量：

```bash
PORT=3000
DB_PATH=./data/bloom.db
ADMIN_KEY=请设置强随机密钥
PUBLIC_BASE_URL=https://your-domain.example
```

生产环境必须设置独立的 `ADMIN_KEY`，并通过 HTTPS 提供服务。

## 测试

启动本地服务后运行：

```bash
node web/scripts/smoke.js
```

测试覆盖注册登录、唯一昵称、双人绑定、每日任务、能量规则、植物揭晓、二维码生成、第三人访问和专属入口恢复。

## 活动规则

- 每位用户每天可浇水、施肥、晒太阳各一次，每次增加 5 格能量。
- 两位参与者三天全部完成共获得 90 格能量，再获得 10 格全勤奖励，满分 100。
- 绑定时长满三天且总能量达到 80 格后揭晓植物。
- 三天结束后仍不足 80 格则不会揭晓。

## 微信小程序版本

早期小程序及云开发版本的说明已移至 [docs/MINIPROGRAM.md](docs/MINIPROGRAM.md)。当前线上活动使用 `web/` 下的 Web/H5 实现。

## 说明

本项目为深圳大学暖冬漂流活动的学生自发技术实现，仅作为活动工具。活动组织、规则、物资和学生管理由活动主办方负责。
