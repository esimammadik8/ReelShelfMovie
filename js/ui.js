import { TMDB } from "./config.js";
import { LANG, CONTENT_LANG } from "./api.js";
import { app, authUrl } from "./auth.js";
import { favorites } from "./favorites.js";

function fadeIn(el, delay = 60) {
  if (!el) return;
  el.style.setProperty("--delay", delay + "ms");
  el.classList.remove("fade-in");
  void el.offsetWidth;
  el.classList.add("fade-in");
}
//animation
function renderNav(active) {
  const cls = (name) => (active === name ? "on" : "");
  let links;
  if (app.user) {
    // logged in: profile (user id), favorites, my comments
    links = `
      <a href="profile.html" class="${cls("profile")}">Profile</a>
      <a href="favorites.html" class="${cls("fav")}">Favorites
        <span class="count" id="fav-count">${favorites.all().length}</span></a>
      <a href="my-comments.html" class="${cls("comments")}">Comments</a>`;
  } else {
    // guest: just sign in / sign up
    links = `
      <a href="${authUrl("signin")}" class="${cls("signin")}">Sign in</a>
      <a href="${authUrl("signup")}" class="${cls("signup")}">Sign up</a>`;
  }
  document.getElementById("nav").innerHTML = `
    <a class="brand" href="index.html">ReelShelfMovie</a>
    <nav>
      <a href="index.html" class="${cls("home")}">Browse</a>
      ${links}
      <button type="button" id="lang-btn" class="chip">${LANG === "fa-IR" ? "ENGLISH" : "فارسی"}</button>
    </nav>`;
  // language button: save the other language and reload so everything is fetched again
  document.getElementById("lang-btn").addEventListener("click", () => {
    localStorage.setItem("lang", LANG === "fa-IR" ? "en-US" : "fa-IR");
    location.reload();
  });
  const on = document.querySelector("#nav nav a.on");
  if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
}
//render nav function and no off class style and coounting Favorites
function updateFavCount() {
  const el = document.getElementById("fav-count");
  if (el) el.textContent = favorites.all().length;
}
//updating coount of Favorites
function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
//security for innerhtml
function posterUrl(path) {
  return path ? TMDB.IMG + path : "";
}
//posterUrl
function movieCard(m, opts = {}) {
  const year = (m.release_date || "").slice(0, 4) || "—";
  const rating = m.vote_average ? m.vote_average.toFixed(1) : "–";
  const faved = favorites.has(m.id);
  return `
    <article class="card">
      <a href="movie.html?id=${m.id}" class="poster">
        ${
          m.poster_path
            ? `<img src="${posterUrl(m.poster_path)}" alt="${esc(m.title)} poster" decoding="async"${opts.eager ? "" : ' loading="lazy"'}>`
            : `<div class="no-poster">${esc(m.title)}</div>`
        }
        <span class="rating">${rating}</span>
      </a>
      <div class="meta">
        <div>
          <h3 dir="auto" lang="${CONTENT_LANG}">${esc(m.title)}</h3>
          <p>${year}</p>
        </div>
        <button class="fav ${faved ? "on" : ""}" data-id="${m.id}"
          aria-label="${faved ? "Remove from favorites" : "Add to favorites"}"
          aria-pressed="${faved}">${faved ? "♥" : "♡"}</button>
      </div>
    </article>`;
}
//card style and api call
function bindFavButtons(container, getMovies, onChange) {
  container.addEventListener("click", async (e) => {
    const btn = e.target.closest(".fav");
    if (!btn) return;
    // guests can't save favorites: show the sign-in notification instead
    if (!app.user) {
      showSignInToast();
      return;
    }
    const movie = getMovies().find((m) => m.id === Number(btn.dataset.id));
    if (!movie) return;
    btn.disabled = true;
    try {
      const now = await favorites.toggle(movie);
      btn.classList.toggle("on", now);
      btn.textContent = now ? "♥" : "♡";
      btn.setAttribute("aria-pressed", now);
      btn.setAttribute(
        "aria-label",
        now ? "Remove from favorites" : "Add to favorites",
      );
      updateFavCount();
      if (onChange) onChange(movie, now);
    } catch (err) {
      console.error(err);
      showToast("Could not update your favorites. Please try again.");
    } finally {
      btn.disabled = false;
    }
  });
}
//fav btn
function bindImageFallback(container) {
  container.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (img.tagName !== "IMG") return;
      console.warn("Poster failed to load:", img.src);
      const box = document.createElement("div");
      box.className = "no-poster";
      box.textContent = img.alt.replace(/ poster$/, "");
      img.replaceWith(box);
    },
    true,
  );
}
//if image does not exist this function work
// ---------- notification (toast) ----------
let toastTimer;
function hideToast() {
  const el = document.getElementById("toast");
  if (el) el.hidden = true;
  clearTimeout(toastTimer);
}
// shows a message with an X; disappears by itself after `ms` (default 8 seconds)
function showToast(html, ms = 8000) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.innerHTML = `<p>${html}</p>
    <button type="button" class="toast-x" aria-label="Close notification">×</button>`;
  el.querySelector(".toast-x").addEventListener("click", hideToast);
  el.hidden = false;
  el.classList.remove("toast-in");
  void el.offsetWidth; // restart the slide-in animation
  el.classList.add("toast-in");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms);
}
function showSignInToast() {
  showToast(`If you want to save your favorites or leave a comment under a video,
    <a href="${authUrl("signin")}">click to Sign in</a>
    <br>
    <a href="${authUrl("signup")}">Or Sign up</a>`);
}



function addBackgroundCover() {
  const backgrounds = [
      "image/back0.png",
      "image/back1.png",
      "image/back2.png",
      "image/back0.png",
      "image/back5.png",
      "image/back6.png",
      "image/back7.png",
      "image/back8.png",
      "image/back9.png",
      "image/back.png"
  ];

  const randomIndex = Math.floor(Math.random() * backgrounds.length);

  document.body.style.backgroundImage = `url("${backgrounds[randomIndex]}")`;
}



export {
  fadeIn,
  renderNav,
  updateFavCount,
  esc,
  posterUrl,
  movieCard,
  bindFavButtons,
  bindImageFallback,
  showToast,
  showSignInToast,
  addBackgroundCover,
};
