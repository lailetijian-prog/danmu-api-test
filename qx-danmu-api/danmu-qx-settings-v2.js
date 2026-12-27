/* danmu_api 圈X版 · 网页设置（源开关 / B站Cookie）
 * QX 开启状态下 Safari 打开 https://danmu-qx.127.0.0.1.sslip.io/settings
 * 保存写入 $prefs 键 danmu-qx:env-overrides，主脚本每次请求读取。
 */
console.log("[danmu-qx-settings] v2");
var KEY = "danmu-qx:env-overrides";
var DEFAULT_ORDER = ["bilibili","tencent","renren","iqiyi","youku","imgo","douban","360","hanjutv"];
var SOURCES = [
  ["bilibili","哔哩哔哩"],["tencent","腾讯视频"],["renren","人人视频"],["iqiyi","爱奇艺"],
  ["youku","优酷"],["imgo","芒果TV"],["douban","豆瓣"],["360","360影视"],["hanjutv","韩剧TV"],
  ["bahamut","巴哈姆特"],["dandan","弹弹play"],["migu","咪咕"],["sohu","搜狐"],["leshi","乐视"],
  ["xigua","西瓜视频"],["maiduidui","埋堆堆"],["aiyifan","爱壹帆"],["hongguo","红果短剧"],
  ["animeko","Animeko"],["lanerc","Lanerc"],["5dm","5dm"],["vod","VOD服务器"],["tmdb","TMDB"],
  ["custom","自定义源"],["other","第三方服务器"],["local","本地弹幕"]
];
function readOverrides() {
  try {
    var raw = $prefs.valueForKey(KEY);
    if (raw) { var o = JSON.parse(raw); if (o && typeof o === "object") return o; }
  } catch (e) {}
  return {};
}
function reply(status, type, body) {
  $done({ status: "HTTP/1.1 " + status + (status === 200 ? " OK" : " Bad Request"),
          headers: { "Content-Type": type }, body: body });
}
var url = ($request && $request.url) || "";
if (url.indexOf("/settings/save") >= 0) {
  var text = ($request && $request.body) || "";
  if (!text) { $done({}); }
  else {
    try {
      var parsed = JSON.parse(text);
      var order = (parsed.SOURCE_ORDER || "").split(",").map(function(s){return s.trim();})
        .filter(function(s){ return SOURCES.some(function(x){return x[0]===s;}); });
      if (!order.length) throw new Error("至少开启一个源");
      var ov = readOverrides();
      ov.SOURCE_ORDER = order.join(",");
      if (typeof parsed.BILIBILI_COOKIE === "string") {
        if (parsed.BILIBILI_COOKIE.trim()) ov.BILIBILI_COOKIE = parsed.BILIBILI_COOKIE.trim();
        else delete ov.BILIBILI_COOKIE;
      }
      $prefs.setValueForKey(JSON.stringify(ov), KEY);
      reply(200, "application/json; charset=utf-8", JSON.stringify({ ok: true, SOURCE_ORDER: ov.SOURCE_ORDER }));
    } catch (e) {
      reply(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: String(e && e.message ? e.message : e) }));
    }
  }
} else {
  var ov = readOverrides();
  var order = ov.SOURCE_ORDER ? ov.SOURCE_ORDER.split(",") : DEFAULT_ORDER;
  var rows = SOURCES.map(function(s) {
    var on = order.indexOf(s[0]) >= 0;
    return '<div class="row"><label>' + s[1] + '<span class="hint">' + s[0] + '</span></label>' +
      '<input type="checkbox" data-key="' + s[0] + '"' + (on ? " checked" : "") + '></div>';
  }).join("");
  var cookie = (ov.BILIBILI_COOKIE || "").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>danmu_api 圈X版 · 设置</title><style>' +
    'body{font-family:-apple-system,sans-serif;margin:16px;background:#f2f2f7;color:#000}' +
    'h3{margin:4px 0 14px}.card{background:#fff;border-radius:12px;padding:6px 14px;margin-bottom:14px}' +
    '.card h4{margin:10px 0 4px;font-size:13px;color:#8e8e93}' +
    '.row{display:flex;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid #e5e5ea}' +
    '.row:last-child{border-bottom:none}.hint{display:block;font-size:12px;color:#8e8e93}' +
    'input[type=checkbox]{width:24px;height:24px;accent-color:#34c759}' +
    'input[type=text]{font-size:14px;padding:7px 9px;border-radius:8px;border:1px solid #c7c7cc;width:100%;box-sizing:border-box}' +
    'button{font-size:17px;padding:12px 0;width:100%;border:none;border-radius:12px;background:#007aff;color:#fff}' +
    '#msg{margin-top:12px;text-align:center;min-height:20px}' +
    '@media(prefers-color-scheme:dark){body{background:#000;color:#fff}.card{background:#1c1c1e}' +
    '.row{border-bottom-color:#38383a}input[type=text]{background:#2c2c2e;color:#fff;border-color:#48484a}}' +
    '</style></head><body><h3>danmu_api 圈X版 · 设置</h3>' +
    '<div class="card"><div class="row"><a href="/">完整管理 UI（配置预览/日志/系统配置）→</a></div></div>' +
    '<div class="card"><h4>弹幕源开关（顺序即搜索顺序）</h4>' + rows + '</div>' +
    '<div class="card"><h4>B站 Cookie（可选，留空不用）</h4>' +
    '<div class="row"><input type="text" id="cookie" value="' + cookie + '" autocapitalize="off" autocorrect="off" placeholder="SESSDATA=..."></div></div>' +
    '<button id="save">保存</button><div id="msg"></div>' +
    '<script>document.getElementById("save").onclick=function(){' +
    'var keys=[];document.querySelectorAll("input[data-key]:checked").forEach(function(el){keys.push(el.dataset.key)});' +
    'var msg=document.getElementById("msg");msg.textContent="保存中…";' +
    'fetch("/settings/save",{method:"POST",headers:{"Content-Type":"application/json"},' +
    'body:JSON.stringify({SOURCE_ORDER:keys.join(","),BILIBILI_COOKIE:document.getElementById("cookie").value})})' +
    '.then(function(r){return r.json()}).then(function(d){' +
    'msg.style.color=d.ok?"#34c759":"#ff3b30";' +
    'msg.textContent=d.ok?"✓ 已保存，重新搜索即生效":"保存失败："+(d.error||"未知");})' +
    '.catch(function(e){msg.style.color="#ff3b30";msg.textContent="保存失败："+e});};' +
    '</script></body></html>';
  reply(200, "text/html; charset=utf-8", html);
}
