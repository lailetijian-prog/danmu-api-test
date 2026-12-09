/*
 * 弹幕本地优先 · 设置页脚本（Quantumult X）
 * 用 Safari 打开 https://danmu.127.0.0.1.sslip.io/settings 即可像 YouTubeBlock 那样
 * 在网页里修改 DanmuLocal 的 JSON 设置并保存（存回 QX 数据键 DanmuLocal）。
 * GET  返回编辑页；POST 保存（由 danmu.conf 的 script-request-body 规则触发）。
 */
var DANMU_CONFIG_KEY = "DanmuLocalTab";
var DANMU_DEFAULTS = {
  "VirtBase": "https://danmu.127.0.0.1.sslip.io",
  "ApiBase": "",
  "MergeServer": false,
  "IqiyiMode": "直连",
  "YoukuMode": "直连",
  "TencentMode": "关闭",
  "MangoMode": "关闭",
  "BiliMode": "关闭",
  "RenrenMode": "直连",
  "ProxyPolicy": "",
  "DanmuLimit": 8000,
  "MergeSame": true,
  "LikeBadge": true,
  "ColorMode": true,
  "RedisRest": "",
  "RedisToken": "",
  "TmdbToken": ""
};

function currentConfigText() {
  // Show the full effective config: defaults underneath, saved values on top.
  // (A DanmuLocal saved before a new option existed would otherwise hide it.)
  var cfg = {};
  var k;
  for (k in DANMU_DEFAULTS) cfg[k] = DANMU_DEFAULTS[k];
  try {
    var raw = $prefs.valueForKey(DANMU_CONFIG_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      for (k in saved) cfg[k] = saved[k];
    }
  } catch (e) {}
  return JSON.stringify(cfg, null, 2);
}

function reply(status, contentType, body) {
  // QX form: top-level status string is what Quantumult X treats as a direct response
  var text = status === 200 ? "200 OK" : status === 400 ? "400 Bad Request" : String(status);
  $done({
    status: "HTTP/1.1 " + text,
    headers: { "Content-Type": contentType },
    body: body
  });
}

var reqUrl = ($request && $request.url) || "";
var isSave = reqUrl.indexOf("/settings/save") >= 0;

if (isSave) {
  var text = ($request && $request.body) || "";
  if (!text) {
    $done({}); // header phase has no body; let the script-request-body phase handle the save
  } else {
    try {
      var parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("顶层必须是 JSON 对象");
      $prefs.setValueForKey(JSON.stringify(parsed, null, 2), DANMU_CONFIG_KEY);
      console.log("[本地弹幕] 设置已通过设置页保存");
      reply(200, "application/json; charset=utf-8", JSON.stringify({ ok: true }));
    } catch (e) {
      reply(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: String(e && e.message ? e.message : e) }));
    }
  }
} else {
  var cfg = currentConfigText().replace(/&/g, "&amp;").replace(/</g, "&lt;");
  var html = "<!DOCTYPE html><html><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
    "<title>DanmuLocal 设置</title>" +
    "<style>body{font-family:-apple-system,sans-serif;margin:16px}textarea{width:100%;height:60vh;font-family:ui-monospace,Menlo,monospace;font-size:13px}button{font-size:17px;padding:10px 22px;margin-top:12px}#msg{margin-top:10px;color:#0a7d00}</style></head><body>" +
    "<h3>弹幕本地优先 · 平板设置（DanmuLocalTab）</h3>" +
    "<textarea id=\"cfg\" spellcheck=\"false\">" + cfg + "</textarea>" +
    "<br><button id=\"save\">保存</button><div id=\"msg\"></div>" +
    "<script>document.getElementById('save').onclick=function(){var t=document.getElementById('cfg').value;try{JSON.parse(t)}catch(e){document.getElementById('msg').style.color='#c00';document.getElementById('msg').textContent='JSON 格式不对：'+e.message;return}fetch(location.pathname+'/save',{method:'POST',headers:{'Content-Type':'text/plain'},body:t}).then(function(r){return r.json()}).then(function(j){var m=document.getElementById('msg');if(j.ok){m.style.color='#0a7d00';m.textContent='已保存，下一次弹幕请求生效'}else{m.style.color='#c00';m.textContent='保存失败：'+j.error}}).catch(function(e){document.getElementById('msg').textContent='保存请求失败：'+e})};</script>" +
    "</body></html>";
  reply(200, "text/html; charset=utf-8", html);
}
