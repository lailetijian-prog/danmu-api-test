// Taobao gateway request-header fix for Quantumult X.
// Mirrors the header rewrites in xingjiu29/Taobao (Loon/Surge versions):
// force Accept-Encoding to plain gzip and drop Available-Dictionary / X-Zstd,
// so gateway responses return gzip-encoded and Taobao.qx.js can parse them.
var headers = $request.headers || {};
Object.keys(headers).forEach(function (k) {
  var lk = String(k).toLowerCase();
  if (lk === "available-dictionary" || lk === "x-zstd") delete headers[k];
  else if (lk === "accept-encoding") headers[k] = "gzip";
});
$done({ headers: headers });
