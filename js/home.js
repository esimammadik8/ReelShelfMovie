import { bootPage } from "./app.js";
import { api } from "./api.js";
import { createVirtualGrid } from "./virtual-grid.js";
import { createInfiniteScroll } from "./infinite-scroll.js";
import {
  movieCard,
  bindFavButtons,
  bindImageFallback,
  fadeIn,
  esc,
} from "./ui.js";

const grid = document.getElementById("grid");
const sentinel = document.getElementById("sentinel");
const status = document.getElementById("status");
const moreBtn = document.getElementById("more");
const chipsBox = document.getElementById("chips");
const searchInput = document.getElementById("search");
const heading = document.getElementById("heading");
//varibale

let movies = [];
let state = { mode: "popular", query: "", genre: null, page: 1, totalPages: 1 };
let isLoading = true; //???????????????????????//
let requestId = 0;
let failed = false; //???????????????????????//
//varibale
sessionStorage.setItem("backTo", "index.html");
bindFavButtons(grid, () => movies);
bindImageFallback(grid);
//call function
const virtual = createVirtualGrid({
  container: grid,
  getItems: () => movies,
  renderItem: (m) => movieCard(m, { eager: true }),
});
//virtual reset and refresh
const infinite = createInfiniteScroll({
  sentinel,
  onReach: () => {
    if (canLoadMore()) load(false);
  },
});
//infinitescroll
function canLoadMore() {
  return (
    !isLoading && !failed && movies.length > 0 && state.page < state.totalPages
  );
}
//4 Condition for canLoadMore
function updateMoreButton() {
  if (failed) {
    moreBtn.textContent = "Try again";
    moreBtn.hidden = false;
    return;
  }
  moreBtn.textContent = "Load more";
  const hasMore = movies.length > 0 && state.page < state.totalPages;
  moreBtn.hidden = infinite.supported || !hasMore;
}
//status of moreBTN
async function load(reset) {
  if (!reset && isLoading) return;
  const myId = ++requestId;
  const page = reset ? 1 : state.page + 1;
  isLoading = true;
  failed = false;
  //reset status
  if (reset) {
    movies = [];
    virtual.reset();
  }
  status.textContent = reset ? "" : "Loading…";
  moreBtn.hidden = true;
  //user see what
  try {
    let data;
    if (state.mode === "search") data = await api.search(state.query, page);
    else if (state.mode === "genre")
      data = await api.byGenre(state.genre, page);
    else data = await api.popular(page);
    //load status for using api
    if (myId !== requestId) return;
    //race condition
    state.page = page;
    state.totalPages = data.total_pages;
    movies = movies.concat(data.results);
    virtual.refresh();
    if (page === 1) fadeIn(grid); // فقط بار اول/جستجوی جدید، نه هر صفحه‌ی بعدی
    status.textContent = movies.length
      ? ""
      : "No movies found. Try another title.";
  } catch (err) {
    if (myId !== requestId) return;
    failed = true;
    status.textContent =
      "Could not load movies. Check your connection and try again.";
    console.error(err);
  } finally {
    if (myId === requestId) {
      isLoading = false;
      updateMoreButton();
      infinite.recheck();
    }
  }
}
//virtual refresh and if isLoading = false infinite recheck
async function loadGenres() {
  try {
    const { genres } = await api.genres();
    chipsBox.innerHTML =
      `<button class="chip on" data-id="">All</button>` +
      genres
        .map(
          (g) =>
            `<button class="chip" data-id="${g.id}">${esc(g.name)}</button>`,
        )
        .join("");
    fadeIn(chipsBox);
  } catch (err) {
    console.error(err);
  }
}
//genre chips and all is on default
chipsBox.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  chipsBox.querySelectorAll(".chip").forEach((c) => c.classList.remove("on"));
  chip.classList.add("on");
  searchInput.value = "";
  if (chip.dataset.id) {
    state = { ...state, mode: "genre", genre: chip.dataset.id };
    heading.textContent = `${chip.textContent} movies`;
  } else {
    state = { ...state, mode: "popular" };
    heading.textContent = "Popular now";
  }
  load(true);
});
//genre api searching and genre heading text status
let timer;
searchInput.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const q = searchInput.value.trim();
    chipsBox
      .querySelectorAll(".chip")
      .forEach((c, i) => c.classList.toggle("on", i === 0));
    if (q) {
      state = { ...state, mode: "search", query: q };
      heading.textContent = `Results for “${q}”`;
    } else {
      state = { ...state, mode: "popular" };
      heading.textContent = "Popular now";
    }
    load(true);
  }, 600);
});
//serching time for Preventing results from getting mixed up
moreBtn.addEventListener("click", () => load(movies.length === 0));
//morebtn work
bootPage("home", () => {
  loadGenres();
  load(true);
});
//loading (starts after the session is known, so hearts are drawn correctly)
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
