/*
 * 弹幕本地优先 · 设置页脚本（Quantumult X）
 * QX 开启状态下用 Safari 打开 https://api.dandanplay.net/settings
 * 表单式设置页：下拉/开关改完点「保存」即可（存回 QX 数据键 DanmuLocal）。
 * GET 返回设置页；POST /settings/save 保存（由 danmu.conf 的 script-request-body 规则触发）。
 */
var DANMU_CONFIG_KEY = "DanmuLocal";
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
  "TmdbToken": "",
  "MediaRefKey": "",
  "BiliCookieCapture": false,
  "BiliCookie": ""
};

function currentConfig() {
  // Full effective config: defaults underneath, saved values on top.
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
  return cfg;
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

function modeRow(key, label) {
  return "<div class=\"row\"><label>" + label + "</label>" +
    "<select id=\"" + key + "\">" +
    "<option value=\"关闭\">关闭</option>" +
    "<option value=\"直连\">直连</option>" +
    "<option value=\"代理\">代理</option>" +
    "</select></div>";
}

function settingsPage(cfg) {
  var cfgJson = JSON.stringify(cfg).replace(/</g, "\\u003c");
  return "<!DOCTYPE html><html><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
    "<title>弹幕本地优先 · 设置</title>" +
    "<style>" +
    "body{font-family:-apple-system,sans-serif;margin:16px;background:#f2f2f7;color:#000}" +
    "h3{margin:4px 0 14px}" +
    ".card{background:#fff;border-radius:12px;padding:6px 14px;margin-bottom:14px}" +
    ".card h4{margin:10px 0 4px;font-size:13px;color:#8e8e93;font-weight:600}" +
    ".row{display:flex;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid #e5e5ea}" +
    ".row:last-child{border-bottom:none}" +
    ".row label{font-size:16px}" +
    ".row .hint{display:block;font-size:12px;color:#8e8e93;margin-top:2px}" +
    "select{font-size:16px;padding:4px 6px;border-radius:8px;border:1px solid #c7c7cc;background:#fff}" +
    "input[type=text],input[type=number]{font-size:15px;padding:7px 9px;border-radius:8px;border:1px solid #c7c7cc;width:58%;box-sizing:border-box}" +
    "input[type=checkbox]{width:24px;height:24px;accent-color:#34c759}" +
    "button{font-size:17px;padding:12px 0;width:100%;border:none;border-radius:12px;background:#007aff;color:#fff;margin-top:2px}" +
    "#msg{margin-top:12px;text-align:center;font-size:15px;min-height:20px}" +
    "details summary{font-size:14px;color:#8e8e93;padding:10px 0}" +
    "@media(prefers-color-scheme:dark){body{background:#000;color:#fff}.card{background:#1c1c1e}" +
    ".row{border-bottom-color:#38383a}select,input[type=text],input[type=number]{background:#2c2c2e;color:#fff;border-color:#48484a}}" +
    "</style></head><body>" +
    "<h3>弹幕本地优先 · 设置</h3>" +

    "<div class=\"card\"><h4>回源（服务器合并）</h4>" +
    "<div class=\"row\"><label>回源合并<span class=\"hint\">把回源服务器的结果合并进来</span></label>" +
    "<input type=\"checkbox\" id=\"MergeServer\"></div>" +
    "<div class=\"row\"><label>回源地址</label>" +
    "<input type=\"text\" id=\"ApiBase\" placeholder=\"https://…workers.dev/令牌\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "</div>" +

    "<div class=\"card\"><h4>本地源（关闭 / 直连 / 代理）</h4>" +
    modeRow("BiliMode", "B站") +
    modeRow("RenrenMode", "人人视频") +
    modeRow("TencentMode", "腾讯") +
    modeRow("IqiyiMode", "爱奇艺") +
    modeRow("YoukuMode", "优酷") +
    modeRow("MangoMode", "芒果") +
    "</div>" +

    "<div class=\"card\"><h4>其他</h4>" +
    "<div class=\"row\"><label>弹幕数量上限</label>" +
    "<input type=\"number\" id=\"DanmuLimit\" inputmode=\"numeric\"></div>" +
    "<div class=\"row\"><label>合并相同弹幕</label><input type=\"checkbox\" id=\"MergeSame\"></div>" +
    "<div class=\"row\"><label>点赞标记</label><input type=\"checkbox\" id=\"LikeBadge\"></div>" +
    "<div class=\"row\"><label>彩色弹幕</label><input type=\"checkbox\" id=\"ColorMode\"></div>" +
    "<div class=\"row\"><label>代理策略名<span class=\"hint\">源选「代理」时走的策略组，留空用默认</span></label>" +
    "<input type=\"text\" id=\"ProxyPolicy\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "</div>" +

    "<div class=\"card\"><details><summary>高级（一般不用改）</summary>" +
    "<div class=\"row\"><label>虚拟地址</label>" +
    "<input type=\"text\" id=\"VirtBase\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "<div class=\"row\"><label>RedisRest</label>" +
    "<input type=\"text\" id=\"RedisRest\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "<div class=\"row\"><label>RedisToken</label>" +
    "<input type=\"text\" id=\"RedisToken\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "<div class=\"row\"><label>TmdbToken</label>" +
    "<input type=\"text\" id=\"TmdbToken\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "<div class=\"row\"><label>MediaRef密钥</label>" +
    "<input type=\"text\" id=\"MediaRefKey\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "<div class=\"row\"><label>捕获B站Cookie</label><input type=\"checkbox\" id=\"BiliCookieCapture\"></div>" +
    "<div class=\"row\"><label>B站Cookie（手动填写）<span class=\"hint\">填了优先，留空用捕获存本地的；捕获日志里有全文可复制</span></label>" +
    "<input type=\"text\" id=\"BiliCookie\" placeholder=\"SESSDATA=…\" autocapitalize=\"off\" autocorrect=\"off\"></div>" +
    "</details></div>" +

    "<button id=\"save\">保存</button><div id=\"msg\"></div>" +
    "<script>var cfg=" + cfgJson + ";" +
    "var modes=['BiliMode','RenrenMode','TencentMode','IqiyiMode','YoukuMode','MangoMode'];" +
    "var checks=['MergeServer','MergeSame','LikeBadge','ColorMode','BiliCookieCapture'];" +
    "var texts=['ApiBase','ProxyPolicy','VirtBase','RedisRest','RedisToken','TmdbToken','MediaRefKey','BiliCookie'];" +
    "modes.forEach(function(k){document.getElementById(k).value=cfg[k]||'关闭'});" +
    "checks.forEach(function(k){document.getElementById(k).checked=!!cfg[k]});" +
    "texts.forEach(function(k){document.getElementById(k).value=cfg[k]||''});" +
    "document.getElementById('DanmuLimit').value=cfg.DanmuLimit;" +
    "document.getElementById('save').onclick=function(){" +
    "modes.forEach(function(k){cfg[k]=document.getElementById(k).value});" +
    "checks.forEach(function(k){cfg[k]=document.getElementById(k).checked});" +
    "texts.forEach(function(k){cfg[k]=document.getElementById(k).value.trim()});" +
    "cfg.DanmuLimit=parseInt(document.getElementById('DanmuLimit').value,10)||8000;" +
    "var msg=document.getElementById('msg');msg.style.color='#8e8e93';msg.textContent='保存中…';" +
    "fetch('/settings/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cfg)})" +
    ".then(function(r){return r.json()}).then(function(d){" +
    "msg.style.color=d.ok?'#34c759':'#ff3b30';" +
    "msg.textContent=d.ok?'✓ 已保存，重新搜索即生效':'保存失败：'+(d.error||'未知错误');})" +
    ".catch(function(e){msg.style.color='#ff3b30';msg.textContent='保存失败：'+e});" +
    "};</script></body></html>";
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
  reply(200, "text/html; charset=utf-8", settingsPage(currentConfig()));
}
