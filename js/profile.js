import { bootPage, requireLogin } from "./app.js";
import { app, auth, rules, cleanPhoneRest, bindPhoneInput } from "./auth.js";
import { renderNav, esc, fadeIn, addBackgroundCover } from "./ui.js";

// Account page: user id, email, log out, phone, password
bootPage(
  "profile",
  () => {
    if (!requireLogin()) return;
    const box = document.getElementById("profile");
    const p = app.profile; // may be null if the profile row is missing

    function draw() {
      const phone = p && p.phone;
      box.innerHTML = `
      <h2>Welcome ${esc(auth.username())} You can view and change your information at any time.</h2>
      <dl class="info">
        <dt>User ID</dt><dd>@${esc(auth.username())}
          ${p ? `<button type="button" class="c-del" id="id-toggle">Change</button>` : ""}</dd>
        ${p ? `<dt>Name</dt><dd>${esc(auth.fullName())}</dd>` : ""}
        <dt>Email</dt><dd>${esc(app.user.email)}</dd>
        <dt>Mobile</dt><dd>${phone ? esc(phone) : "Not added"}</dd>
        ${
          phone
            ? `
          <dt>Password</dt>
          <dd>••••••••
            <button type="button" class="c-del" id="pw-toggle">Change</button></dd>`
            : ""
        }
      </dl>

      ${
        phone
          ? `
        <form id="pw-form" class="auth-form" hidden novalidate>
          <div class="field">
            <label for="pw-new">New password</label>
            <input id="pw-new" type="password" autocomplete="new-password">
            <p class="hint">At least 6 characters, with letters and numbers.</p>
          </div>
          <div class="auth-actions">
            <button class="btn" type="submit">Save password</button>
          </div>
        </form>`
          : p
            ? `
        <p class="notice">Dear ${esc(auth.fullName())}, you can't post comments
          because you haven't added your phone number.</p>
        <form id="phone-form" class="auth-form" novalidate>
          <div class="field">
            <label for="p-phone">Mobile number</label>
            <div class="phone">
              <span class="phone-prefix">09</span>
              <input id="p-phone" inputmode="numeric" placeholder="9 more digits">
            </div>
          </div>
          <div class="auth-actions">
            <button class="btn" type="submit">Save number</button>
          </div>
        </form>`
            : ""
      }

      ${
        p
          ? `
        <form id="id-form" class="auth-form" hidden novalidate>
          <div class="field">
            <label for="e-first">First name</label>
            <input id="e-first" maxlength="40" value="${esc(p.first_name)}">
          </div>
          <div class="field">
            <label for="e-last">Last name</label>
            <input id="e-last" maxlength="40" value="${esc(p.last_name)}">
          </div>
          <div class="field">
            <label for="e-username">Username</label>
            <input id="e-username" maxlength="20" autocapitalize="off" value="${esc(p.username)}">
            <p class="hint">3–20 characters: English letters, numbers and _. Must be unique.</p>
          </div>
          <div class="auth-actions">
            <button class="btn" type="submit">Save changes</button>
          </div>
        </form>`
          : ""
      }

      <p id="msg" class="status" role="status"></p>
      <button type="button" class="btn out" id="logout">Log out</button>`;
      fadeIn(box);

      const msg = document.getElementById("msg");
      const say = (t, isErr) => {
        msg.textContent = t;
        msg.classList.toggle("error", !!isErr);
      };

      document.getElementById("logout").addEventListener("click", async () => {
        await auth.signOut();
        location.href = "index.html";
      });

      const phoneForm = document.getElementById("p-phone");
      if (phoneForm) {
        bindPhoneInput(phoneForm);
        document
          .getElementById("phone-form")
          .addEventListener("submit", async (e) => {
            e.preventDefault();
            const rest = cleanPhoneRest(phoneForm.value);
            if (rest.length !== 9) {
              say("Enter all 9 digits after 09.", true);
              return;
            }
            try {
              await auth.setPhone("09" + rest);
              draw();
              document.getElementById("msg").textContent =
                "Phone saved. You can now post comments.";
            } catch (err) {
              console.error(err);
              say(err.message || "Could not save the number.", true);
            }
          });
      }

      const toggle = document.getElementById("pw-toggle");
      if (toggle) {
        const form = document.getElementById("pw-form");
        toggle.addEventListener("click", () => {
          form.hidden = !form.hidden;
        });
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const pw = document.getElementById("pw-new").value;
          const bad = rules.password(pw);
          if (bad) {
            say(bad, true);
            return;
          }
          try {
            await auth.changePassword(pw);
            form.hidden = true;
            form.reset();
            say("Password changed.");
          } catch (err) {
            console.error(err);
            say(err.message || "Could not change the password.", true);
          }
        });
      }

      const idToggle = document.getElementById("id-toggle");
      if (idToggle) {
        const idForm = document.getElementById("id-form");
        idToggle.addEventListener("click", () => {
          idForm.hidden = !idForm.hidden;
        });
        idForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const first = document.getElementById("e-first").value.trim();
          const last = document.getElementById("e-last").value.trim();
          const username = document.getElementById("e-username").value.trim();
          const bad =
            rules.name(first, "First name") ||
            rules.name(last, "Last name") ||
            rules.username(username);
          if (bad) {
            say(bad, true);
            return;
          }
          try {
            // only check availability when the username really changed
            if (
              username.toLowerCase() !== p.username.toLowerCase() &&
              !(await auth.usernameAvailable(username))
            ) {
              say("That username is already taken.", true);
              return;
            }
            await auth.updateProfile({
              username,
              firstName: first,
              lastName: last,
            });
            draw();
            renderNav("profile"); // show the new username in the header too
            document.getElementById("msg").textContent = "Profile updated.";
          } catch (err) {
            console.error(err);
            say(err.message || "Could not save your changes.", true);
          }
        });
      }
    }
    draw();
  },
  { toast: false },
);
addBackgroundCover();