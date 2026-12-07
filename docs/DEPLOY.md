# 从零部署

这份清单假设你已经有微信小程序 AppID，并安装了微信开发者工具。

## 1. 准备小程序

1. 在微信公众平台注册小程序，完成主体认证。
2. 在「开发管理 → 开发设置」拿到 AppID。
3. 把 AppID 填到 `project.config.json` 的 `appid`。
4. 在「开发管理 → 开发设置 → 服务器域名」里不需要配置额外域名；项目使用云开发，不请求外部 HTTP 接口。

## 2. 创建云环境

1. 用微信开发者工具导入本目录。
2. 点击顶部「云开发」，创建一个环境，例如 `bloom-prod`。
3. 复制环境 ID，填入 [miniprogram/config/env.js](../miniprogram/config/env.js)：

```js
module.exports = {
  CLOUD_ENV: '你的环境ID',
  GARDEN_FUNCTION: 'garden',
  ADMIN_FUNCTION: 'admin'
}
```

4. 在开发者工具里点击「编译」，确认没有初始化错误。

## 3. 创建集合和索引

在云开发控制台创建：

```text
gardens
codes
garden_members
users
care_logs
code_batches
```

所有集合权限选择 **所有用户不可读写**。

按 [DATABASE.md](DATABASE.md) 中的索引表添加复合索引。至少先加：

- `garden_members`: `openid` 升序 + `joinedAtMs` 降序；
- `care_logs`: `gardenId` 升序 + `createdAtMs` 降序；
- `codes`: `batchId` 升序 + `createdAtMs` 升序。

## 4. 部署云函数

在开发者工具的资源管理器里：

1. 右键 `cloudfunctions/garden` → **上传并部署：云端安装依赖**。
2. 右键 `cloudfunctions/admin` → **上传并部署：云端安装依赖**。
3. 打开云开发控制台 → 云函数 → `admin` → 配置：
   - 超时时间：60 秒；
   - 环境变量：

```text
ADMIN_OPENIDS=你的OpenID
QR_ENV_VERSION=trial
ALLOW_ANY_ADMIN=false
```

4. `garden` 云函数建议超时时间 20 秒。

云存储里建议把 `qrcodes/` 目录设置为「所有用户可读，仅管理员可写」。花园卡二维码本身是公开分发的图片，后台会通过临时 URL 预览，并用 fileID 保存到相册。

### 第一次拿到自己的 OpenID

如果还不知道 OpenID：

1. 给 `admin` 云函数临时加 `ALLOW_ANY_ADMIN=true`；
2. 重新部署；
3. 打开小程序「我的 → 花园管理」；
4. 页面会显示你的 OpenID，点击复制；
5. 把 OpenID 填入 `ADMIN_OPENIDS`，删掉或改回 `ALLOW_ANY_ADMIN=false`；
6. 重新部署。

## 5. 首次预览

1. 在开发者工具里编译。
2. 进入「我的」→「花园管理」。
3. 如果显示“需要一点权限”，按页面上的步骤配置 OpenID。
4. 创建一个 12 张的测试批次。
5. 生成后查看卡片列表。二维码图片会保存在云存储 `qrcodes/<batchId>/<code>.png`。

### 二维码版本

`QR_ENV_VERSION` 决定扫小程序码打开哪个版本：

| 值 | 用途 |
| --- | --- |
| `trial` | 体验版，上线前测试 |
| `release` | 正式版，印刷给用户 |
| `develop` | 开发版，仅开发者可用 |

如果使用 `trial`，需要先在开发者工具里上传体验版，并把测试人员加入体验成员。正式印卡前，先发布正式版，再把 `QR_ENV_VERSION` 改成 `release` 并重新生成二维码。

## 6. 双人联调

1. 微信账号 A 扫第一张测试卡 → 点击领养 → 进入等待状态。
2. 微信账号 B 扫同一张卡 → 点击一起照顾 → 进入同一座花园。
3. 两个账号分别浇水和施肥，确认：
   - 自己第二次操作会被提示“今天已经做过”；
   - 对方的状态会更新；
   - 两人都操作后出现“默契 +1”；
   - 花园记录出现两条不同操作人的日志。

如果 B 扫码后看到“已经有两位照料人了”，说明这张卡已被其他账号占用，换一张未领养的测试卡。

## 7. 发布前检查

- [ ] `CLOUD_ENV` 已改成正式环境；
- [ ] `ADMIN_OPENIDS` 只包含运营人员；
- [ ] `ALLOW_ANY_ADMIN` 为 false；
- [ ] 所有集合是“所有用户不可读写”；
- [ ] 三个复合索引已建立；
- [ ] 用正式版重新生成二维码；
- [ ] 打印一张测试卡，用两个不同微信实际扫一次；
- [ ] 检查小程序隐私协议与用户隐私保护指引（本产品只使用昵称、头像预设，不采集手机号、位置、微信头像）；
- [ ] 确认分享图 `miniprogram/assets/ui/share-cover.png` 符合你的品牌。

## 8. 常见问题

### 云函数报 `collection not exists`

先在控制台创建对应集合，再重试。

### `wx.cloud.callFunction` 超时

检查 `admin` 云函数超时时间是否设置为 60 秒。批量生成 60 张会拆成 5 次调用，每次最多 12 张。

### 小程序码生成失败

- 检查 `admin/config.json` 是否存在 `wxacode.getUnlimited` 权限；
- 检查 `QR_ENV_VERSION` 是否有对应版本（develop / trial / release）；
- 未发布时使用 `checkPath: false` 可以生成，但扫码可能找不到页面；正式使用前请发布。

### 扫描普通二维码没有反应

本项目使用的是**小程序码**，不是普通链接二维码。必须通过后台生成小程序码，或者从微信聊天里直接打开分享卡片。

### 两个人扫同一张码，第二个人进不来

确认二维码没有被其他账号领养。每张花园卡最多两个人；如果测试时重复使用同一张卡，请重新生成一张。
