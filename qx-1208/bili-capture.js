// B站凭据捕获 · QX版（开关在设置表单 BiliCookieCapture，默认关）
var $argument = {};
try { $argument = JSON.parse($prefs.valueForKey("DanmuLocal") || "{}"); } catch (_) {}
var $persistentStore = {
  read: function (k) { try { return $prefs.valueForKey(k); } catch (_) { return null; } },
  write: function (v, k) { try { return $prefs.setValueForKey(v == null ? "" : String(v), k); } catch (_) { return false; } }
};
var $notification = { post: function (t, s, b) { try { $notify(t, s, b); } catch (_) {} } };
// B站凭据捕获（轻量独立脚本）：开关开时存 cookie 到本地，捕获成功发通知
(function () {
var args = (typeof $argument !== "undefined" && $argument) || {};
function argOn(v) { if (typeof v === "boolean") return v; return String(v).toLowerCase() === "true" || String(v) === "1"; }
var url = ($request && $request.url) || "";
if (!argOn(args.BiliCookieCapture)) { $done({}); return; }
var h = ($request && $request.headers) || {}, ck = "", hnames = [];
for (var k in h) { hnames.push(String(k).toLowerCase()); if (String(k).toLowerCase() === "cookie") ck = String(h[k] || ""); }
var fields = ck ? ck.split(";").map(function (p) { return p.split("=")[0].trim(); }).filter(Boolean) : [];
var ak = (url.match(/[?&]access_key=([^&]+)/) || [])[1] || "";
var hasCk = ck && ck.indexOf("SESSDATA=") >= 0;
if (hasCk) { try { $persistentStore.write(ck, "danmu_bili_cookie_v1"); } catch (e) {} }
if (ak) { try { $persistentStore.write(ak, "danmu_bili_access_key_v1"); } catch (e) {} }
if (hasCk || ak) {
var lastN = 0; try { lastN = Number($persistentStore.read("danmu_bili_capture_notify_t") || 0); } catch (e) {}
if (Date.now() - lastN > 60000) {
try { $persistentStore.write(String(Date.now()), "danmu_bili_capture_notify_t"); } catch (e) {}
console.log("[本地弹幕] B站cookie捕获成功，已存本地");
console.log("[本地弹幕] B站cookie全文（复制下面整行粘贴到设置表单高级区「B站Cookie（手动填写）」）:\n" + ck);
try { $notification.post("弹幕本地优先", "B站cookie捕获成功", "已存本地；日志里有 cookie 全文，可复制粘贴到设置表单高级区「B站Cookie（手动填写）」，填了优先"); } catch (e) {}
}
} else {
var last = 0; try { last = Number($persistentStore.read("danmu_bili_capture_diag_t") || 0); } catch (e) {}
if (Date.now() - last > 60000) {
try { $persistentStore.write(String(Date.now()), "danmu_bili_capture_diag_t"); } catch (e) {}
console.log("[本地弹幕] B站捕获诊断: " + url.split("?")[0] + " | cookie字段: " + (fields.join(",") || "无") + " | 请求头: " + hnames.join(","));
}
}
$done({});
})();
