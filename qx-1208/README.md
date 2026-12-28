# 弹幕本地优先 · Quantumult X 版（1227-2+renren）

buyikun「弹幕本地优先」构建 1227-2 核心 + 人人视频源（六源：爱奇艺/优酷/腾讯/芒果/B站/人人），QX 桥接版。

- 导入：https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-1208/danmu.conf
- 播放器弹幕源：https://danmu.127.0.0.1.sslip.io
- 设置表单：https://api.dandanplay.net/settings（存 QX 数据键 DanmuLocal，旧设置兼容；含 MediaRef 密钥、B站 Cookie 捕获开关）
- 预设任务：danmu-preset.js（只保留 B站本地 + 回源）
- 1227-2 更新：同步 danmu_api v1.23.0 文件名解析（右括号后直接跟季集）+ B站请求 UA 对齐上游；B站 cookie 有效性检测（搜索时异步验登录，6 小时节流、cookie 变更立即重验，失效通知重抓）
