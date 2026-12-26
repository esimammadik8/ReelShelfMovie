import { app, db } from "./auth.js"; // Comments (table "comments"). Name and user_id are filled by the database
// from the logged-in account, and the database only accepts comments from
// accounts that have a phone number.
const reviews = {
  isMine(comment) {
    return !!app.user && comment.ownerId === app.user.id;
  },

  async list(movieId) {
    const { data, error } = await db
      .from("comments")
      .select(
        "id, name, body, created_at, user_id, likes_count, dislikes_count",
      )
      .eq("movie_id", movieId)
      .order("created_at", { ascending: false });
    if (error) throw error;

    // رأی‌های خودِ کاربر روی این کامنت‌ها (برای رنگی کردن دکمه)
    let mine = new Map();
    if (app.user && data.length) {
      const { data: votes, error: vErr } = await db
        .from("comment_votes")
        .select("comment_id, vote")
        .eq("user_id", app.user.id)
        .in(
          "comment_id",
          data.map((c) => c.id),
        );
      if (vErr) throw vErr;
      mine = new Map(votes.map((v) => [v.comment_id, v.vote]));
    }

    return data.map((c) => ({
      id: c.id,
      name: c.name,
      text: c.body,
      date: c.created_at,
      ownerId: c.user_id,
      likes: c.likes_count,
      dislikes: c.dislikes_count,
      myVote: mine.get(c.id) || null,
    }));
  },

  // every comment written by the logged-in user, newest first
  async listMine() {
    const { data, error } = await db
      .from("comments")
      .select("id, movie_id, body, created_at, likes_count, dislikes_count")
      .eq("user_id", app.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((c) => ({
      id: c.id,
      movieId: c.movie_id,
      text: c.body,
      date: c.created_at,
      likes: c.likes_count,
      dislikes: c.dislikes_count,
    }));
  },

  // type: "like" یا "dislike"؛ current: رأی فعلی کاربر (null اگر ندارد)
  async vote(commentId, type, current) {
    const mineRow = { user_id: app.user.id, comment_id: commentId };
    let error;
    if (current === type) {
      ({ error } = await db.from("comment_votes").delete().match(mineRow));
    } else if (current) {
      ({ error } = await db
        .from("comment_votes")
        .update({ vote: type })
        .match(mineRow));
    } else {
      ({ error } = await db
        .from("comment_votes")
        .insert({ comment_id: commentId, vote: type }));
    }
    if (error) {
      if (error.code === "42501")
        throw new Error("Add your phone number in your profile to vote.");
      if (error.code === "23505")
        throw new Error("Your vote was already saved. Reload the page.");
      throw error;
    }
  },

  async add(movieId, text) {
    const { error } = await db.from("comments").insert({
      movie_id: Number(movieId),
      body: text.trim(),
    });
    if (error) {
      if (error.code === "42501")
        throw new Error(
          "Add your phone number in your profile to post comments.",
        );
      throw error;
    }
  },

  async remove(commentId) {
    const { error } = await db.from("comments").delete().eq("id", commentId);
    if (error) throw error;
  },
};
export { reviews };
