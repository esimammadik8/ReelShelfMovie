import { bootPage } from "./app.js";
import { app, auth, rules, cleanPhoneRest, bindPhoneInput } from "./auth.js";
import { renderNav, fadeIn, addBackgroundCover } from "./ui.js";
import { canSignUp, recordSignUp, waitText } from "./signup-limit.js";
// Sign in / Sign up page
bootPage(
  "auth",
  () => {
    const params = new URLSearchParams(location.search);
    const movieId = params.get("id");
    const fromMovie =
      params.get("from") === "movie" && /^\d+$/.test(movieId || "");

    // Back button: returns to the movie we came from, otherwise to browse
    const backHref = fromMovie ? "movie.html?id=" + movieId : "index.html";
    const backEl = document.getElementById("back");
    backEl.href = backHref;
    backEl.textContent = fromMovie ? "← Back to movie" : "← Back to browse";

    // already signed in -> nothing to do here
    if (app.user) {
      location.replace(backHref);
      return;
    }

    const panel = document.getElementById("panel");
    let mode = params.get("mode") === "signup" ? "signup" : "signin";

    const $ = (id) => document.getElementById(id);
    const val = (id) => $(id).value;

    function field(id, label, attrs, hint = "") {
      return `
      <div class="field">
        <label for="${id}">${label}</label>
        <input id="${id}" ${attrs}>
        <p class="field-error" id="${id}-err" role="alert"></p>
        ${hint ? `<p class="hint">${hint}</p>` : ""}
      </div>`;
    }
    function setErr(id, msg) {
      $(id + "-err").textContent = msg || "";
      $(id).setAttribute("aria-invalid", msg ? "true" : "false");
    }
    function formError(msg) {
      $("form-error").textContent = msg || "";
    }

    function tabs() {
      return `
      <div class="tabs" role="tablist">
        <button type="button" role="tab" class="tab ${mode === "signin" ? "on" : ""}" data-mode="signin">Sign in</button>
        <button type="button" role="tab" class="tab ${mode === "signup" ? "on" : ""}" data-mode="signup">Sign up</button>
      </div>`;
    }

    function draw() {
      renderNav(mode); // highlight "Sign in" or "Sign up" in the header
      history.replaceState(
        null,
        "",
        location.pathname +
          "?" +
          new URLSearchParams({
            mode,
            ...(fromMovie ? { from: "movie", id: movieId } : {}),
          }),
      );

      if (mode === "signin") {
        panel.innerHTML = `
        ${tabs()}
        <form id="signin-form" class="auth-form wide" novalidate>
          ${field("l-email", "Email", 'type="email" autocomplete="email" placeholder="name@gmail.com" required')}
          ${field("l-password", "Password", 'type="password" autocomplete="current-password" required')}
          <p id="form-error" class="status error" role="alert"></p>
          <div class="auth-actions"><button class="btn" type="submit">Sign in</button></div>
          <p class="hint">No account yet? <a href="#" data-mode="signup">Sign up</a></p>
        </form>`;
        $("signin-form").addEventListener("submit", onSignIn);
      } else {
        panel.innerHTML = `
        ${tabs()}
        <form id="signup-form" class="auth-form wide" novalidate>
          ${field(
            "s-email",
            "Email",
            'type="email" autocomplete="email" placeholder="name@gmail.com" required',
            "Must end with @gmail.com. No email is sent to you; your account is just saved so you can sign in later.",
          )}
          <div class="two">
            ${field("s-first", "First name", 'maxlength="40" autocomplete="given-name" required')}
            ${field("s-last", "Last name", 'maxlength="40" autocomplete="family-name" required')}
          </div>
          ${field(
            "s-username",
            "Username",
            'maxlength="20" autocomplete="username" autocapitalize="off" required',
            "3–20 characters: English letters, numbers and _. Must be unique.",
          )}
          ${field(
            "s-password",
            "Password",
            'type="password" autocomplete="new-password" required',
            "At least 6 characters, with letters and numbers.",
          )}
          <div class="field">
            <label for="s-phone">Mobile number <span class="opt">(optional)</span></label>
            <div class="phone">
              <span class="phone-prefix">09</span>
              <input id="s-phone" inputmode="numeric" autocomplete="tel-national" placeholder="9 more digits">
            </div>
            <p class="field-error" id="s-phone-err" role="alert"></p>
            <p class="warn">⚠ Favorites only need your email. If you want to leave comments, you must also enter your mobile number.</p>
          </div>
          <p id="form-error" class="status error" role="alert"></p>
          <div class="auth-actions"><button class="btn" type="submit">Create account</button></div>
          <p class="hint">Already have an account? <a href="#" data-mode="signin">Sign in</a></p>
        </form>`;
        bindPhoneInput($("s-phone"));
        $("s-username").addEventListener("blur", checkUsername);
        $("signup-form").addEventListener("submit", onSignUp);
      }
    }

    async function checkUsername() {
      const u = val("s-username").trim();
      const bad = u ? rules.username(u) : "";
      setErr("s-username", bad);
      if (!u || bad) return !bad && !!u;
      try {
        if (!(await auth.usernameAvailable(u))) {
          setErr("s-username", "That username is already taken.");
          return false;
        }
      } catch (e) {
        console.error(e);
      }
      return true;
    }

    async function onSignIn(e) {
      e.preventDefault();
      formError("");
      const email = val("l-email").trim();
      const password = val("l-password");
      setErr("l-email", rules.email(email));
      setErr("l-password", password ? "" : "Enter your password.");
      if (rules.email(email) || !password) return;
      const btn = e.submitter || e.target.querySelector("button[type=submit]");
      btn.disabled = true;
      try {
        await auth.signIn(email, password);
        location.href = backHref;
      } catch (err) {
        formError(err.message);
        btn.disabled = false;
      }
    }

    async function onSignUp(e) {
      e.preventDefault();
      formError("");
      const v = {
        email: val("s-email").trim(),
        first: val("s-first").trim(),
        last: val("s-last").trim(),
        username: val("s-username").trim(),
        password: val("s-password"),
        rest: cleanPhoneRest(val("s-phone")),
      };
      const errs = {
        "s-email": rules.email(v.email),
        "s-first": rules.name(v.first, "First name"),
        "s-last": rules.name(v.last, "Last name"),
        "s-username": rules.username(v.username),
        "s-password": rules.password(v.password),
        "s-phone":
          v.rest && v.rest.length !== 9 ? "Enter all 9 digits after 09." : "",
      };
      Object.entries(errs).forEach(([id, msg]) => setErr(id, msg));
      const firstBad = Object.keys(errs).find((id) => errs[id]);
      if (firstBad) {
        $(firstBad).focus();
        return;
      }

      // NEW: browser limit, checked before any request is sent
      if (!canSignUp()) {
        formError(
          `Too many accounts were created from this browser. Please try again in ${waitText()}.`,
        );
        return;
      }

      const btn = e.submitter || e.target.querySelector("button[type=submit]");
      btn.disabled = true;
      try {
        if (!(await checkUsername())) {
          $("s-username").focus();
          btn.disabled = false;
          return;
        }
        const { signedIn } = await auth.signUp({
          email: v.email,
          password: v.password,
          username: v.username,
          firstName: v.first,
          lastName: v.last,
          phone: v.rest ? "09" + v.rest : "",
        });
        recordSignUp(); // NEW: only reached when the account was really created
        if (signedIn) {
          location.href = backHref;
          return;
        }
        panel.innerHTML = `...`;   // unchanged
      } catch (err) {
        // NEW: friendly text when the Supabase rate limit is reached
        if (err.status === 429 || err.code === "over_request_rate_limit") {
          formError("Too many attempts. Please wait a few minutes and try again.");
        } else {
          formError(err.message);
        }
        btn.disabled = false;
      }
    }

    // switch between the two tabs / links
    panel.addEventListener("click", (e) => {
      const t = e.target.closest("[data-mode]");
      if (!t) return;
      e.preventDefault();
      mode = t.dataset.mode;
      draw();
    });

    draw();
    fadeIn(panel);
  },
  { toast: false }
);
addBackgroundCover();