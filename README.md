# danmu-api-test

弹幕本地优先（buyikun 核心 1213-13 + 人人视频六源），只保留两个版本：

- **圈X版** `qx-1208/`：导入 https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-1208/danmu.conf ，设置表单 https://api.dandanplay.net/settings
- **Loon版** `loon/`：导入 https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/loon/danmu.lpx

播放器弹幕源统一填 https://danmu.127.0.0.1.sslip.io 。人人源已合并进两版，不再需要独立人人插件。

其他目录：`qx-taobao/`（淘宝去广告，搁置）、`opuas/`（足球样本）、`worker.js`（Worker 骨架，与已部署的 danmu_api 无关）。
