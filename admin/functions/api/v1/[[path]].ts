/**
 * Pages Function: 通過 Service Binding 代理所有 /api/* 請求到 Worker
 *
 * 使用 Service Bindings 實現 Pages ↔ Worker 零延遲內部通信
 * 不走公網，不消耗額外 subrequest 配額
 *
 * 配置: admin/wrangler.jsonc 中需添加 services 綁定:
 *   { "binding": "API", "service": "cfstack-cms" }
 */

interface Env {
  API: Fetcher; // Service binding to cfstack-cms Worker
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const targetUrl = new URL(url.pathname + url.search, 'https://cfstack-cms.internal');

  // 如果 Service Binding 未配置，返回錯誤（不暴露請求詳情）
  if (!context.env.API) {
    return new Response(
      JSON.stringify({
        code: 500,
        msg: 'Service Binding 未配置，請聯繫管理員',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      },
    );
  }

  try {
    // 通過 Service Binding 轉發請求 (零延遲，不走公網)
    const response = await context.env.API.fetch(targetUrl.toString(), {
      method: context.request.method,
      headers: context.request.headers,
      body: context.request.body,
    });

    // 透傳 Worker 響應與 CORS 頭（由 Worker 統一依站點白名單與 P0-2 安全規則控制）
    // 不在此層硬寫 Access-Control-Allow-Origin: *，避免覆蓋 Access-Control-Max-Age 或繞過 admin/auth 限制
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } catch (e) {
    // Service Binding 調用失敗（不暴露請求詳情给前端）
    return new Response(
      JSON.stringify({
        code: 500,
        msg: '後端服務調用失敗，請稍後重試',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      },
    );
  }
};
