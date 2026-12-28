# 弹幕本地优先 · Loon 版（1227-2+renren）

buyikun「弹幕本地优先」构建 1227-2 核心 + 人人视频源（六源）。已合并原 loon-renren 独立人人插件功能，不再需要单独的人人插件/虚拟地址。

- 导入：https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/loon/danmu.lpx
- 播放器弹幕源：https://danmu.127.0.0.1.sslip.io（SenPlayer 里人人单独的 rr.127.0.0.1.sslip.io 源可删）
- 参数含 RenrenMode、MediaRef 密钥、B站 Cookie 捕获开关；回源地址按需填自己的 danmu_api。
- 1227-2 更新：同步 danmu_api v1.23.0 文件名解析（右括号后直接跟季集）+ B站请求 UA 对齐上游；B站 cookie 有效性检测（搜索时异步验登录，6 小时节流、cookie 变更立即重验，失效通知重抓）
