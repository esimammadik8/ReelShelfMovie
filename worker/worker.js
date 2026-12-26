// Cloudflare Worker: a middle man between your website and TMDB.
//   /api/...  -> https://api.themoviedb.org/3/...   (movie data)
//   /img/...  -> https://image.tmdb.org/t/p/...     (images)
// Secret needed in Cloudflare: TMDB_KEY (your TMDB API key)

const CORS = {
  "Access-Control-Allow-Origin": "*", // later, put your site address here instead of *
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS")
      return new Response(null, { headers: CORS });
    if (request.method !== "GET")
      return new Response("Method not allowed", { status: 405, headers: CORS });

    const url = new URL(request.url);
    let target;

    if (url.pathname.startsWith("/api/")) {
      target = new URL("https://api.themoviedb.org/3" + url.pathname.slice(4));
      url.searchParams.forEach((v, k) => target.searchParams.set(k, v));
      target.searchParams.set("api_key", env.TMDB_KEY); // the real key is added here
    } else if (url.pathname.startsWith("/img/")) {
      target = new URL("https://image.tmdb.org/t/p" + url.pathname.slice(4));
    } else {
      return new Response("Not found", { status: 404, headers: CORS });
    }

    const res = await fetch(target.toString(), {
      cf: {
        cacheEverything: true,
        cacheTtl: url.pathname.startsWith("/img/") ? 86400 : 300,
      },
    });

    const out = new Response(res.body, res);
    Object.entries(CORS).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  },
};
