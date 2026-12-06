/**
 * Danmu API Test — isolated Cloudflare Worker scaffold.
 * Not yet a production-compatible DandanPlay implementation.
 */
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
    "cache-control": "no-store"
  }
});

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET,POST,OPTIONS",
        "access-control-allow-headers": "content-type,authorization"
      }
    });

    if (url.pathname === "/health") return json({
      ok: true,
      service: "danmu-api-test",
      stage: "scaffold",
      providers: {
        iqiyi: "not_implemented",
        youku: "not_implemented",
        tencent: "not_implemented",
        mgtv: "not_implemented",
        bilibili: "not_implemented",
        renren: "not_implemented"
      }
    });

    if (url.pathname.startsWith("/api/v2/")) return json({
      error: "not_implemented",
      message: "测试骨架已就绪，但弹弹 Play 兼容接口和上游 provider 尚未接入。",
      path: url.pathname
    }, 501);

    return json({ error: "not_found" }, 404);
  }
};
