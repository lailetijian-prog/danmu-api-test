/*
 * OpuAs 样本 · Quantumult X 任务脚本
 * 手动运行：拉取免 Key 样本 JSON，详情页 Logs 输出完整战报（进球/xG/射门），
 * 同时弹一条简短通知。task_local 示例：
 * 0 9 * * * https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/opuas/opuas-sample.js, tag=OpuAs足球样本, enabled=false
 */
var URL = "https://opuas.kaimoweb.cloud/api/sample";
var t0 = Date.now();
console.log("🔔OpuAs足球样本，开始！");

function nm(x) { return (x && x.name) || "?"; }
function zh(x) {
  return (x && x.localized && x.localized.zh) || (x && x.label) || "";
}
function f3(n) { return n == null ? "-" : Number(n).toFixed(3); }

$task.fetch({ url: URL, method: "GET" }).then(function (resp) {
  try {
    var d = JSON.parse(resp.body);
    var m = d.match || {};
    var fs = m.feed_summary || {};
    var home = (fs.teams && fs.teams.home) || {};
    var away = (fs.teams && fs.teams.away) || {};
    var xg = fs.expected_goals || {};
    var shots = (m.xg_shots && m.xg_shots.shots) || [];
    var events = (m.event_timeline && m.event_timeline.event_count) || 0;
    var title = nm(home) + " " + (home.score != null ? home.score : "-") +
      " - " + (away.score != null ? away.score : "-") + " " + nm(away);

    var lines = [];
    lines.push("==============📣系统通知📣==============");
    lines.push("⚽ " + title);
    lines.push((fs.league_localized && fs.league_localized.zh || fs.league || "") +
      " · " + (fs.start_time || "") + " · 全场");
    lines.push("");
    lines.push("【进球】");
    var goals = shots.filter(function (s) {
      return s.shot_type && s.shot_type.label === "Goal";
    }).sort(function (a, b) { return a.minute - b.minute; });
    if (!goals.length) lines.push("无进球");
    goals.forEach(function (g, i) {
      lines.push("【" + (i + 1) + "】" + g.minute + "' " + nm(g.player) +
        "（" + nm(g.team) + "）xG " + f3(g.expected_goals));
    });
    lines.push("");
    lines.push("【球队数据】");
    lines.push(nm(home) + "：射门 " + (xg.home_shots != null ? xg.home_shots : "-") +
      "｜xG " + f3(xg.home));
    lines.push(nm(away) + "：射门 " + (xg.away_shots != null ? xg.away_shots : "-") +
      "｜xG " + f3(xg.away));
    lines.push("");
    lines.push("【射门 xG Top 5】");
    shots.slice().sort(function (a, b) {
      return (b.expected_goals || 0) - (a.expected_goals || 0);
    }).slice(0, 5).forEach(function (s, i) {
      lines.push("【" + (i + 1) + "】" + s.minute + "' " + nm(s.player) +
        "（" + nm(s.team) + "）" + zh(s.shot_type) + " xG " + f3(s.expected_goals));
    });
    lines.push("");
    lines.push("全场事件 " + events + " 个｜射门 " + shots.length + " 脚");
    console.log(lines.join("\n"));

    $notify("⚽ " + title,
      (fs.league || "") + " · " + (fs.start_time || ""),
      "xG " + f3(xg.home) + " - " + f3(xg.away) +
      "｜射门 " + shots.length + " 脚｜事件 " + events + " 个",
      { "open-url": "https://opuas.kaimoweb.cloud/sample" });
  } catch (e) {
    console.log("解析失败：" + (e && e.message ? e.message : e));
    $notify("OpuAs 样本", "解析失败", String(e && e.message ? e.message : e));
  }
  console.log("🔔OpuAs足球样本，结束！ 🕐 " + ((Date.now() - t0) / 1000).toFixed(3) + " 秒");
  $done();
}, function (err) {
  console.log("请求失败：" + (err && err.error ? err.error : err));
  $notify("OpuAs 样本", "请求失败", String(err && err.error ? err.error : err));
  $done();
});
