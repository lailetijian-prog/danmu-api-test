# danmu_api 圈X版（qx-danmu-api）

上游 [huangxd-/danmu_api](https://github.com/huangxd-/danmu_api) v1.23.0 的 Loon 插件移植到 Quantumult X：
原代码整包打包（esbuild），适配层换成圈X API。v3 带上游完整管理 UI（配置预览/日志查看/系统配置），另保留轻量网页设置页。
与现有 buyikun 弹幕插件（`qx-1208/`）换域名并存；Worker 回源不动。
**顺序要求：本重写必须排在「五源弹幕」上面**——buyikun 规则是通用 `^https?://.+?/api/v2/...`，
排在上面会先抢走 danmu-qx 的 search/match，它放行后 QX 不再跑本脚本，请求直达假域名 DNS 失败（v2 真机实测）。

## 用法

- 导入重写（资源解析器关）：`danmu-qx-v3.conf`
  `https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-danmu-api/danmu-qx-v3.conf?v=3`
- 完整管理 UI：QX 开启时 Safari 打开 `https://danmu-qx.127.0.0.1.sslip.io/`
  （根路径自动带本地管理令牌 `qx-admin`，可在系统配置里改；假域名只在本机拦截）。
- 播放器（SenPlayer 等）弹幕源填：`http://danmu-qx.127.0.0.1.sslip.io`（无 token）
- 网页设置（源开关 / B站 Cookie）：QX 开启时 Safari 打开
  `https://danmu-qx.127.0.0.1.sslip.io/settings`，改完点保存，重新搜索即生效。
  默认源序与 Worker 一致：bilibili,tencent,renren,iqiyi,youku,imgo,douban,360,hanjutv。
- 收藏刷新任务（可选）：每 6 小时跑同一脚本，cron `0 */6 * * *`，tag `danmu收藏刷新`。

## 移植说明

- `$httpClient` → `$task.fetch`，二进制走 `bodyBytes`（真机探针证实），`opts.redirection=false` 不跟随重定向。
- `$persistentStore` → `$prefs`，键前缀 `danmu-qx:`；设置页与主脚本共用 `danmu-qx:env-overrides`。
- 入口 `$done({status:"HTTP/1.1 ...", headers, body})` 顶层形式；`script-analyze-echo-response` 等请求体（match 是 POST）。
- 圈X 缺 `Buffer`，构建时 banner 注入 buffer polyfill。
- 内部平台标记保留 `loon` 以复用上游本地存储分支；`/ping` 返回 platform=qx。
- 裁剪同上游 Loon 版：Redis/多实例、dan-any 二进制格式、Bangumi-Data、SSRF DNS 校验；
  动漫共和国/囧次元两源置空（缺 node:crypto 同步实现）。
- 日志首行 `[danmu-qx] v3 start`，响应后 `[danmu-qx] v3 <status>`。v3 脚本约 1.92MB（含 UI），真机解析/内存需实测。

## 重新构建

`src/qx/` 是适配层，`src/build-qx-plugin.js` 是构建脚本。构建需上游 danmu_api 源码：
把 `src/qx/` 拷到上游仓库根目录（与 `loon/` 并列）、`src/build-qx-plugin.js` 放仓库根，
`npm install && npm install buffer && node build-qx-plugin.js`，产物 `dist/danmu-qx.js`（默认带 UI，`--no-ui` 为无 UI 版）。

协议：上游 danmu_api 为 AGPL-3.0，本目录同协议。
