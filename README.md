# 🎬 ReelShelfMovie [visit](https://esimammadik8.github.io/ReelShelfMovie/)

A movie browsing website built with **vanilla HTML, CSS and JavaScript**. Discover popular movies, search by title, filter by genre, save favorites and leave comments. Movie data comes from [TMDB](https://www.themoviedb.org/), and accounts, favorites and comments are stored in [Supabase](https://supabase.com/).

No framework and no build step: just static files.

## ✨ Features

### Browsing

- **Popular movies** on the home page
- **Search by title** with debounce (600 ms), so fast typing doesn't mix up results
- **Genre chips** to filter movies
- **Infinite scroll** using `IntersectionObserver`, with a "Load more" button as a fallback
- **Virtual grid**: only the cards near the viewport are in the DOM, so long lists stay fast
- **Skeleton loading** placeholders on the home, movie, favorites and comments pages
- **Poster fallback** when an image fails to load
- **English / Persian (فارسی)** language switch (movie data is re-fetched in the selected language)

### Movie page

- Backdrop, poster, rating, vote count, release date, runtime, genres and overview
- Add / remove from favorites
- Comments section with like / dislike on each comment
- The "Back" button returns you to the page you came from (browse, favorites or my comments)

### Accounts

- Sign up / sign in with email and password (Supabase Auth)
- Only `@gmail.com` addresses are accepted
- Unique username (case-insensitive, checked before sign-up), first name and last name
- Optional mobile number (format `09XXXXXXXXX`; Persian and Arabic digits are accepted)
- Profile page: change username and name, add a phone number, change password, log out
- Guests can browse, but get a notification when they try to favorite or comment

### Favorites and comments

- **Favorites** are saved per account and only need an email. They are refreshed from TMDB when you open the favorites page.
- **Comments and votes** require a mobile number on the profile. This is enforced in the database, not only in the browser.
- **My comments** page: all your comments grouped by movie, with likes and dislikes
- You can delete your own comments
- Changing your username updates the name on your old comments

## 🧰 Tech stack

| Part              | Technology                                                        |
| ----------------- | ----------------------------------------------------------------- |
| Frontend          | HTML, CSS, vanilla JavaScript                                     |
| Movie data        | [TMDB API](https://developer.themoviedb.org/)                     |
| Auth and database | [Supabase](https://supabase.com/) (Postgres + Row Level Security) |
| Fonts             | Bricolage Grotesque, Vazirmatn (Google Fonts)                     |

## 📁 Project structure

```
ReelShelfMovie/
├── index.html          # Browse / search / genres
├── movie.html          # Movie details + comments
├── favorites.html      # Your favorites
├── my-comments.html    # Your comments, grouped by movie
├── profile.html        # Your account
├── auth.html           # Sign in / Sign up
├── setup.sql           # Supabase database setup (run once)
├── package.json
├── css/
│   └── style.css
└── js/
    ├── config.js           # TMDB + Supabase keys
    ├── api.js              # TMDB requests and site language
    ├── auth.js             # Supabase client, accounts, validation rules
    ├── favorites.js        # Favorites (Supabase)
    ├── reviews.js          # Comments and votes (Supabase)
    ├── ui.js               # Nav, movie card, toast, helpers
    ├── app.js              # Boot logic shared by every page
    ├── home.js             # Home page logic
    ├── virtual-grid.js     # Virtual scrolling grid
    ├── infinite-scroll.js  # IntersectionObserver wrapper
    ├── movie.js            # Movie page
    ├── reviews-ui.js       # Comments section on the movie page
    ├── favorites-page.js   # Favorites page
    ├── comments-page.js    # My comments page
    ├── auth-page.js        # Sign in / Sign up page
    └── profile.js          # Account page
```

> Scripts must be loaded in the same order as in the HTML files, because they share global variables (`config.js` → `api.js` → `auth.js` → `favorites.js` → `ui.js` → `app.js` → page script).

## 🚀 Getting started

### 1. Clone the repository

```bash
git clone https://github.com/esimammadik8/ReelShelfMovie.git
cd ReelShelfMovie
```

### 2. Get a TMDB API key

Create a free account at [themoviedb.org](https://www.themoviedb.org/) and request an API key in your account settings.

### 3. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com/).
2. Open **SQL Editor → New query**, paste the whole `setup.sql` file and run it. It is safe to run more than once. It creates:
   - `profiles` (username, name, phone)
   - `favorites`
   - `comments`
   - `comment_votes`
   - triggers, functions and Row Level Security policies
3. Go to **Authentication → Providers → Email** and turn **off** "Confirm email". The app doesn't send any email, so with this on, new users could not sign in.
4. Copy your **Project URL** and **publishable (anon) key** from **Project Settings → API**.

### 4. Add your keys

Edit `js/config.js`:

```js
const TMDB = {
  API_KEY: "YOUR_TMDB_API_KEY",
  BASE: "https://api.themoviedb.org/3",
  IMG: "https://image.tmdb.org/t/p/w500",
  IMG_BIG: "https://image.tmdb.org/t/p/w1280",
};

const SUPABASE = {
  URL: "https://YOUR_PROJECT.supabase.co",
  KEY: "YOUR_SUPABASE_PUBLISHABLE_KEY",
};
```

### 5. Run it

There is nothing to build. Serve the folder with any static server, for example:

```bash
# Python
python -m http.server 8000

# or Node
npx serve .
```

Then open `http://localhost:8000`.

You can also use the **Live Server** extension in VS Code.

## 🔒 Security notes

- The Supabase key used in the browser is a **publishable** key. It is safe to expose **only because Row Level Security is enabled** on every table. Never put a `service_role` key in this project.
- Users can only read, change and delete their own favorites, votes and profile.
- The comment author's `user_id` and `name` are filled in by a database trigger, so the browser can't fake them.
- Only users with a phone number can insert comments or votes (checked by RLS policies).
- All user text is escaped before it is inserted into the page, to prevent XSS.
- A TMDB API key in frontend code is visible to every visitor. Use a key you can safely rotate, or put the requests behind your own backend if you deploy publicly.

## 🌐 Deployment

Since the project is only static files, you can host it for free on **GitHub Pages**, **Netlify**, **Vercel** or **Cloudflare Pages**. Just publish the repository root.

## 📄 Credits

This product uses the TMDB API but is not endorsed or certified by TMDB.

## 📝 License

ISC
