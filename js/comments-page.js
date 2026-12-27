import { bootPage, requireLogin } from "./app.js";
import { api } from "./api.js";
import { auth } from "./auth.js";
import { reviews } from "./reviews.js";
import { esc, fadeIn, posterUrl } from "./ui.js";

// "My comments": one card per movie, with every comment the user wrote on it

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

function commentRow(c) {
  return `
    <li class="mc-comment">
      <p class="mc-text">${esc(c.text)}</p>
      <time class="mc-date" datetime="${esc(c.date)}">${esc(formatDate(c.date))}</time>
      <div class="mc-votes">
        <span title="Likes">👍 ${esc(c.likes)}</span>
        <span title="Dislikes">👎 ${esc(c.dislikes)}</span>
      </div>
    </li>`;
}

// m = movie data from TMDB (null if it could not be loaded)
function movieGroup(id, m, comments) {
  const title = m ? m.title : "Movie #" + id;
  const year = m && m.release_date ? m.release_date.slice(0, 4) : "";
  const rating = m && m.vote_average ? m.vote_average.toFixed(1) : "–";
  const poster = m ? posterUrl(m.poster_path) : "";
  const href = "movie.html?id=" + encodeURIComponent(id);
  return `
    <details class="mc-card" open>
      <summary class="mc-summary">
        <span class="mc-poster">${poster ? `<img src="${esc(poster)}" alt="" loading="lazy">` : ""}</span>
        <div class="mc-info">
          <a class="mc-movie" href="${esc(href)}">${esc(title)}${year ? `<span class="mc-year">(${esc(year)})</span>` : ""}</a>
          <p class="mc-rate">★ <strong>${esc(rating)}</strong>/10</p>
        </div>
        <svg class="mc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </summary>
      <ul class="mc-list">${comments.map(commentRow).join("")}</ul>
    </details>`;
}

bootPage(
  "comments",
  async () => {
    if (!requireLogin()) return;

    document.getElementById("mc-name").textContent =
      auth.fullName() || "@" + auth.username();

    const box = document.getElementById("my-comments");

    try {
      const items = await reviews.listMine();
      if (!items.length) {
        box.innerHTML = `<p class="status">You haven't commented on any movie yet.
        <a href="index.html">Browse movies</a> and write your first comment.</p>`;
        return;
      }

      // group by movie (newest commented movie first)
      const groups = new Map();
      items.forEach((c) => {
        if (!groups.has(c.movieId)) groups.set(c.movieId, []);
        groups.get(c.movieId).push(c);
      });

      const ids = [...groups.keys()];
      const results = await Promise.allSettled(ids.map((id) => api.movie(id)));

      box.innerHTML = ids
        .map((id, i) => {
          const m = results[i].status === "fulfilled" ? results[i].value : null;
          return movieGroup(id, m, groups.get(id));
        })
        .join("");
      fadeIn(box);
    } catch (err) {
      console.error(err);
      box.innerHTML = `<p class="status error">Could not load your comments.</p>`;
    }
  },
  { toast: false },
);
sessionStorage.setItem("backTo", "my-comments.html");
