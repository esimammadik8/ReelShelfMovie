import { bootPage } from "./app.js";
import { TMDB } from "./config.js";
import { api, CONTENT_LANG } from "./api.js";
import { app } from "./auth.js";
import { favorites } from "./favorites.js";
import { addBackgroundCover } from "./ui.js";
import {
  posterUrl,
  esc,
  fadeIn,
  showSignInToast,
  updateFavCount,
  showToast,
} from "./ui.js";

const BACK = new Map([
  ["index.html", "← Back to browse"],
  ["favorites.html", "← Back to favorites"],
  ["my-comments.html", "← Back to comments"],
]);
const cameFrom = sessionStorage.getItem("backTo");
if (BACK.has(cameFrom)) {
  const backLink = document.getElementById("back");
  backLink.href = cameFrom;
  backLink.textContent = BACK.get(cameFrom);
}
const box = document.getElementById("detail");
const id = new URLSearchParams(location.search).get("id");
//nav is home active box Variable get all detail and id creat string url for each web location
bootPage("", async function () {
  if (!id) {
    box.removeAttribute("aria-busy");
    box.innerHTML = `<p class="status">No movie selected. <a href="index.html">Back to browse</a></p>`;
    return;
  }
  //check if user came in site without clicking a movie
  try {
    const m = await api.movie(id);
    document.title = m.title + " · ReelShelfMovie";
    //change the title
    const faved = !!app.user && favorites.has(m.id);
    //check the movie is fav or not
    const hours = m.runtime
      ? `${Math.floor(m.runtime / 60)} hours and ${m.runtime % 60} min`
      : "";
    //set time hours and min
    box.innerHTML = `
      ${m.backdrop_path ? `<div class="backdrop" style="background-image:url('${TMDB.IMG_BIG + m.backdrop_path}')"></div>` : ""}
      <div class="detail-body">
        <div class="detail-poster">
          ${m.poster_path ? `<img src="${posterUrl(m.poster_path)}" alt="${esc(m.title)} poster">` : `<div class="no-poster">${esc(m.title)}</div>`}
        </div>
        <div class="detail-info">
          <h1 dir="auto" lang="${CONTENT_LANG}">${esc(m.title)}</h1>
          ${m.tagline ? `<p class="tagline" dir="auto" lang="${CONTENT_LANG}">${esc(m.tagline)}</p>` : ""}
          <p class="facts">
            <strong>${m.vote_average ? m.vote_average.toFixed(1) : "–"}</strong> / 10
            (${m.vote_count} votes)
            ${m.release_date ? "&nbsp;|&nbsp;" + m.release_date : ""}
            ${hours ? "&nbsp;|&nbsp;" + hours : ""}
          </p>
          <p class="genres">${m.genres.map((g) => `<span class="chip static">${esc(g.name)}</span>`).join("")}</p>
          <p class="overview" dir="auto" lang="${CONTENT_LANG}">${esc(m.overview) || "No description available."}</p>
          <button id="fav-btn" class="btn ${faved ? "on" : ""}" aria-pressed="${faved}">
          ${faved ? "♥ In your favorites" : "♡ Add to favorites"}</button>
        </div>
      </div>`;
    //inerHTML get data by API
    fadeIn(box);
    document.getElementById("fav-btn").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      // guests: show the sign-in notification instead of saving
      if (!app.user) {
        showSignInToast();
        return;
      }
      btn.disabled = true;
      try {
        const now = await favorites.toggle(m);
        btn.classList.toggle("on", now);
        btn.textContent = now ? "♥ In your favorites" : "♡ Add to favorites";
        btn.setAttribute("aria-pressed", now);
        updateFavCount();
      } catch (err) {
        console.error(err);
        showToast("Could not update your favorites. Please try again.");
      } finally {
        btn.disabled = false;
      }
    });
    //call fav-btn and check fav-btn
  } catch (err) {
    box.innerHTML = `<p class="status">Could not load this movie. Check your API key and connection.</p>`;
    console.error(err);
  } finally {
    box.removeAttribute("aria-busy"); // loading is over, whether it worked or failed
  }
});
addBackgroundCover();