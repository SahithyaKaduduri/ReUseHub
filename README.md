# ReUseHub

ReUseHub is a community reuse marketplace for sharing items people no longer need. Members can list items to donate, lend, borrow, or exchange, then discover listings by category and search term.

## Features

- Account registration and login with hashed passwords and signed JWTs.
- Browse available listings; filter by category and search the listing name, category, and location.
- Authenticated members can create and remove their own listings.
- Favorites, request history, and activity are currently saved in the browser.
- Responsive React interface with loading, empty, and API error states.
- Express validation and MongoDB persistence for accounts and listings.

## Stack and architecture

- **Frontend:** React 19, Vite, Lucide icons
- **Backend:** Node.js, Express 5, Mongoose
- **Database:** MongoDB
- `frontend/src/App.jsx` contains the interface and API integration.
- `backend/index.js` configures the API; `backend/routes/` contains auth and item endpoints; `backend/models/` defines MongoDB documents; `backend/middleware/` verifies JWTs.

The browser calls the Express API at `VITE_API_URL` (default `http://localhost:5000/api`). MongoDB stores users and item listings. Passwords are hashed with bcrypt; protected item operations require a bearer token.

## Requirements

- Node.js 20.19+ or 22.12+ (required by the installed Vite version)
- MongoDB locally or a MongoDB Atlas connection string

## Setup and run

1. Configure MongoDB and copy `backend/.env.example` to `backend/.env`. Set `MONGO_URI` and replace `JWT_SECRET` with a long random value. Set `CLIENT_URL` to the frontend origin.
2. In one terminal:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

3. In a second terminal, optionally create `frontend/.env` with `VITE_API_URL=http://localhost:5000/api`, then:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

4. Open the URL printed by Vite (usually `http://localhost:5173`). The API health endpoint is `http://localhost:5000/api/health`.

## API overview

| Method | Endpoint | Purpose | Auth |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Create an account | No |
| POST | `/api/auth/login` | Sign in | No |
| GET | `/api/items` | List available items | No |
| GET | `/api/items/my-items` | List your active items | Yes |
| POST | `/api/items` | Create an item | Yes |
| DELETE | `/api/items/:id` | Mark your item removed | Yes |
| GET | `/api/health` | Check API/database status | No |

Protected endpoints use `Authorization: Bearer <token>`. Item categories, conditions, and listing types are validated by the API.

## Screenshots and demo

No screenshots or hosted demonstration are included yet. Run the app locally using the steps above to explore the home page, create an account, and add a listing. Add current screenshots here before publishing the repository.

## Code0 AI development experience

The Code0 extension is installed in the local VS Code profile, but this development session has no VS Code UI or Code0 chat bridge, so Code0 could not be invoked. No Code0-assisted development activities are being claimed. To complete this submission requirement, run 3–5 actual Code0 sessions and record each prompt/task, Code0's contribution, what you independently checked, and the result here before submitting.

## Verification and limitations

- Core flows to verify locally: register/login, browse/filter, create a listing, and remove an owned listing.
- Favorites, item requests, and account activity are still local browser state and do not sync across devices or accounts.
- Item image upload currently stores a supplied image URL or data URL in the listing document; use hosted image storage before accepting large uploads in production.
- This repository does not include a hosted MongoDB database, deployed demo, or public GitHub URL.
