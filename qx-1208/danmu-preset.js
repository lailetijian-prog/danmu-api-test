/*
 * 弹幕本地优先 · 一键预设（Quantumult X 定时任务脚本）
 * 在 QX 任务列表里手动运行一次即可：本地五源只保留 B站直连，
 * 腾讯/爱奇艺/优酷/芒果关闭，回源合并打开；ApiBase、人人等其他设置保持不变。
 * task_local 示例：
 * 0 0 1 1 * https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/qx-1208/danmu-preset.js, tag=弹幕设置·只保留B站+回源, enabled=true
 */
var KEY = "DanmuLocal";
var cfg = {};
try {
  var raw = $prefs.valueForKey(KEY);
  if (raw) cfg = JSON.parse(raw) || {};
} catch (e) { cfg = {}; }

cfg.MergeServer = true;
cfg.BiliMode = "直连";
cfg.TencentMode = "关闭";
cfg.IqiyiMode = "关闭";
cfg.YoukuMode = "关闭";
cfg.MangoMode = "关闭";
if (!cfg.RenrenMode) cfg.RenrenMode = "直连";

$prefs.setValueForKey(JSON.stringify(cfg, null, 2), KEY);

var apiNote = cfg.ApiBase ? "回源地址已配置" : "⚠️ 回源地址还没填，去设置页填 ApiBase";
$notify("弹幕设置已更新", "本地只保留 B站 + 回源合并", apiNote + "。点此打开设置页可再调整。", {
  "open-url": "https://api.dandanplay.net/settings"
});
$done();
