# qx-1208-tablet（平板专用版）

弹幕本地优先 · Quantumult X **平板专用版**（由 buyikun「弹幕本地优先」1208-2 转换，六源：爱奇艺/优酷/腾讯/芒果/B站/人人视频）。

与手机版（本仓库 qx-1208/）的区别：

- 设置独立存放在 QX 数据键 `DanmuLocalTab`，与手机版互不影响。
- 人人视频请求先直连；若返回不可用（例如某些配置下直连路径被 DNS 污染或被坏节点回 503），自动改走 Quantumult X 配置路由重试。
- 内置人人搜索/详情诊断日志（圈 X 日志搜 `[人人视频]`）。

## 导入（Quantumult X 远程重写）

https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-1208-tablet/danmu.conf

导入前请先删掉平板上手机版的那条重写，避免双重拦截。

## 播放器设置

SenPlayer 弹幕 API 只开第一个：`https://danmu.localtest.me`（平板版专用虚拟地址，与手机版的 sslip.io 不同，两台设备不会串）

## 修改设置

圈 X 开启时用 Safari 打开 https://api.dandanplay.net/settings ，改完点保存。
