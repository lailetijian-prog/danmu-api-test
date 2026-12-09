# Loon 本地适配器（测试）

本目录是 `quantumult-x/` QX 本地适配器的 Loon 对应版，形式上与 buyikun 的「弹幕本地优先」Loon 插件相同（`.lpx` + 远程脚本），逻辑与本仓库 QX 版一致：六源（爱奇艺、优酷、腾讯视频、芒果 TV、哔哩哔哩、人人视频），构建 1204-24 核心 + 人人视频 provider。

## 与 QX 版的区别

- 去掉了 QX 兼容层（用 `$task.fetch` / `$prefs` 模拟 Loon API 的垫片），直接使用 Loon 原生 `$httpClient` / `$persistentStore` / `$argument`。
- 参数从 QX 的 URL `#` 后缀改为 Loon 插件的 `[Argument]` 表单，在插件详情页可视化修改。
- MitM 只需 `api.dandanplay.net` 一个域名（默认弹幕服务地址）。

## 导入

在 Loon 里添加插件：

`https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/loon/danmu.lpx`

播放器弹幕源填 `https://api.dandanplay.net`。启用前请先关闭 QX 版 danmu-local 或其他弹幕插件，避免两套脚本同时接管同一请求。

## 注意

- 这是隔离测试副本，尚未经过 SenPlayer 实机验收（与 QX 版状态相同）。
- 六个源默认全部「直连」（与 QX 版 conf 的参数一致）；某个源不需要时可在插件设置里改为「关闭」。
- 若把插件参数里的「弹幕服务地址」改成自建 danmu_api 地址，必须把该域名手动加入本插件的 MitM 名单，否则 https 请求不会被接管。
- 本地未命中时请求会放行回源（弹幕服务地址本身），行为与 QX 版一致。
