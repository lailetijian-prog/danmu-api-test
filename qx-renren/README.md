# qx-renren（独立人人视频弹幕插件，Quantumult X）

loon-renren 的 QX 对应版：只含人人视频一个源，独立虚拟地址，带同样的自愈逻辑。

- 虚拟地址：https://rr.127.0.0.1.sslip.io （填进 SenPlayer 当作另一个弹幕 API）
- 人人详情先直连、失败换默认路由；仍失败（如 403）时改从回源地址（你的 danmu_api）取结果与弹幕，标签自动汉化
- 设置页：QX 开启时 Safari 打开 https://api.dandanplay.net/rr-settings 填回源地址（存 QX 数据键 RenrenOnlyQX）；若 DanmuLocal 里已有 ApiBase 会自动沿用

## 导入（Quantumult X）

https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-renren/danmu-renren.conf
