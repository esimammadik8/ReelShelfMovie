import { SUPABASE } from "./config.js";
// Supabase client + everything about accounts (sign up / sign in / profile).
// If the Supabase script could not load, the site still works as a guest browser.
const db = window.supabase
  ? window.supabase.createClient(SUPABASE.URL, SUPABASE.KEY)
  : null;

// current state, filled once by auth.init()
const app = { user: null, profile: null };

/* ---------------- validation rules (return "" when OK, else a message) ---------------- */
const rules = {
  toLatinDigits(s) {
    return String(s || "")
      .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  },
  // only Gmail addresses are accepted: it must end with @gmail.com
  email(v) {
    return /^[A-Za-z0-9._%+-]+@gmail\.com$/i.test(v)
      ? ""
      : "This isn't a valid email. It must end with @gmail.com.";
  },
  name(v, label) {
    if (!v) return label + " is required.";
    return v.length <= 40 ? "" : label + " is too long (max 40).";
  },
  username(v) {
    return /^[A-Za-z0-9_]{3,20}$/.test(v)
      ? ""
      : "Username: 3–20 characters, only English letters, numbers and _.";
  },
  password(v) {
    if (v.length < 6) return "Password must be at least 6 characters.";
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v))
      return "Password must contain both letters and numbers.";
    return "";
  },
};

// The phone box has a fixed "09" in front; the user types the other 9 digits.
// Also accepts persian digits and a full pasted number like 09123456789.
function cleanPhoneRest(v) {
  const d = rules.toLatinDigits(v).replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("09")) return d.slice(2);
  return d.slice(0, 9);
}
function bindPhoneInput(input) {
  input.addEventListener("input", () => {
    const clean = cleanPhoneRest(input.value);
    if (input.value !== clean) input.value = clean;
  });
}

/* ---------------- links ---------------- */
// Link to the sign-in page. When we are on a movie page, remember the movie
// so the Back button (and the redirect after login) returns to it.
function authUrl(mode = "signin") {
  const p = new URLSearchParams({ mode });
  if (location.pathname.endsWith("movie.html")) {
    const id = new URLSearchParams(location.search).get("id");
    if (id && /^\d+$/.test(id)) {
      p.set("from", "movie");
      p.set("id", id);
    }
  }
  return "auth.html?" + p.toString();
}

/* ---------------- auth ---------------- */
const auth = {
  async init() {
    app.user = null;
    app.profile = null;
    if (!db) return;
    const { data } = await db.auth.getSession();
    let session = data.session;
    // leftovers from the old "anonymous" era are treated as logged-out
    if (session && session.user.is_anonymous) {
      await db.auth.signOut();
      session = null;
    }
    app.user = session ? session.user : null;
    if (app.user) app.profile = await this.loadProfile();
  },

  async loadProfile() {
    const { data, error } = await db
      .from("profiles")
      .select("username, first_name, last_name, phone")
      .eq("id", app.user.id)
      .maybeSingle();
    if (error) {
      console.error(error);
      return null;
    }
    return data;
  },

  async usernameAvailable(username) {
    const { data, error } = await db.rpc("username_available", { u: username });
    if (error) throw error;
    return !!data;
  },

  async signUp({ email, password, username, firstName, lastName, phone }) {
    const { data, error } = await db.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          username,
          first_name: firstName,
          last_name: lastName,
          phone: phone || "",
        },
      },
    });
    if (error) {
      if (/database error/i.test(error.message))
        throw new Error("That username is already taken.");
      throw error;
    }
    // Supabase answers with an empty identities list when the email already exists
    if (
      data.user &&
      data.user.identities &&
      data.user.identities.length === 0
    ) {
      throw new Error("This email is already registered. Try signing in.");
    }
    return { signedIn: !!data.session };
  },

  async signIn(email, password) {
    const { error } = await db.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      if (/invalid login/i.test(error.message))
        throw new Error("Wrong email or password.");
      if (/not confirmed/i.test(error.message))
        throw new Error("Please confirm your email first (check your inbox).");
      throw error;
    }
  },

  async signOut() {
    await db.auth.signOut();
    try {
      localStorage.removeItem("favCount");
    } catch {
      /* ignore */
    }
  },

  async setPhone(phone) {
    const { error } = await db
      .from("profiles")
      .update({ phone })
      .eq("id", app.user.id);
    if (error) throw error;
    if (app.profile) app.profile.phone = phone;
  },

  async updateProfile({ username, firstName, lastName }) {
    const { error } = await db
      .from("profiles")
      .update({ username, first_name: firstName, last_name: lastName })
      .eq("id", app.user.id);
    if (error) {
      if (error.code === "23505")
        throw new Error("That username is already taken.");
      throw error;
    }
    Object.assign(app.profile, {
      username,
      first_name: firstName,
      last_name: lastName,
    });
  },

  async changePassword(password) {
    const { error } = await db.auth.updateUser({ password });
    if (error) throw error;
  },

  isIn() {
    return !!app.user;
  },
  canComment() {
    return !!(app.user && app.profile && app.profile.phone);
  },
  username() {
    return app.profile
      ? app.profile.username
      : app.user
        ? app.user.email.split("@")[0]
        : "";
  },
  fullName() {
    return app.profile
      ? (app.profile.first_name + " " + app.profile.last_name).trim()
      : "";
  },
};
export { db, app, rules, cleanPhoneRest, bindPhoneInput, authUrl, auth };
