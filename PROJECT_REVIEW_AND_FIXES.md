# ReUseHub – Code Review, Fixes and Verification

An independent review of the ReUseHub codebase, prepared with **Claude** (not Code0). Every finding below was
reproduced and every fix re-tested. It is meant as reference material: use these findings as the starting
point for your own Code0 sessions in `CODE0_DEVELOPMENT_LOG.md`, and only describe as "Code0" what you actually do with Code0.

## 1. Application understanding (summary)

- **Auth flow:** `POST /api/auth/register|login` → bcrypt hash/compare → JWT (7 days) → frontend stores it in
  `localStorage` (`reusehub_token`) → `apiRequest()` in `App.jsx` sends `Authorization: Bearer <token>` →
  `authMiddleware.js` verifies and sets `req.userId` → item routes use it as `owner`.
- **Items:** `Item` model has `status` (`Available/Requested/Shared/Removed`). `DELETE` is a soft delete
  (`Removed`), limited to the owner. `GET /api/items` returns only `Available` items.
- **Frontend:** all pages live in one 1,818-line `App.jsx`; `components/`, `pages/`, `services/`, `context/` are empty.
  Favorites, requests and activity use `localStorage`, not the API.

## 2. Findings and fixes

| # | File | Problem (reproduced) | Fix |
| --- | --- | --- | --- |
| 1 | `routes/items.js` | `POST /api/items` with **no `condition`** returned `400`, even though the model default is "Good". | `condition` defaults to `"Good"` before validation. |
| 2 | `routes/items.js` | Non-string fields (e.g. `"title": 123`) crashed on `.trim()` and returned **500**. | Type check (`typeof === "string"`) → clean `400`. |
| 3 | `routes/items.js` | Text was saved untrimmed (`" Lamp "`). | `title`, `description`, `location` trimmed on save; `image` stored only if a string. |
| 4 | `routes/auth.js` | Register with a numeric password or login with an object email threw and returned 500. | String validation → `400`. |

Fixed files: `backend/routes/items.js` and `backend/routes/auth.js` (in this download, same paths as your repo).

## 3. Verification

Method: ran the real route files in Express with the Mongoose calls stubbed (no database required), using the same
requests against the original and fixed code.

| Request | Before | After |
| --- | --- | --- |
| POST item, no token | 401 | 401 |
| POST item, invalid category | 400 | 400 |
| POST item, `title: 123` | **500** | 400 |
| POST item, `condition` omitted | **400** | 201, saved as `Good`, title trimmed |
| POST item, invalid `type` | 400 | 400 |
| Register, `password: 123456` (number) | **500** | 400 |
| Login, `email: {}` | **500** | 400 |

Other checks: `node --check` passes on every backend file; frontend `eslint` reports no problems;
`vite build` succeeds. **Not tested:** a live MongoDB connection and the browser UI, so please run the full
manual flow (register → share → search → remove) on your machine after copying the two files in.

## 4. Things that are fine (checked, no change needed)

- Image size: the form rejects files over 3 MB and the server JSON limit (5 MB) covers a 3 MB image once base64-encoded.
- Passwords are bcrypt-hashed; login errors don't reveal whether the email exists.
- `.gitignore` excludes `.env`, `node_modules`, `dist`.

## 5. Recommended next steps

1. **Security:** `backend/.env` in your zip held a real Atlas credential. Rotate the password and `JWT_SECRET`; never commit `.env`.
2. Split `App.jsx` into `pages/` and `services/api.js` (good refactoring task).
3. `axios`, `react-router-dom` and `multer` are listed in `package.json` but not used by the code I reviewed; remove them or use them.
4. Add rate limiting on `/api/auth/*` and an email-format check on registration.
5. Add automated tests (e.g. Jest + Supertest with an in-memory MongoDB).
