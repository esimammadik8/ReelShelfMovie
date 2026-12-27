import { TMDB } from "./config.js";
// site language, saved by the language button in the header
const LANG = localStorage.getItem("lang") === "fa-IR" ? "fa-IR" : "en-US";
const CONTENT_LANG = LANG === "fa-IR" ? "fa" : "en";
async function tmdb(path, params = {}) {
  const url = new URL(TMDB.BASE + path);
  url.searchParams.set("api_key", TMDB.API_KEY);
  url.searchParams.set("language", LANG);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url);
  if (!res.ok) throw new Error("Request failed (" + res.status + ")");
  return res.json();
}
//Language link section, key, and error throwing
// TMDB has no Persian genre names, so genres are always loaded in English
// (the list never changes, so it is fetched once and kept)

const api = {
  popular: (page = 1) => tmdb("/movie/popular", { page }),
  search: (query, page = 1) => tmdb("/search/movie", { query, page }),
  byGenre: (genreId, page = 1) =>
    tmdb("/discover/movie", {
      with_genres: genreId,
      sort_by: "popularity.desc",
      page,
    }),
  genres: () => tmdb("/genre/movie/list", { language: "en-US" }),
  movie: (id) => tmdb("/movie/" + id),
};
//api object
export { LANG, CONTENT_LANG, api };
