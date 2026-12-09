# Danmu API Test

独立测试项目：目标是提供兼容弹弹 Play v2 API 的统一弹幕入口。此仓库与原人人视频 Worker、qx-rewrite 完全分离。

## 当前状态

仓库分为两部分：Quantumult X 本地适配器已接入六个上游 provider，但尚未经过 SenPlayer 实机验收；Cloudflare Worker 目前仍是 API 骨架，尚未实现可供播放器使用的统一云端服务。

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

## 当前可测试内容

Quantumult X 六源本地适配器已放入 `quantumult-x/`：爱奇艺、优酷、腾讯视频、芒果 TV、哔哩哔哩、人人视频。它接管播放器对 `https://api.dandanplay.net` 的弹弹 Play v2 请求，并由手机本地网络请求各平台。导入配置：

`https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/quantumult-x/danmu-local.conf`

buyikun 最新 1208-2 的 Quantumult X 转换版（虚拟地址模式，设置存 QX 数据键 `DanmuLocal`，可用 `/settings` 网页修改）已放入 `qx-1208/`，导入重写：

`https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-1208/danmu.conf`

**注意：** 这是隔离测试副本，尚未经过 SenPlayer 实机验收。测试前请关闭原 `qx-rewrite` 五源规则，避免重复拦截。Cloudflare Worker 入口 `worker.js` 仍是骨架，尚未实现统一云端 API。

## 开发顺序

1. 用 SenPlayer 6.2.2 实测 QX 六源适配器的搜索、选集、弹幕与匹配。
2. 修复实测发现的 QX 兼容问题，逐一验证六个平台的真实响应。
3. 再实现 Worker 统一 API；需要手机本地出口 IP 的平台仍由 QX 本地请求。
4. 加入并发、超时、缓存、限流和错误隔离。
5. 通过真实播放器验收后再发布统一入口。
