# Danmu API Test

独立测试项目：目标是提供兼容弹弹 Play v2 API 的统一弹幕入口。此仓库与原人人视频 Worker、qx-rewrite 完全分离。

## 当前状态

这是测试骨架，**尚未实现爱奇艺、优酷、腾讯视频、芒果 TV、哔哩哔哩或人人视频的真实上游抓取**。不要把此版本填入日常播放器作为可用服务。

## 目标

- `GET /api/v2/search/episodes`：按标题搜索剧集
- `GET /api/v2/search/anime`：动画搜索（按客户端需要适配）
- `POST /api/v2/match`：根据视频文件名匹配剧集
- `GET /api/v2/comment/{id}`：获取弹幕
- 多源聚合：iqiyi、youku、tencent、mgtv、bilibili、renren

## 架构原则

1. API 层负责兼容客户端协议、参数校验、超时和错误归一化。
2. 每个平台独立 provider，逐个平台验证真实请求和响应格式。
3. 需要手机本地出口 IP 的平台，保留 QX 本地直连适配方案；Worker 侧聚合不能冒充“本地纯血 IP”。
4. 现有人人视频 Worker 不迁移、不覆盖，验证完成后再考虑迁移或合并。
5. 不在仓库提交 Cookie、Token、AppSecret 等凭据。

## 部署

Cloudflare Workers：入口为 `worker.js`。当前仅提供 `/health` 健康检查和未实现路由提示。

## 开发顺序

1. 对齐播放器实际调用的弹弹 Play API 路径、请求参数及响应结构。
2. 导入并拆分已验证的人人视频 provider。
3. 分别实现五个平台 provider；逐一验证搜索、匹配、弹幕和 IP 限制。
4. 加入并发、超时、缓存、限流和错误隔离。
5. 通过真实播放器验收后再发布测试地址。
