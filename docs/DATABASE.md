# 数据库设计

所有数据都通过云函数访问。小程序端不直接读写数据库。

## 集合

### `gardens`

一座双人花园。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | 8 位花园口令，同时作为 doc id |
| `code` | string | 花园口令，冗余便于返回 |
| `plantId` | string | 植物 ID，例如 `moonbell` |
| `batchId` | string | 生成批次 |
| `status` | string | `unclaimed` / `waiting` / `paired` / `revoked` |
| `members` | array | `{ openid, role, joinedAtMs }`，最多 2 个 |
| `growth` | number | 0–1000，除以 10 就是成长百分比 |
| `streak` | number | 连续照顾天数 |
| `careDays` | number | 有照顾记录的总天数 |
| `harmony` | number | 双人默契值 |
| `waterTotal` | number | 总浇水次数 |
| `fertilizerTotal` | number | 总施肥次数 |
| `careTotal` | number | 总照顾次数 |
| `daily` | object | 当前日期的每日状态，见下 |
| `lastCareDate` | string | 最后一次照顾的 UTC+8 日期 |
| `lastCareAtMs` | number | 最后一次照顾时间戳 |
| `lastCareBy` | string | 最后一次照顾的 OpenID |
| `createdAtMs` | number | 建园时间 |
| `pairedAtMs` | number | 第二位成员加入时间 |
| `updatedAtMs` | number | 更新时间 |
| `completedAtMs` | number | 第一次达到 100% 的时间 |

`daily` 结构：

```json
{
  "date": "2026-10-17",
  "water": ["openid-a"],
  "fertilizer": ["openid-b"],
  "participants": ["openid-a", "openid-b"],
  "synced": true
}
```

### `codes`

二维码卡片与花园的映射。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | 8 位花园口令 |
| `code` | string | 花园口令 |
| `gardenId` | string | 对应的花园 `_id` |
| `batchId` | string | 批次 ID |
| `plantId` | string | 生成时抽到的植物 |
| `createdAtMs` | number | 生成时间 |
| `createdBy` | string | 管理员 OpenID |
| `revoked` | boolean | 是否作废 |
| `qrFileId` | string | 云存储中的小程序码 fileID |
| `qrError` | string | 小程序码生成失败时的错误摘要 |

### `garden_members`

用户和花园的关系，用于首页按当前用户查询。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | `${gardenId}_${openid 的短哈希}`，控制在 32 字符以内 |
| `gardenId` | string | 花园 ID |
| `openid` | string | 用户 OpenID |
| `role` | string | `creator` / `partner` |
| `joinedAtMs` | number | 加入时间 |
| `nickname` | string | 加入时的昵称快照，仅后台排查用 |
| `avatarId` | string | 加入时的头像 ID 快照，仅后台排查用 |

### `users`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | OpenID |
| `nickname` | string | 花园昵称，1–12 个字符 |
| `avatarId` | string | `a1`–`a8` |
| `createdAtMs` | number | 创建时间 |
| `updatedAtMs` | number | 更新时间 |

### `care_logs`

照顾流水。doc id 使用 `${gardenId}_${openid + 日期 + 动作的短哈希}`；同一天是否重复由花园 `daily` 中的用户数组和云函数事务判断。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | 幂等键 |
| `gardenId` | string | 花园 ID |
| `openid` | string | 操作人 |
| `type` | string | `water` / `fertilizer` |
| `dateKey` | string | UTC+8 日期 |
| `gain` | number | 本次成长值，包含默契奖励 |
| `syncBonus` | number | 本次默契奖励，0 或 8 |
| `createdAtMs` | number | 操作时间 |

### `code_batches`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `_id` | string | 批次 ID |
| `name` | string | 批次名称 |
| `createdBy` | string | 管理员 OpenID |
| `createdAtMs` | number | 创建时间 |
| `updatedAtMs` | number | 更新时间 |
| `count` | number | 本批次总卡片数 |
| `status` | string | `generating` / `ready` / `partial` |
| `plantCounts` | object | 各植物出现次数 |

## 索引

在云开发控制台 → 数据库 → 选择集合 → 索引管理 中添加：

### `garden_members`

| 字段 | 排序 |
| --- | --- |
| `openid` | 升序 |
| `joinedAtMs` | 降序 |

用于首页按用户查询最近加入的花园。

### `care_logs`

| 字段 | 排序 |
| --- | --- |
| `gardenId` | 升序 |
| `createdAtMs` | 降序 |

用于花园详情读取最近 12 条照顾记录。

### `codes`

| 字段 | 排序 |
| --- | --- |
| `batchId` | 升序 |
| `createdAtMs` | 升序 |

用于后台按批次分页查看卡片。

### `code_batches`

| 字段 | 排序 |
| --- | --- |
| `createdAtMs` | 降序 |

### 单字段索引

`gardens.status` 用于后台统计；如果控制台没有自动建立，也可以补一个升序索引。`gardens._id` 与 `codes._id` 是主键，不需要额外索引。

## 安全规则

每个集合都设置为**所有用户不可读写**：

- 云函数使用管理员权限访问数据库；
- 小程序端不直接读数据库，因此不需要给客户端开放权限；
- 云函数返回给客户端的花园数据会移除 OpenID，只返回昵称、头像和 `isMe` 标记；
- 每天是否能浇水 / 施肥由服务端根据 OpenID 和日期判断；
- 同一用户同一天同一动作的 `care_logs` doc id 是固定的，重复请求会被事务拒绝。

如果使用安全规则文件，核心思路是：

```json
{
  "read": false,
  "write": false
}
```

在微信云开发控制台直接选择“所有用户不可读写”即可，避免规则语法版本差异。

## 数据保留

花园和照顾记录默认永久保留。若要清理活动数据，建议按 `batchId` 先导出 CSV，再在云控制台按批次处理。不要删除仍有人在使用的花园。
