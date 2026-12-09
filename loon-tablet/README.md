# loon-tablet（平板 Loon 版）

buyikun「弹幕本地优先」Loon 插件（构建 1208-2）原版 + 人人视频源，其余与原版一致。

- 插件文件 `danmu.lpx` 与原版的唯一区别：多了一个「人人视频」开关参数（RenrenMode，默认直连），脚本指向本目录的 `danmu.js`。
- `danmu.js` = buyikun 1208-2 原版核心 + 人人视频 provider（搜索/匹配/弹幕，标题后缀显示「from 本地·人人」），人人请求固定直连。
- 内置人人诊断日志：Loon 日志搜 `[人人视频]` 可看到搜索接口返回条数与带剧集条数。

## 导入（Loon）

https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/loon-tablet/danmu.lpx

播放器弹幕源填插件默认的虚拟地址 https://danmu.127.0.0.1.sslip.io ；回源地址等在插件设置里填。
