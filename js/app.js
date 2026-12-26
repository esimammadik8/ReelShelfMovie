import { app, auth, authUrl } from "./auth.js";
import { favorites } from "./favorites.js";
import { renderNav, showSignInToast } from "./ui.js";
// Runs once per page: loads the session, the profile and the favorites,
// then lets each page draw itself.
const appReady = (async () => {
  try {
    await auth.init();
    await favorites.load();
  } catch (e) {
    console.error(e);
  }
})();

// bootPage("home", () => { ...page code... })
//   - draws the header for the right state (guest / logged in)
//   - shows the "please sign in" notification to guests (unless toast:false)
let navDrawn = false;
function bootPage(active, fn, opts = {}) {
  appReady.then(() => {
    if (!navDrawn) {             // a page may call bootPage from several scripts
      navDrawn = true;
      renderNav(active);
      if (!app.user && opts.toast !== false) showSignInToast();
    }
    return fn && fn();
  });
}

// for pages that only make sense when logged in
function requireLogin() {
  if (app.user) return true;
  location.replace(authUrl("signin"));
  return false;
}
export { bootPage, requireLogin };