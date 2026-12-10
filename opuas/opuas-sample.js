/*
 * OpuAs 样本 · Quantumult X 任务脚本
 * 手动运行：拉取免 Key 样本 JSON，通知显示最新一场已完赛比赛的比分/xG/射门/事件数。
 * task_local 示例：
 * 0 9 * * * https://raw.githubusercontent.com/lailetijian-prog/danmu-api-test/main/opuas/opuas-sample.js, tag=OpuAs足球样本, enabled=false
 */
var URL = "https://opuas.kaimoweb.cloud/api/sample";

$task.fetch({ url: URL, method: "GET" }).then(function (resp) {
  try {
    var d = JSON.parse(resp.body);
    var m = d.match || {};
    var fs = m.feed_summary || {};
    var home = (fs.teams && fs.teams.home) || {};
    var away = (fs.teams && fs.teams.away) || {};
    var xg = fs.expected_goals || {};
    var shots = (m.xg_shots && m.xg_shots.shots && m.xg_shots.shots.length) || 0;
    var events = (m.event_timeline && m.event_timeline.event_count) || 0;
    var title = (home.name || "?") + " " + (home.score != null ? home.score : "-") +
      " - " + (away.score != null ? away.score : "-") + " " + (away.name || "?");
    var sub = (fs.league || "") + " · " + (fs.start_time || "");
    var body = "xG " + (xg.home != null ? xg.home : "-") + " - " + (xg.away != null ? xg.away : "-") +
      "｜射门 " + shots + " 脚｜事件 " + events + " 个";
    $notify("⚽ " + title, sub, body, { "open-url": "https://opuas.kaimoweb.cloud/sample" });
  } catch (e) {
    $notify("OpuAs 样本", "解析失败", String(e && e.message ? e.message : e));
  }
  $done();
}, function (err) {
  $notify("OpuAs 样本", "请求失败", String(err && err.error ? err.error : err));
  $done();
});
