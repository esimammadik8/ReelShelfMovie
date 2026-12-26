import { bootPage } from "./app.js";
import { app, auth, authUrl } from "./auth.js";
import { reviews } from "./reviews.js";
import { esc, fadeIn, showSignInToast } from "./ui.js";

// Comment section of the movie page.
//  - guest              -> sees comments + a "please Sign in / up" message
//  - logged in, no phone -> sees a message to add the phone number
//  - logged in + phone   -> can write comments and like / dislike comments
function renderReviews(movieId) {
  const box = document.getElementById("reviews");
  if (!box || !movieId) return;

  let composer;
  if (!app.user) {
    composer = `
      <p class="notice">If you want to leave a comment or save this movie in your favorites,
        please <a href="${authUrl("signin")}">Sign in</a> / <a href="${authUrl("signup")}">Sign up</a>.</p>`;
  } else if (!auth.canComment()) {
    composer = `
      <p class="notice">Dear ${esc(auth.fullName() || auth.username())}, you can't post comments
        because you haven't added your phone number.
        <a href="profile.html">Add it in your profile</a>.</p>`;
  } else {
    composer = `
      <p class="posting">Posting as <strong>@${esc(auth.username())}</strong></p>
      <form id="comment-form" class="comment-form">
        <textarea id="c-text" maxlength="500" rows="3" placeholder="Write a comment…" required></textarea>
        <button class="btn" type="submit">Post comment</button>
      </form>`;
  }

  box.innerHTML = `
    <h2>Comments <span class="count" id="comments-count">0</span></h2>
    ${composer}
    <p id="rv-error" class="status error" role="alert"></p>
    <ul id="comment-list" class="comment-list"></ul>`;
  fadeIn(box);

  const errEl = document.getElementById("rv-error");
  const showError = (e) => {
    console.error(e);
    errEl.textContent = e.message || "Something went wrong.";
  };
  const clearError = () => {
    errEl.textContent = "";
  };

  const list = document.getElementById("comment-list");
  const countEl = document.getElementById("comments-count");

  async function drawComments() {
    try {
      const items = await reviews.list(movieId);
      countEl.textContent = items.length;
      list.innerHTML = items.length
        ? items
            .map(
              (c) => `
            <li class="comment" data-id="${esc(c.id)}" data-my-vote="${esc(c.myVote || "")}">
              <div class="c-head">
                <strong>${esc(c.name)}</strong>
                <time datetime="${esc(c.date)}">${new Date(
                  c.date,
                ).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}</time>
                ${reviews.isMine(c) ? `<button type="button" class="c-del" aria-label="Delete your comment">Delete</button>` : ""}
              </div>
              <p>${esc(c.text)}</p>
              <div class="c-votes">
                <button type="button" class="c-vote ${c.myVote === "like" ? "on" : ""}" data-vote="like"
                  aria-pressed="${c.myVote === "like"}" aria-label="Like">👍 <span>${c.likes}</span></button>
                <button type="button" class="c-vote ${c.myVote === "dislike" ? "on" : ""}" data-vote="dislike"
                  aria-pressed="${c.myVote === "dislike"}" aria-label="Dislike">👎 <span>${c.dislikes}</span></button>
              </div>
            </li>`,
            )
            .join("")
        : `<li class="status">No comments yet. Be the first!</li>`;
      fadeIn(list, 0);
    } catch (e) {
      showError(e);
    }
  }

  const form = document.getElementById("comment-form");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const textEl = document.getElementById("c-text");
      if (!textEl.value.trim()) return;
      try {
        clearError();
        await reviews.add(movieId, textEl.value);
        textEl.value = "";
        await drawComments();
      } catch (err) {
        showError(err);
      }
    });
  }

  // one click handler for the buttons inside a comment: Delete and Like / Dislike
  list.addEventListener("click", async (e) => {
    const delBtn = e.target.closest(".c-del");
    if (delBtn) {
      if (!confirm("Delete this comment?")) return;
      try {
        clearError();
        await reviews.remove(delBtn.closest(".comment").dataset.id);
        await drawComments();
      } catch (err) {
        showError(err);
      }
      return;
    }

    const voteBtn = e.target.closest(".c-vote");
    if (!voteBtn) return;
    if (!app.user) {
      showSignInToast();
      return;
    }
    if (!auth.canComment()) {
      showError(new Error("Add your phone number in your profile to vote."));
      return;
    }

    const li = voteBtn.closest(".comment");
    voteBtn.disabled = true;
    try {
      clearError();
      await reviews.vote(
        li.dataset.id,
        voteBtn.dataset.vote,
        li.dataset.myVote || null,
      );
      await drawComments();
    } catch (err) {
      showError(err);
      voteBtn.disabled = false;
    }
  });

  return drawComments();
}

bootPage("home", () =>
  renderReviews(new URLSearchParams(location.search).get("id")),
);
