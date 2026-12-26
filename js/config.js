// The address of YOUR proxy (the Cloudflare Worker). Change this one line.
// No "/" at the end.
const PROXY = "https://reelshelfmovie.esimammadik8.workers.dev";

const TMDB = {
  API_KEY: "",                       // the key now lives inside the Worker, not here
  BASE: PROXY + "/api",              // movie data  -> api.themoviedb.org/3
  IMG: PROXY + "/img/w500",          // small posters -> image.tmdb.org/t/p/w500
  IMG_BIG: PROXY + "/img/w1280",     // big backdrops -> image.tmdb.org/t/p/w1280
};
//tmdb links (now through the proxy)

const SUPABASE = {
  URL: "https://niuftnnyvojqajiaptfv.supabase.co",
  KEY: "sb_publishable_qqEBmLmF_M8y3dvQ7dd0zg_OTYMi_tL",
};
//supabase url link and key
export { TMDB, SUPABASE };