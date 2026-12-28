import { bootPage, requireLogin } from "./app.js";
import { TMDB } from "./config.js";
import { api } from "./api.js";
import { auth } from "./auth.js";
import { reviews } from "./reviews.js";
import { esc, fadeIn, addBackgroundCover } from "./ui.js";
// "My comments": every comment the user wrote, grouped under the movie's big banner
bootPage(
  "comments",
  async () => {
    if (!requireLogin()) return;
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
          const title = m ? m.title : "Movie #" + id;
          const img =
            m &&
            (m.backdrop_path
              ? TMDB.IMG_BIG + m.backdrop_path
              : m.poster_path
                ? TMDB.IMG_BIG + m.poster_path
                : "");
          return `
        <section class="mc-group">
          <a class="mc-banner" href="movie.html?id=${esc(id)}" aria-label="Open ${esc(title)}"
             ${img ? `style="background-image:url('${esc(img)}')"` : ""}>
            <span class="mc-title">${esc(title)}</span>
          </a>
          <ul class="comment-list">
            ${groups
              .get(id)
              .map(
                (c) => `
              <li class="comment">
                <div class="c-head">
                  <strong>@${esc(auth.username())}</strong>
                  <time datetime="${esc(c.date)}">${new Date(
                    c.date,
                  ).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}</time>
                </div>
                <p>${esc(c.text)}</p>
                  <div class="c-stats">
                    <p> </p>
                    <span>👍 ${esc(c.likes)}</span>
                    <span>👎 ${esc(c.dislikes)}</span>
                  </div>
              </li>`,
              )
              .join("")}
          </ul>
        </section>`;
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
addBackgroundCover();