import { app, db } from "./auth.js";
// Favorites now live in Supabase (table "favorites"), one list per account.
// A local copy (_list) is kept in memory so cards can be drawn without waiting.
const favorites = {
  _list: [],

  // remember how many favorites there are, so the favorites page can draw
  // that many skeleton cards on the NEXT visit before the data has arrived
  _saveCount() {
    try {
      localStorage.setItem("favCount", this._list.length);
    } catch {
      /* ignore */
    }
  },

  async load() {
    this._list = [];
    if (!app.user) {
      try {
        localStorage.removeItem("favCount");
      } catch {
        /* ignore */
      }
      return;
    }
    const { data, error } = await db
      .from("favorites")
      .select("movie_id")
      .eq("user_id", app.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    this._list = data.map((r) => ({
      id: r.movie_id,
    }));
    this._saveCount();
  },

  all() {
    return this._list.slice();
  },
  has(id) {
    return this._list.some((m) => m.id === id);
  },

  // add or remove; resolves with the new state (true = now a favorite)
  async toggle(movie) {
    if (!app.user) throw new Error("Not signed in");
    if (this.has(movie.id)) {
      const { error } = await db
        .from("favorites")
        .delete()
        .eq("user_id", app.user.id)
        .eq("movie_id", movie.id);
      if (error) throw error;
      this._list = this._list.filter((m) => m.id !== movie.id);
      this._saveCount();
      return false;
    }
    const row = {
      id: movie.id,
    };
    const { error } = await db.from("favorites").insert({
      movie_id: row.id,
    });
    if (error) throw error;
    this._list.unshift(row);
    this._saveCount();
    return true;
  },
};
export { favorites };
