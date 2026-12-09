/*
 * 弹幕-人人视频 · Quantumult X 独立版
 * 只做人人视频一个源，走自己的虚拟地址 https://rr.127.0.0.1.sslip.io，
 * 与其他弹幕重写互不干扰。本地详情接口被拒（如 403）时自动改从「回源地址」
 * （你自己的 danmu_api）取结果与弹幕，逻辑与 Loon 独立版一致。
 * 设置：QX 开启时用 Safari 打开 https://api.dandanplay.net/rr-settings 填回源地址；
 * 若已装「弹幕本地优先」QX 版且在 DanmuLocal 里填过 ApiBase，本插件会自动沿用。
 */
var $argument = {};
var apiBase = "";
try {
  var rrCfgRaw = $prefs.valueForKey("RenrenOnlyQX");
  if (rrCfgRaw) { var rrCfg = JSON.parse(rrCfgRaw); if (rrCfg && rrCfg.ApiBase) apiBase = String(rrCfg.ApiBase).replace(/\/+$/, ""); }
  if (!apiBase) {
    var dlRaw = $prefs.valueForKey("DanmuLocal");
    if (dlRaw) { var dlCfg = JSON.parse(dlRaw); if (dlCfg && dlCfg.ApiBase) apiBase = String(dlCfg.ApiBase).replace(/\/+$/, ""); }
  }
  if (!rrCfgRaw) $prefs.setValueForKey(JSON.stringify({ ApiBase: "" }, null, 2), "RenrenOnlyQX");
} catch (e) { console.log("[人人视频] 读取设置失败: " + (e && e.message ? e.message : e)); }
var $persistentStore = {
  read: function (key) { try { return $prefs.valueForKey(key); } catch (_) { return null; } },
  write: function (value, key) { try { return $prefs.setValueForKey(value == null ? "" : String(value), key); } catch (_) { return false; } }
};
function qxFetchRR(options) {
  return new Promise(function (resolve, reject) {
    var request = { url: options.url, method: options.method || "GET", headers: options.headers || {} };
    var policy = options.policy || options.node;
    if (policy) {
      var p = String(policy).trim();
      request.opts = { policy: p.toUpperCase() === "DIRECT" ? "direct" : p };
    }
    if (options.body !== undefined && options.body !== null && request.method.toUpperCase() !== "GET") request.body = options.body;
    $task.fetch(request).then(function (response) {
      resolve({ status: response && response.statusCode, statusCode: response && response.statusCode, headers: (response && response.headers) || {}, body: response && response.body != null ? response.body : "" });
    }, function (error) { reject(error); });
  });
}
var $httpClient = {
  get: function (options, callback) {
    if (typeof options === "string") options = { url: options };
    options = options || {};
    qxFetchRR({ url: options.url, method: "GET", headers: options.headers, policy: options.policy || options.node }).then(function (r) { callback(null, r, r.body); }, function (e) { callback(e && e.message ? e.message : (typeof e === "string" ? e : JSON.stringify(e)), null, null); });
  },
  post: function (options, callback) {
    options = options || {};
    qxFetchRR({ url: options.url, method: "POST", headers: options.headers, body: options.body, policy: options.policy || options.node }).then(function (r) { callback(null, r, r.body); }, function (e) { callback(e && e.message ? e.message : (typeof e === "string" ? e : JSON.stringify(e)), null, null); });
  }
};
console.log("[人人视频] QX 独立版 v4 已加载 | 回源=" + (apiBase ? "已配置" : "未配置"));

// 弹幕-人人视频（独立插件）: standalone Renren Video danmaku source for Loon.
// Serves the dandanplay-compatible API on its own virtual host
// https://rr.127.0.0.1.sslip.io so it never interferes with the main
// danmu plugin (which passes requests for this host straight through).
// Renren provider code is the same proven code used in the combined builds.
var renren = true;
// apiBase is provided by the QX shim (prefs RenrenOnlyQX, falling back to DanmuLocal).
function doneJSON(obj) {
  $done({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(obj) });
}

var IDMAP_KEY = "rronly_ep_idmap_v1";
function loadIdMap() {
try { return JSON.parse($persistentStore.read(IDMAP_KEY) || "{}");} catch (e) { return {};}
}
function mintEpisodeId(map, biliEpisodeId) {
var existing = Object.keys(map);
for (var ei = 0; ei < existing.length; ei++) { if (map[existing[ei]] === biliEpisodeId) return parseInt(existing[ei], 10); }
var keys = Object.keys(map);
var next = 900000001;
if (keys.length) {
var max = 900000000;
keys.forEach(function (k) { var n = parseInt(k, 10); if (n > max) max = n;});
next = max + 1;
}
map[String(next)] = biliEpisodeId;
// 只保留最近 2000 条
var ks = Object.keys(map).sort(function (a, b) { return Number(a) - Number(b);});
while (ks.length > 2000) { delete map[ks.shift()];}
$persistentStore.write(JSON.stringify(map), IDMAP_KEY);
return next;
}

var ANIME_IDMAP_KEY = "rronly_anime_idmap_v1";
function loadAnimeIdMap() {
try { return JSON.parse($persistentStore.read(ANIME_IDMAP_KEY) || "{}");} catch (e) { return {};}
}
function mintAnimeId(map, srcId) {
if (map[srcId]) return map[srcId];
var max = 800000000;
Object.keys(map).forEach(function (k) { var n = map[k]; if (n > max) max = n;});
var id = max + 1;
map[srcId] = id;
var ks = Object.keys(map);
while (ks.length > 500) { delete map[ks.shift()]; }
$persistentStore.write(JSON.stringify(map), ANIME_IDMAP_KEY);
return id;
}

var ANIMES_KEY = "rronly_animes_v1";
function loadAnimeRegistry() {
try { return JSON.parse($persistentStore.read(ANIMES_KEY) || "{}");} catch (e) { return {};}
}
function saveAnimeRegistry(animes) {
var reg = loadAnimeRegistry();
animes.forEach(function (a) {
reg[String(a.animeId)] = { animeTitle: a.animeTitle, type: a.type, typeDescription: a.typeDescription, imageUrl: a.imageUrl || "", episodes: a.episodes, remote: a.__remote ? 1 : 0, t: Date.now()};
});
var keys = Object.keys(reg).sort(function (x, y) { return (reg[x].t || 0) - (reg[y].t || 0);});
while (keys.length > 20) { delete reg[keys.shift()];}
$persistentStore.write(JSON.stringify(reg), ANIMES_KEY);
}

/* Renren Video provider ported into the isolated six-source QX adapter. */
function rrLog(s) { console.log("[人人视频] " + s); }
function rrRequestOnce(url, headers, timeout, direct) {
  return new Promise(function(resolve, reject) {
    var opts = {url:url, headers:headers || {}, timeout:timeout || 8000};
    if (direct) { opts.node = "DIRECT"; opts.policy = "DIRECT"; }
    $httpClient.get(opts, function(err, resp, body) {
      if (err) { reject(new Error(String(err))); return; }
      var data = null;
      try { data = JSON.parse(body || "null"); } catch(e) {}
      resolve({status:resp && resp.status ? resp.status : 0, data:data, body:body || ""});
    });
  });
}
function rrRequest(url, headers, timeout) {
  // Direct first; if the reply is not usable JSON (some networks/DNS setups
  // break specific hosts on the direct path), retry via default routing.
  return rrRequestOnce(url, headers, timeout, true).then(function(r){
    if (r.data !== null && r.data !== undefined) return r;
    rrLog("直连返回不可用，改走默认路由重试: " + url.split("?")[0]);
    return rrRequestOnce(url, headers, timeout, false).catch(function(){ return r; });
  }).catch(function(e){
    rrLog("直连出错(" + (e && e.message ? e.message : e) + ")，改走默认路由重试: " + url.split("?")[0]);
    return rrRequestOnce(url, headers, timeout, false);
  });
}
function rrMd5(str) {
  function add(x,y){var l=(x&65535)+(y&65535),m=(x>>>16)+(y>>>16)+(l>>>16);return(m<<16)|(l&65535);}
  function rol(x,c){return(x<<c)|(x>>>(32-c));}
  function cmn(q,a,b,x,s,t){return add(rol(add(add(a,q),add(x,t)),s),b);}
  function ff(a,b,c,d,x,s,t){return cmn((b&c)|((~b)&d),a,b,x,s,t);}
  function gg(a,b,c,d,x,s,t){return cmn((b&d)|(c&(~d)),a,b,x,s,t);}
  function hh(a,b,c,d,x,s,t){return cmn(b^c^d,a,b,x,s,t);}
  function ii(a,b,c,d,x,s,t){return cmn(c^(b|(~d)),a,b,x,s,t);}
  var msg=unescape(encodeURIComponent(String(str))), words=[], n=msg.length;
  for(var i=0;i<n;i++) words[i>>2]=(words[i>>2]||0)|(msg.charCodeAt(i)<<((i%4)*8));
  words[n>>2]=(words[n>>2]||0)|(0x80<<((n%4)*8));
  words[(((n+8)>>>6)<<4)+14]=n*8;
  var a=1732584193,b=-271733879,c=-1732584194,d=271733878;
  for(var j=0;j<words.length;j+=16){
    var A=a,B=b,C=c,D=d,x=words;
    a=ff(a,b,c,d,x[j+0]||0,7,-680876936);d=ff(d,a,b,c,x[j+1]||0,12,-389564586);c=ff(c,d,a,b,x[j+2]||0,17,606105819);b=ff(b,c,d,a,x[j+3]||0,22,-1044525330);
    a=ff(a,b,c,d,x[j+4]||0,7,-176418897);d=ff(d,a,b,c,x[j+5]||0,12,1200080426);c=ff(c,d,a,b,x[j+6]||0,17,-1473231341);b=ff(b,c,d,a,x[j+7]||0,22,-45705983);
    a=ff(a,b,c,d,x[j+8]||0,7,1770035416);d=ff(d,a,b,c,x[j+9]||0,12,-1958414417);c=ff(c,d,a,b,x[j+10]||0,17,-42063);b=ff(b,c,d,a,x[j+11]||0,22,-1990404162);
    a=ff(a,b,c,d,x[j+12]||0,7,1804603682);d=ff(d,a,b,c,x[j+13]||0,12,-40341101);c=ff(c,d,a,b,x[j+14]||0,17,-1502002290);b=ff(b,c,d,a,x[j+15]||0,22,1236535329);
    a=gg(a,b,c,d,x[j+1]||0,5,-165796510);d=gg(d,a,b,c,x[j+6]||0,9,-1069501632);c=gg(c,d,a,b,x[j+11]||0,14,643717713);b=gg(b,c,d,a,x[j+0]||0,20,-373897302);
    a=gg(a,b,c,d,x[j+5]||0,5,-701558691);d=gg(d,a,b,c,x[j+10]||0,9,38016083);c=gg(c,d,a,b,x[j+15]||0,14,-660478335);b=gg(b,c,d,a,x[j+4]||0,20,-405537848);
    a=gg(a,b,c,d,x[j+9]||0,5,568446438);d=gg(d,a,b,c,x[j+14]||0,9,-1019803690);c=gg(c,d,a,b,x[j+3]||0,14,-187363961);b=gg(b,c,d,a,x[j+8]||0,20,1163531501);
    a=gg(a,b,c,d,x[j+13]||0,5,-1444681467);d=gg(d,a,b,c,x[j+2]||0,9,-51403784);c=gg(c,d,a,b,x[j+7]||0,14,1735328473);b=gg(b,c,d,a,x[j+12]||0,20,-1926607734);
    a=hh(a,b,c,d,x[j+5]||0,4,-378558);d=hh(d,a,b,c,x[j+8]||0,11,-2022574463);c=hh(c,d,a,b,x[j+11]||0,16,1839030562);b=hh(b,c,d,a,x[j+14]||0,23,-35309556);
    a=hh(a,b,c,d,x[j+1]||0,4,-1530992060);d=hh(d,a,b,c,x[j+4]||0,11,1272893353);c=hh(c,d,a,b,x[j+7]||0,16,-155497632);b=hh(b,c,d,a,x[j+10]||0,23,-1094730640);
    a=hh(a,b,c,d,x[j+13]||0,4,681279174);d=hh(d,a,b,c,x[j+0]||0,11,-358537222);c=hh(c,d,a,b,x[j+3]||0,16,-722521979);b=hh(b,c,d,a,x[j+6]||0,23,76029189);
    a=hh(a,b,c,d,x[j+9]||0,4,-640364487);d=hh(d,a,b,c,x[j+12]||0,11,-421815835);c=hh(c,d,a,b,x[j+15]||0,16,530742520);b=hh(b,c,d,a,x[j+2]||0,23,-995338651);
    a=ii(a,b,c,d,x[j+0]||0,6,-198630844);d=ii(d,a,b,c,x[j+7]||0,10,1126891415);c=ii(c,d,a,b,x[j+14]||0,15,-1416354905);b=ii(b,c,d,a,x[j+5]||0,21,-57434055);
    a=ii(a,b,c,d,x[j+12]||0,6,1700485571);d=ii(d,a,b,c,x[j+3]||0,10,-1894986606);c=ii(c,d,a,b,x[j+10]||0,15,-1051523);b=ii(b,c,d,a,x[j+1]||0,21,-2054922799);
    a=ii(a,b,c,d,x[j+8]||0,6,1873313359);d=ii(d,a,b,c,x[j+15]||0,10,-30611744);c=ii(c,d,a,b,x[j+6]||0,15,-1560198380);b=ii(b,c,d,a,x[j+13]||0,21,1309151649);
    a=ii(a,b,c,d,x[j+4]||0,6,-145523070);d=ii(d,a,b,c,x[j+11]||0,10,-1120210379);c=ii(c,d,a,b,x[j+2]||0,15,718787259);b=ii(b,c,d,a,x[j+9]||0,21,-343485551);
    a=add(a,A);b=add(b,B);c=add(c,C);d=add(d,D);
  }
  function hex(v){var s="";for(var i=0;i<4;i++)s+=("0"+((v>>>(i*8))&255).toString(16)).slice(-2);return s;}
  return hex(a)+hex(b)+hex(c)+hex(d);
}
function rrSign(path, ts, params) {
  var text=path+"t"+ts;
  Object.keys(params).sort().forEach(function(k){text+=k+params[k];});
  return rrMd5(text+"cf65GPholnICgyw1xbrpA79XVkizOdMq");
}
function rrTvHeaders(ts, sign, aliid) {
  return {"clientVersion":"1.2.2","p":"Android","deviceid":"tWEtIN7JG2DTDkBBigvj6A%3D%3D","token":"","aliid":aliid,"umid":"","clienttype":"android_qwtv_RRSP","pkt":"rrmj","t":String(ts),"sign":sign,"isAgree":"1","et":"2","Accept-Encoding":"gzip","User-Agent":"okhttp/3.12.13"};
}
function rrUuid(){return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0,v=c==="x"?r:(r&3|8);return v.toString(16).toUpperCase();});}
function rrClean(s){return String(s||"").replace(/<[^>]+>/g,"").replace(/:/g,"：").trim();}
function rrGetDetail(seriesId) {
  var path="/qwtv/drama/details";
  function attempt(direct){
    var ts=Date.now();
    var params={isAgeLimit:"false",seriesId:String(seriesId),episodeId:"",clarity:"HD",caption:"0",hevcOpen:"1"};
    var query=Object.keys(params).map(function(k){return k+"="+encodeURIComponent(params[k]);}).join("&");
    var url="https://api.gorafie.com"+path+"?"+query;
    var aliid="aY"+Math.random().toString(36).slice(2).toUpperCase().padEnd(22,"A").slice(0,22);
    return rrRequestOnce(url,rrTvHeaders(ts,rrSign(path,ts,params),aliid),6000,direct).then(function(r){
      if(r.data&&r.data.code==="0000"&&r.data.data&&Array.isArray(r.data.data.episodeList))return r.data.data;
      rrLog("详情失败 seriesId="+seriesId+" route="+(direct?"直连":"默认")+" status="+r.status+" body="+String(r.body||"").slice(0,100));
      return null;
    }).catch(function(e){ rrLog("详情出错 seriesId="+seriesId+" route="+(direct?"直连":"默认")+" err="+(e&&e.message?e.message:e)); return null; });
  }
  return attempt(true).then(function(d){ return d || attempt(false); });
}
var rrTotal = 0;
function rrSearch(keyword) {
  var params={keywords:keyword,order:"match",search_after:"",size:12};
  var query=Object.keys(params).map(function(k){return k+"="+encodeURIComponent(params[k]);}).join("&");
  var url="https://api.cluuid.cn/search/v5/season?"+query;
  var headers={"aliId":rrUuid(),"ct":"mac_rrsp","cv":"1.2.3","token":"","Accept":"*/*","Accept-Language":"zh-CN,zh-Hans;q=0.9","User-Agent":"%E4%BA%BA%E4%BA%BA%E8%A7%86%E9%A2%91 for Mac/1.0 CFNetwork/3860.600.21 Darwin/25.5.0"};
  return rrRequest(url,headers,6000).then(function(r){
    var list=r.data&&r.data.code==="0000"&&Array.isArray(r.data.data)?r.data.data:[];rrTotal=list.length;rrLog("搜索接口 code="+(r.data?r.data.code:"无响应")+" 返回 "+list.length+" 条");
    return Promise.all(list.slice(0,8).map(function(item){
      return rrGetDetail(item.id).then(function(detail){
        if(!detail||!detail.episodeList||!detail.episodeList.length)return null;
        var info=detail.dramaInfo||{}, episodes=[];
        detail.episodeList.forEach(function(ep,i){
          var sid=String(ep.sid||"").trim();if(!sid)return;
          episodes.push({episodeId:String(item.id)+"-"+sid,episodeTitle:String(ep.title||("第"+(ep.episodeNo||i+1)+"集")),episodeIndex:ep.episodeNo||i+1});
        });
        if(!episodes.length)return null;
        return {mediaId:String(item.id),title:rrClean(item.title||item.name),year:info.year||item.year||"",type:info.dramaType==="MOVIE"?"电影":(info.dramaType==="COMIC"?"动画":(info.dramaType==="VARIETY"?"综艺":"电视剧")),imageUrl:item.cover||item.cover3||"",episodes:episodes};
      }).catch(function(){return null;});
    }));
  }).then(function(rows){var ok=rows.filter(Boolean);rrLog("详情带剧集 "+ok.length+"/"+rrTotal+" 条");return ok;});
}
function renrenGetComments(episodeId) {
  var real=String(episodeId).split("-").pop();
  var url="https://static-dm.lequkeji.com/v1/produce/danmu/EPISODE/"+encodeURIComponent(real);
  var headers={"User-Agent":"%E4%BA%BA%E4%BA%BA%E8%A7%86%E9%A2%91 for Mac/1.0 CFNetwork/3860.600.21 Darwin/25.5.0","Accept":"*/*"};
  function attempt(direct){
    return rrRequestOnce(url,headers,8000,direct).then(function(r){
      var list=Array.isArray(r.data)?r.data:(r.data&&Array.isArray(r.data.data)?r.data.data:[]);
      return {status:r.status, list:list.map(function(item){
        var parts=String(item.p||"").split(","), t=parseFloat(parts[0])||0;
        var mode=parseInt(parts[1],10)||1, color=parseInt(parts[3],10)||16777215;
        var text=String(item.d||item.content||"");
        if(!text)return null;
        return {p:t.toFixed(2)+","+mode+","+color+",[renren]",m:text,t:t};
      }).filter(Boolean)};
    }).catch(function(){ return {status:0, list:[]}; });
  }
  return attempt(true).then(function(a){
    if(a.list.length || a.status===200) return a.list;
    rrLog("弹幕直连不可用(status="+a.status+")，改走默认路由重试");
    return attempt(false).then(function(b){ return b.list; });
  });
}

function renrenSearchLocal(keyword) {
 if (!renren) return Promise.resolve(null);
 return rrSearch(keyword).then(function(rows){
  if(!rows||!rows.length)return null;
  var map=loadIdMap(),amap=loadAnimeIdMap();
  var animes=rows.map(function(a){return {__local:1,source:"renren",animeId:mintAnimeId(amap,"rr:"+a.mediaId),cleanTitle:a.title,animeTitle:a.title+" ("+(a.year||"N/A")+")【"+a.type+"】from "+"本地·人人",type:(a.type==="电影"?"movie":"tvseries"),typeDescription:a.type||"tvseries",imageUrl:a.imageUrl||"",episodes:(a.episodes||[]).map(function(ep){return {episodeId:mintEpisodeId(map,"rr:"+ep.episodeId),episodeTitle:ep.episodeTitle,url:""};})};});
  saveAnimeRegistry(animes);return animes;
 }).catch(function(e){console.log("[本地弹幕] 人人视频搜索失败: "+(e&&e.message?e.message:e));return null;});
}

function renrenSearchWorker(keyword) {
  if (!apiBase) return Promise.resolve(null);
  var url = apiBase + "/api/v2/search/episodes?anime=" + encodeURIComponent(keyword);
  rrLog("本地详情不可用，改从回源取人人: " + url);
  return new Promise(function (resolve) {
    $httpClient.get({ url: url, timeout: 45000, node: "DIRECT", policy: "DIRECT" }, function (err, resp, data) {
      if (err || !data) { rrLog("回源请求出错: " + (err || "无数据")); resolve(null); return; }
      var body = null;
      try { body = JSON.parse(data); } catch (e) {}
      if (!body || !body.animes || !body.animes.length) { rrLog("回源返回不可用 status=" + (resp && resp.status) + " body=" + String(data || "").slice(0, 150)); resolve(null); return; }
      rrLog("回源返回 " + body.animes.length + " 条: " + body.animes.slice(0, 3).map(function (a) { return a.animeTitle; }).join(" | "));
      var animes = body.animes.filter(function (a) { return /renren/i.test(a.animeTitle || ""); }).map(function (a) {
        return {
          __local: 1, __remote: 1, source: "renren", animeId: a.animeId,
          cleanTitle: String(a.animeTitle || "").replace(/\s*\(\d{4}\).*$/, "").trim(),
          animeTitle: String(a.animeTitle || "").replace(/from\s+renren\b/gi, "from 本地·人人"),
          type: a.type || "tvseries", typeDescription: a.typeDescription || a.type || "tvseries",
          imageUrl: a.imageUrl || "",
          episodes: (a.episodes || []).map(function (ep) { return { episodeId: ep.episodeId, episodeTitle: String(ep.episodeTitle || "").replace(/【renren】/g, "【人人】"), url: "" }; })
        };
      }).filter(function (a) { return a.episodes.length; });
      if (!animes.length) { rrLog("回源结果里没有带剧集的人人结果"); resolve(null); return; }
      saveAnimeRegistry(animes);
      rrLog("回源人人命中 " + animes.length + " 条");
      resolve(animes);
    });
  });
}
function renrenSearch(keyword) {
  return renrenSearchLocal(keyword).then(function (r) {
    if (r && r.length) return r;
    return renrenSearchWorker(keyword);
  });
}

/* ---------------- router ---------------- */
function lightAnime(a) {
  return {
    animeId: a.animeId, bangumiId: String(a.animeId), animeTitle: a.animeTitle,
    aliases: [], type: a.type, typeDescription: a.typeDescription,
    imageUrl: a.imageUrl || "", startDate: (function () { var ym = String(a.animeTitle || "").match(/\((\d{4})\)/); return ym ? ym[1] + "-01-01T00:00:00Z" : ""; })(),
    episodeCount: (a.episodes || []).length, rating: 0, isFavorited: false, source: "renren"
  };
}
function fullAnime(a) {
  var c = {};
  for (var k in a) { if (k !== "__local" && k !== "__remote" && k !== "cleanTitle") c[k] = a[k]; }
  return c;
}
function epNumFromTitle(t) { var m = String(t || "").match(/第\s*(\d{1,4})\s*集/); return m ? parseInt(m[1], 10) : 0; }
var ZHNUM = { "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10, "十一": 11, "十二": 12, "十三": 13, "十四": 14, "十五": 15, "十六": 16, "十七": 17, "十八": 18, "十九": 19, "二十": 20, "二十一": 21, "二十二": 22, "二十三": 23, "二十四": 24, "二十五": 25 };
function seasonOfTitle(t) {
  var m = String(t || "").match(/第\s*([一二三四五六七八九十\d]+)\s*季/);
  if (!m) return 1;
  if (/^\d+$/.test(m[1])) return parseInt(m[1], 10);
  return ZHNUM[m[1]] || 1;
}
function parseFileName(name) {
  var s = String(name || "").replace(/\.[a-z0-9]{2,4}$/i, "");
  var season = 0, episode = 0;
  var m = s.match(/[Ss](\d{1,2})[Ee](\d{1,3})/);
  if (m) { season = parseInt(m[1], 10); episode = parseInt(m[2], 10); }
  var mz = s.match(/第\s*(\d{1,3})\s*集/); if (mz && !episode) episode = parseInt(mz[1], 10);
  var ms = s.match(/第\s*([一二三四五六七八九十\d]+)\s*季/); if (ms && !season) season = /^\d+$/.test(ms[1]) ? parseInt(ms[1], 10) : (ZHNUM[ms[1]] || 0);
  var title = s.replace(/[._]+/g, " ").replace(/\[.*?\]|\(.*?\)/g, " ")
    .replace(/[Ss]\d{1,2}[Ee]\d{1,3}.*/i, "").replace(/第\s*[一二三四五六七八九十\d]+\s*[季集].*/g, "")
    .replace(/\b(1080p|720p|2160p|4k|web[- ]?dl|h\.?264|h\.?265|x264|x265|hevc|bluray|bdrip|aac|dts|remux)\b/ig, " ")
    .replace(/\s+/g, " ").trim();
  return { title: title, season: season, episode: episode };
}

var url = String($request.url || "");
var rest = url.replace(/^https?:\/\/[^/]+/, "");
var mSearchAnime = rest.match(/^\/api\/v2\/search\/anime\?(.+)$/);
var mSearchEps = rest.match(/^\/api\/v2\/search\/episodes\?(.+)$/);
var mBangumi = rest.match(/^\/api\/v2\/bangumi\/(\d+)/);
var mComment = rest.match(/^\/api\/v2\/comment\/(\d+)/);
var mMatch = /\/api\/v2\/match/.test(rest);

function qsParam(qs, key) {
  var out = "";
  String(qs || "").split("&").forEach(function (kv) {
    var p = kv.split("=");
    if (p[0] === key) { try { out = decodeURIComponent(p.slice(1).join("=") || ""); } catch (e) { out = p.slice(1).join("=") || ""; } }
  });
  return out;
}
function cleanKw(kw) {
  return String(kw || "").replace(/【本地】/g, "").replace(/\((?:19|20)\d{2}\)|\(N\/A\)/g, "").replace(/【[^】]*】\s*from\s+\S+\s*$/i, "").replace(/\s*from\s+\S+\s*$/i, "").trim();
}


var isRRSettings = /^\/rr-settings(\/save)?$/.test(rest);
function replyHTML(html) { $done({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "text/html; charset=utf-8" }, body: html }); }
function handleRRSettings() {
  if (/\/save$/.test(rest)) {
    var b = String($request.body || "");
    var m = b.match(/(?:^|&)apiBase=([^&]*)/);
    var val = m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : "";
    var cfg = {};
    try { cfg = JSON.parse($prefs.valueForKey("RenrenOnlyQX") || "{}"); } catch (e) {}
    cfg.ApiBase = String(val || "").replace(/\/+$/, "");
    $prefs.setValueForKey(JSON.stringify(cfg, null, 2), "RenrenOnlyQX");
    replyHTML("<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>已保存</title></head><body style='font-family:-apple-system;padding:24px'><h3>已保存</h3><p>回源地址：" + (cfg.ApiBase || "(空)") + "</p><p>下一次搜索生效。</p></body></html>");
    return;
  }
  var cur = String(apiBase || "").replace(/"/g, "&quot;");
  replyHTML("<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>人人弹幕设置</title></head><body style='font-family:-apple-system;padding:24px'><h3>弹幕-人人视频 · 设置</h3><p style='color:#666'>本地详情接口被拒（如 403）时，插件改从这个 danmu_api 地址取人人的结果与弹幕。留空则纯本地。</p><form method='POST' action='/rr-settings/save'><p><input name='apiBase' value='" + cur + "' placeholder='https://你的 danmu_api 地址' style='width:100%;padding:10px;font-size:16px;box-sizing:border-box'></p><p><button type='submit' style='padding:10px 22px;font-size:16px'>保存</button></p></form></body></html>");
}
if (isRRSettings) { handleRRSettings(); } else if (mSearchAnime || mSearchEps) {
  var kw = cleanKw(qsParam((mSearchAnime || mSearchEps)[1], mSearchAnime ? "keyword" : "anime"));
  var epParam = mSearchEps ? qsParam(mSearchEps[1], "episode") : "";
  if (!kw) { doneJSON({ errorCode: 0, success: true, errorMessage: "", animes: [] }); }
  else {
    renrenSearch(kw).then(function (animes) {
      animes = animes || [];
      if (mSearchAnime) {
        doneJSON({ errorCode: 0, success: true, errorMessage: "", animes: animes.map(lightAnime), tmdbSeasonBoundaries: null });
      } else {
        var out = animes.map(fullAnime);
        var target = parseInt(epParam, 10);
        if (target) {
          out = out.map(function (a) {
            var eps = (a.episodes || []).filter(function (ep, i) { return epNumFromTitle(ep.episodeTitle) === target || (epNumFromTitle(ep.episodeTitle) === 0 && i + 1 === target); });
            var c = {}; for (var k in a) c[k] = a[k]; c.episodes = eps; return c;
          }).filter(function (a) { return a.episodes.length; });
        }
        doneJSON({ errorCode: 0, success: true, errorMessage: "", animes: out });
      }
    }).catch(function () { doneJSON({ errorCode: 0, success: true, errorMessage: "", animes: [] }); });
  }
} else if (mBangumi) {
  var reg = loadAnimeRegistry();
  var entry = reg[mBangumi[1]];
  if (entry && entry.episodes && entry.episodes.length) {
    var aid = parseInt(mBangumi[1], 10);
    doneJSON({
      errorCode: 0, success: true, errorMessage: "",
      bangumi: {
        animeId: aid, bangumiId: mBangumi[1], animeTitle: entry.animeTitle,
        imageUrl: entry.imageUrl || "", isOnAir: true, airDay: 1, isFavorited: false, rating: 0,
        type: entry.type, typeDescription: entry.typeDescription,
        seasons: [{ id: "season-" + aid, airDate: "", name: "Season 1", episodeCount: entry.episodes.length }],
        episodes: entry.episodes.map(function (ep, i) {
          return { seasonId: "season-" + aid, episodeId: ep.episodeId, episodeTitle: ep.episodeTitle, episodeNumber: String(i + 1), airDate: "", url: ep.url || "" };
        })
      }
    });
  } else {
    doneJSON({ errorCode: 0, success: false, errorMessage: "not found", bangumi: null });
  }
} else if (mComment) {
  var map = loadIdMap();
  var raw = map[mComment[1]];
  console.log("[人人视频] 弹幕请求 episodeId=" + mComment[1] + " 本地映射=" + (raw || "无"));
  if (raw && raw.indexOf("rr:") === 0) {
    renrenGetComments(raw.slice(3)).then(function (comments) {
      comments = (comments || []).sort(function (x, y) { return x.t - y.t; }).slice(0, 8000);
      console.log("[人人视频] 本地弹幕 " + comments.length + " 条");
      doneJSON({ errorCode: 0, success: true, errorMessage: "", count: comments.length, comments: comments });
    }).catch(function () { doneJSON({ errorCode: 0, success: true, errorMessage: "", count: 0, comments: [] }); });
  } else if (apiBase) {
    console.log("[人人视频] 转回源取弹幕: " + apiBase + "/api/v2/comment/" + mComment[1]);
    $httpClient.get({ url: apiBase + "/api/v2/comment/" + mComment[1] + "?from=0&withRelated=true&chConvert=0", timeout: 30000, node: "DIRECT", policy: "DIRECT" }, function (err, resp, data) {
      var body = null;
      try { body = JSON.parse(data || "null"); } catch (e) {}
      if (body && body.comments) {
        console.log("[人人视频] 回源弹幕 " + body.comments.length + " 条");
        doneJSON({ errorCode: 0, success: true, errorMessage: "", count: body.count || body.comments.length, comments: body.comments });
      } else {
        console.log("[人人视频] 回源弹幕失败 err=" + (err || "") + " status=" + (resp && resp.status));
        doneJSON({ errorCode: 0, success: true, errorMessage: "", count: 0, comments: [] });
      }
    });
  } else {
    doneJSON({ errorCode: 0, success: true, errorMessage: "", count: 0, comments: [] });
  }
} else if (mMatch) {
  var body = {};
  try { body = JSON.parse($request.body || "{}"); } catch (e) { body = {}; }
  var pf = parseFileName(body.fileName || body.animeTitle || "");
  if (!pf.title) { doneJSON({ errorCode: 0, success: true, errorMessage: "", isMatched: false, matches: [] }); }
  else {
    renrenSearch(pf.title).then(function (animes) {
      animes = animes || [];
      var wantSeason = pf.season || 1;
      var hit = null;
      for (var i = 0; i < animes.length; i++) {
        if (seasonOfTitle(animes[i].cleanTitle || animes[i].animeTitle) === wantSeason) { hit = animes[i]; break; }
      }
      if (!hit) hit = animes[0] || null;
      if (!hit || !(hit.episodes || []).length) { doneJSON({ errorCode: 0, success: true, errorMessage: "", isMatched: false, matches: [] }); return; }
      var wantEp = pf.episode || 1;
      var ep = null;
      for (var j = 0; j < hit.episodes.length; j++) {
        if (epNumFromTitle(hit.episodes[j].episodeTitle) === wantEp || (epNumFromTitle(hit.episodes[j].episodeTitle) === 0 && j + 1 === wantEp)) { ep = hit.episodes[j]; break; }
      }
      if (!ep) ep = hit.episodes[0];
      doneJSON({
        errorCode: 0, success: true, errorMessage: "", isMatched: true,
        matches: [{ episodeId: ep.episodeId, animeId: hit.animeId, animeTitle: hit.animeTitle, episodeTitle: ep.episodeTitle, type: hit.type, typeDescription: hit.typeDescription, shift: 0, imageUrl: hit.imageUrl || "", url: "" }]
      });
    }).catch(function () { doneJSON({ errorCode: 0, success: true, errorMessage: "", isMatched: false, matches: [] }); });
  }
} else {
  $done({});
}
