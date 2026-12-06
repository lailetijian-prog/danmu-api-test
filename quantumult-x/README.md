# Quantumult X 本地适配器（测试）

本目录是从原 `qx-rewrite/danmu/danmu-quanx.js` 独立复制出的六源测试版，避免测试改动影响原仓库。

## 当前状态

- 已复制现有 QX 六源适配脚本：爱奇艺、优酷、腾讯、芒果 TV、哔哩哔哩、人人视频。
- 使用 QX 本地 `$task.fetch` 请求上游，默认直连；保留原脚本的弹弹 Play v2 请求接管方式。
- 已把原人人视频 provider 移植进这份副本：搜索、详情 ID 映射、弹幕抓取和文件名匹配都接入六源聚合流程。
- 该副本尚未在播放器实测，不要与原配置同时启用，避免重复拦截。

## 导入

远程重写配置：

`https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/quantumult-x/danmu-local.conf`

播放器弹幕服务器暂时仍填写 `https://api.dandanplay.net`。启用前请先关闭原 `qx-rewrite` 五源规则，避免两套脚本同时接管同一请求。

## 下一步

1. 用 SenPlayer 6.2.2 测试搜索、选集、弹幕三个流程，重点验证人人视频。
2. 统一检查六个源的 animeId / episodeId 映射、搜索结果、bangumi 详情和 comment 返回结构。
3. 对照 SenPlayer 6.2.2 验证搜索、选集、弹幕三个流程。
4. 通过实测后再把 Worker API 层与 QX 本地直连适配层统一成单一配置入口。

注意：本地 QX 适配层与 Cloudflare Worker 不是同一种网络出口。对有数据中心 IP 风控的平台，必须保留手机本地直连路径。