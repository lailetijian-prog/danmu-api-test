# 淘宝去广告 — Quantumult X 转换版

原插件：[xingjiu29/Taobao](https://github.com/xingjiu29/Taobao) V10.70.0（作者：杏九），由其 Loon 版转换。
脚本 `Taobao.qx.js` 是原 `Taobao.js` 的 QX 补丁副本（仅一处差异：请求阶段的直达响应改为 QX 的顶层 `$done({status, headers, body})` 形式；原版的 `$done({response:{...}})` 在 QX 里只会被当作改请求放行）。上游更新脚本时需重新同步此副本。

## 两个版本（二选一，不要同时装）

| 版本 | 重写 | 分流 | 说明 |
|---|---|---|---|
| 完整版 | `Taobao_full.conf` | `Taobao_full_filter.conf` | 含交易流（trade-acs）精简：商详浮条、SKU 保障条、下单顺手买、订单/支付成功/收藏瀑布流等 |
| 导购流版 | `Taobao_guide.conf` | `Taobao_guide_filter.conf` | 只处理导购流（guide-acs）：首页、搜索、闪购、买药、菜鸟驿站及各页底部瀑布流 |

**取舍（同原作者说明）**：为解密去广告必须拦 QUIC 与 443 非 HTTPS 流量；交易流网关闲置约 30 秒会断连，冷重连时客户端要等退避超时才降级回标准 HTTPS，完整版下商详/订单/购物车冷启动可能慢十几秒（Loon 上亦然，Surge 因 REJECT 会回 RST 才无此问题；QX 的 REJECT 行为与 Loon 类似）。**在意交易页秒开就装导购流版。**

## 导入步骤（圈 X）

1. 「设置 → 重写 → 引用」添加所选版本的 `.conf` 链接；
2. 「设置 → 分流 → 引用」添加对应的 `_filter.conf` 链接；
3. 确认 MitM 已开启且证书已信任（重写文件已带 `[mitm]` 主机名）；
4. 彻底杀掉淘宝 App 后台、清缓存后重开生效。

## 与原版的差异

- QX 没有 Loon 的参数面板：脚本读不到 `$argument` 时按内置默认运行，即 **17 个开关默认全开**（金刚区、顶栏各频道隐藏、我的页领券中心隐藏等均为原版默认状态）。需要恢复某一项时，原版的做法是关开关；QX 版只能改脚本副本里的默认值或停用对应规则。
- 分流里的逻辑规则（AND/NOT/PROTOCOL/DEST-PORT）按 QX 语法改写（DOMAIN→HOST）；若你的主配置已有淘宝直连规则，DIRECT 部分重复无碍。
