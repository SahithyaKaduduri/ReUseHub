# Code0 Development Log – ReUseHub

This log documents five development activities where the
[Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)
was used. For each activity: the task, how Code0 helped, what I independently verified, and the outcome.

> **HOW TO USE THIS FILE (delete this box before publishing)**
> 1. Open the project in VS Code with Code0 installed.
> 2. For each activity, paste the suggested prompt into Code0 (adapt it freely).
> 3. Read Code0's answer. Fill in the `✏️` fields with what *really* happened: what it suggested, what you accepted, changed or rejected.
> 4. Run the verification steps yourself and tick the boxes only when you did them.
> 5. If an activity did not happen, delete it. 3 is the minimum; never describe work you did not do.
> The verification steps, file names and risks below come from the real code, so you can reuse them as written.

---

## Summary

| # | Area | Files involved | Outcome |
| --- | --- | --- | --- |
| 1 | Application understanding | whole repo, `backend/middleware/authMiddleware.js`, `routes/auth.js` | ✏️ |
| 2 | API creation / hardening | `backend/routes/items.js` | ✏️ |
| 3 | Database integration | `backend/models/Item.js`, `User.js`, `index.js` | ✏️ |
| 4 | Debugging | `backend/index.js` (CORS, payload size), frontend API calls | ✏️ |
| 5 | Refactoring (and testing) | `frontend/src/App.jsx` (1,818 lines) | ✏️ |

---

## Activity 1 – Understanding the application and its auth flow

**Area:** application understanding

**Task:** Get a map of how the React frontend, Express API and MongoDB fit together, and how login protects routes.

**Prompt given to Code0:**
> Explain the architecture of this project. Trace what happens from the login form in `App.jsx` to a protected request such as `POST /api/items`: where the JWT is created, stored, sent and verified.

**How Code0 helped:** ✏️ *(e.g. "It summarised the folder structure and traced: `auth.js` signs a 7-day JWT → frontend saves it in `localStorage` as `reusehub_token` → sent as `Authorization: Bearer` → `authMiddleware.js` verifies it and sets `req.userId` → routes use `req.userId` as item owner.")*

**What I independently verified:**
- [ ] Read `routes/auth.js` and `authMiddleware.js` myself and confirmed the flow above matches the code.
- [ ] Logged in, then checked in browser DevTools → Application → Local Storage that `reusehub_token` exists.
- [ ] In DevTools → Network, confirmed the `Authorization: Bearer …` header is sent on `POST /api/items`.
- [ ] Called a protected endpoint without a token and got `401 Access denied. Please login.`

**Outcome:** ✏️ *(e.g. "I understood the codebase quickly enough to start changing it; I corrected one point where Code0 …")*

---

## Activity 2 – Creating and hardening the items REST API

**Area:** API creation

**Task:** Review `POST/GET/DELETE /api/items` for validation gaps and fix them.

**Prompt given to Code0:**
> Review `backend/routes/items.js`. Find validation or edge-case bugs in the create endpoint. For example, what happens if `condition` is omitted, even though the Mongoose model has a default of "Good"? Suggest a minimal fix.

**Things to check in the current code (real behaviour):** the create route runs `conditions.includes(condition)` *before* applying the model default, so a request with no `condition` is rejected with 400 even though the schema default is `"Good"`. Decide whether that is intended.

**How Code0 helped:** ✏️ *(what it found, which suggestion you applied, which you rejected and why)*

**What I independently verified** (replace `TOKEN` with a token from `/api/auth/login`):
```sh
# missing token → expect 401
curl -i -X POST http://localhost:5000/api/items -H "Content-Type: application/json" -d "{}"

# invalid category → expect 400
curl -i -X POST http://localhost:5000/api/items -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Lamp","description":"A working desk lamp","category":"Nope","condition":"Good","location":"Hyderabad"}'

# valid item → expect 201
# omitted condition → record actual status: ______
# DELETE another user's item → expect 404
# DELETE with malformed id → expect 400 "Invalid item id"
```
- [ ] Each case above returned the expected status.
- [ ] Removed item no longer appears in `GET /api/items`.

**Outcome:** ✏️ *(e.g. "Changed X in items.js; all curl cases now return expected codes.")*

---

## Activity 3 – Database integration (Mongoose models and MongoDB)

**Area:** database integration

**Task:** Confirm that the `User` and `Item` schemas, the owner relationship and the connection setup work correctly with MongoDB.

**Prompt given to Code0:**
> Check `models/User.js`, `models/Item.js` and the connection code in `index.js`. Is the `owner` reference populated correctly in the item routes? Is the unique email index enforced? Suggest improvements such as indexes for the filters used by `GET /api/items`.

**How Code0 helped:** ✏️ *(e.g. suggested an index on `{status, createdAt}`, explained `populate("owner","name email")`, …)*

**What I independently verified:**
- [ ] Opened MongoDB Atlas/Compass and saw the `users` and `items` collections after registering and sharing an item.
- [ ] Confirmed the stored password is a bcrypt hash (starts with `$2`), not plain text.
- [ ] Registered the same email twice → second attempt returned `409 Email already registered`.
- [ ] Item documents contain `owner` as an ObjectId, and the API returns the owner's name.
- [ ] After DELETE, the document still exists with `status: "Removed"` (soft delete).
- [ ] `http://localhost:5000/api/health` shows `"database":"connected"`.

**Outcome:** ✏️

---

## Activity 4 – Debugging

**Area:** debugging

**Task:** Diagnose a real error you hit while running the app. Pick the one that actually happened to you, for example:
- browser console shows a **CORS** error (the API only allows origins listed in `CLIENT_URL`),
- **413 "Image is too large"** when uploading a very large photo (the form blocks files over 3 MB; the server JSON limit is `5mb`, which is enough for a 3 MB image once base64-encoded),
- `MONGO_URI`/`JWT_SECRET` missing → server exits at start,
- `401 Invalid or expired token` after a restart.

**Prompt given to Code0:**
> I get this error: `<paste exact error message and the relevant code>`. What is the cause and the smallest fix?

**How Code0 helped:** ✏️ *(its diagnosis and the fix you applied)*

**What I independently verified:**
- [ ] Reproduced the error before the fix and noted exactly when it occurs.
- [ ] Applied the fix and re-ran the same steps; the error is gone.
- [ ] Checked I didn't break the neighbouring flow (e.g. small image still uploads).
- [ ] Checked the server terminal and browser console show no new errors.

**Outcome:** ✏️

---

## Activity 5 – Refactoring (and testing)

**Area:** refactoring / testing

**Task:** `frontend/src/App.jsx` is one 1,818-line file containing every page (`HomePage`, `ExplorePage`, `AuthPage`, `SharePage`, `DetailsPage`, `AccountPage`, `HowPage`). The empty `components/`, `pages/`, `services/` and `context/` folders were prepared for splitting it up.

**Prompt given to Code0:**
> Refactor `App.jsx` without changing behaviour: move the API helper (`API_URL` + fetch wrapper) into `src/services/api.js` and move `HomePage` into `src/pages/HomePage.jsx`. List the imports each file needs.

**How Code0 helped:** ✏️ *(what it extracted, any imports it missed, anything you fixed by hand)*

**What I independently verified:**
- [ ] `npm run lint` in `frontend` passes (or shows no new errors).
- [ ] `npm run build` succeeds.
- [ ] Manually clicked through: Home → Explore (filter + search) → Register/Login → Share item → Details → Account → logout.
- [ ] Behaviour is identical before and after (compared side by side).
- [ ] Reviewed the diff (`git diff` or VS Code Source Control) line by line before accepting it.

**Outcome:** ✏️ *(e.g. "App.jsx reduced from 1,818 to N lines; build and manual test pass.")*

---

## Reflection

✏️ *(3–4 sentences in your own words: where Code0 saved the most time, where it was wrong or too generic, and how you made sure the final code is something you understand and can explain.)*
