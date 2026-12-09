# Quantumult X 版（buyikun 1208-2 转换）

把 buyikun 的 Loon 插件「弹幕本地优先」构建 1208-2（`Plugin/Loon/danmu.lpx` + `danmu.js`）转换成 Quantumult X 原生形式：

- 核心逻辑与原版相同：虚拟地址模式，播放器填虚拟地址后，search/match/comment 全部由脚本用手机本地网络从爱奇艺、优酷、腾讯、芒果 TV、哔哩哔哩五源直取弹幕（本仓库另行合入了人人视频源，共六源）；本地未命中时可按回源地址（自建 danmu_api）代取。
- 转换层：核心用的 Loon `$httpClient` / `$persistentStore` 被桥接到 QX 原生 `$task.fetch` / `$prefs`，含 B 站弹幕所需的二进制 `bodyBytes` 支持。
- 设置方式与 YouTubeBlock 相同：全部设置是一段 JSON，存放在 QX 数据键 **`DanmuLocal`** 中，首次运行自动写入默认值。QX 的「数据」详情页只能查看不能编辑，所以改设置请在 QX 开启状态下用 Safari 打开 **`https://api.dandanplay.net/settings`**（虚拟域名在 Safari 里可能因回环地址/Private Relay 绕过 QX 而打不开，故设置页挂在真实域名上；`danmu.127.0.0.1.sslip.io/settings` 也保留了同样的入口）：脚本会返回一个 JSON 设置页（由 `danmu-settings.js` 提供），改完点「保存」即存回 `DanmuLocal`，下一次请求生效。可改项：源开关 `"直连"/"代理"/"关闭"`、回源地址 `ApiBase`、弹幕上限、合并相同弹幕、点赞标记、随机颜色、Redis 云缓存、TMDB 令牌等。脚本 URL 的 `#` 参数仍可覆盖初始默认值。

## 导入

远程重写配置：

`https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-1208/danmu.conf`

播放器弹幕源填 `https://danmu.127.0.0.1.sslip.io`。启用前请关闭其他弹幕重写（包括本仓库 `quantumult-x/` 的 1204-24 旧版），避免两套脚本同时接管同一请求。

## 与本仓库其他版本的关系

- `quantumult-x/`：1204-24 核心 + 人人视频源的 QX 版（参数写在 conf 的 URL `#` 后缀里）。
- `qx-1208/`（本目录）：buyikun 最新 1208-2 的 QX 转换版（虚拟地址模式，设置存 QX 数据 JSON），并合入了 `quantumult-x/` 版的人人视频 provider，共六源；`RenrenMode` 默认直连，人人视频请求固定走本地直连（同 1204-24 版的实现）。
- 尚未经过 SenPlayer 实机验收。
