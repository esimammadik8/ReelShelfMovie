import { bootPage } from "./app.js";
import { app, authUrl } from "./auth.js";
import { api } from "./api.js";
import { favorites } from "./favorites.js";
import { movieCard, bindFavButtons, bindImageFallback, fadeIn, addBackgroundCover } from "./ui.js";

const grid = document.getElementById("grid");
const status = document.getElementById("status");
let movies = [];
//render nav and set the list and get Element By Id
sessionStorage.setItem("backTo", "favorites.html");
// Draws as many skeleton cards as we had favorites last time.
// It runs immediately, before the session and the favorites are loaded.
function showSkeleton() {
  const n = Math.min(Number(localStorage.getItem("favCount")) || 0, 24);
  grid.innerHTML = '<div class="skel-card"></div>'.repeat(n);
}
showSkeleton();

// The database only keeps a snapshot (title, poster...) from the moment the heart
// was pressed. Fresh data from TMDB (in the current site language) is kept here.
const live = new Map(); // movie id -> fresh data

async function refreshFromTmdb() {
  const list = favorites.all();
  const results = await Promise.allSettled(list.map((m) => api.movie(m.id))); // all at once
  results.forEach((r, i) => {
    if (r.status === "fulfilled") live.set(list[i].id, r.value);
  });
}

// fresh data when we have it, otherwise the saved snapshot
function view(m) {
  const l = live.get(m.id);
  if (!l) return m;
  return {
    ...m,
    title: l.title || m.title,
    poster_path: l.poster_path || m.poster_path,
    vote_average: l.vote_average,
    release_date: l.release_date || m.release_date,
  };
}

function draw() {
  movies = favorites.all().map(view);
  grid.innerHTML = movies.map(movieCard).join("");
  status.innerHTML = movies.length
    ? ""
    : `Nothing saved yet. <a href="index.html">Browse movies</a> and tap the heart to save one.`;
}
//draw function

bootPage("fav", async () => {
  // guests don't see any favorites
  if (!app.user) {
    grid.innerHTML = ""; // remove the skeleton
    document.getElementById("fav-title").hidden = true;
    status.innerHTML = `Favorites are saved to your account.
      <a href="${authUrl("signin")}">Sign in</a> / <a href="${authUrl("signup")}">Sign up</a> to see yours.`;
    return;
  }
  bindFavButtons(
    grid,
    () => movies.concat(favorites.all()),
    () => draw(),
  );
  bindImageFallback(grid);
  // the skeleton stays on screen while TMDB answers
  if (favorites.all().length) await refreshFromTmdb();
  draw();
  fadeIn(grid);
});
addBackgroundCover();