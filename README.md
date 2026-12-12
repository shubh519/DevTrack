# DevTrack

DevTrack is a MERN project and task management app. It has a React/Vite client and an Express API backed by MongoDB/Mongoose. Each signed-in account can manage its own projects and tasks.

## Architecture

- **Client:** React 19, React Router, Axios, and Lucide icons. The client sends credentialed requests to the API; JWTs stay in an HttpOnly cookie rather than browser storage.
- **API:** Express routes call controllers, controllers use Mongoose models, and middleware handles validation and authentication. The API derives each record's owner from the verified session, never from client-supplied owner IDs.
- **Database:** MongoDB Atlas stores users, projects, and tasks. A task belongs to both its owner and a project. Deleting a project also deletes its tasks.
- **Security:** Passwords are hashed with bcryptjs. JWTs expire after seven days and are set as HttpOnly cookies. Development uses SameSite=Lax without Secure; production uses SameSite=None with Secure for the separate Vercel and Render origins.

**Interview mein simple explanation:** “Frontend React se screens aur forms render karta hai. Axios cookie ke saath Express API ko request bhejta hai. Auth middleware JWT verify karke user identify karta hai; controllers har query ko us user ke ID se scope karte hain. Mongoose data ko MongoDB Atlas mein save karta hai. Password kabhi plain text mein store nahi hota—bcrypt hash store hota hai.”

## Requirements

- Node.js 20.19+ or 22.12+ (required by the installed Vite 8 release)
- npm
- MongoDB Atlas connection string and database network access configured for the machine running the API

## Environment

Copy `server/.env.example` to `server/.env`, then set:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `5000` |
| `MONGO_URI` | MongoDB Atlas connection URI, including the database name |
| `JWT_SECRET` | Long, random secret used to sign session tokens |
| `CLIENT_URL` | Exact frontend origin allowed by credentialed CORS; in development defaults to `http://localhost:5173`. Set this to the deployed Vercel origin in Render. |
| `NODE_ENV` | Set to `production` in Render to enable SameSite=None; Secure auth cookies |

Keep the real Atlas URI and JWT secret only in `server/.env`. The root `.gitignore` excludes environment files and allows the example template to be committed. Never put backend secrets in a `client/.env` file.

For local development, the client defaults to `http://localhost:5000/api`. For Vercel, set `VITE_API_URL` to the Render API origin with `/api` (for example, `https://your-service.onrender.com/api`) in Vercel's project environment settings. Vite variables are public; do not put secrets there. `client/.env.example` is a placeholder template and should be replaced with the actual deployment URL only in hosting settings.

## Install and run

Install dependencies once in each application directory:

```powershell
npm --prefix server install
npm --prefix client install
```

In one terminal, start the API (after creating `server/.env`):

```powershell
npm --prefix server run dev
```

In a second terminal, start Vite:

```powershell
npm --prefix client run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). For a production client bundle, run `npm --prefix client run build`; for a production API process, use `npm --prefix server start`.

## Deployment

Deploy the client from the `client` root on Vercel with build command `npm run build` and output directory `dist`. Set Vercel's `VITE_API_URL` to `https://<render-service>.onrender.com/api` and redeploy after changing it.

Deploy the API from the `server` root on Render as a Node web service with build command `npm install` and start command `npm start`. Set `NODE_ENV=production`, `MONGO_URI`, a strong random `JWT_SECRET`, and `CLIENT_URL=https://<your-vercel-domain>` in Render's environment settings; Render supplies `PORT`. Allow the Render service to connect through MongoDB Atlas network access rules.

The client uses credentialed Axios requests and the API reflects only the exact configured `CLIENT_URL` in credentialed CORS responses. Since standard Vercel and Render domains are cross-site, auth cookies use HttpOnly, SameSite=None, and Secure in production; HTTPS is required on both services. Logout clears the cookie with the same path/domain/security/SameSite options. No actual domains or secret values belong in committed files.

## API

All API routes are under `/api`. Protected routes require the `devtrack_token` HttpOnly cookie returned on registration/login.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health check |
| `POST` | `/api/auth/register` | Register `{ name, email, password }` |
| `POST` | `/api/auth/login` | Sign in with `{ email, password }` |
| `POST` | `/api/auth/logout` | Clear the session cookie |
| `GET` | `/api/auth/me` | Return the signed-in account |
| `GET` | `/api/projects` | List the signed-in user's projects |
| `POST` | `/api/projects` | Create a project |
| `GET` | `/api/projects/:id` | Read a project |
| `PATCH` | `/api/projects/:id` | Update a project |
| `DELETE` | `/api/projects/:id` | Delete a project and its tasks |
| `GET` | `/api/tasks` | List tasks; supports `search`, `projectId`, `priority`, `status`, `sortBy=createdAt\|dueDate`, `sortOrder=asc\|desc` |
| `POST` | `/api/tasks` | Create a task assigned to an owned project |
| `GET` | `/api/tasks/:id` | Read a task |
| `PATCH` | `/api/tasks/:id` | Update a task |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `GET` | `/api/dashboard` | Return project/task counts, overdue count, status summary and recent records |

Project statuses are `Planned`, `In Progress`, and `Completed`. Task statuses are `Todo`, `In Progress`, and `Completed`; priorities are `Low`, `Medium`, and `High`. Invalid request fields and values receive a `400` response; protected resources not owned by the account are not returned.

## Tests and checks

```powershell
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

The backend tests use Node's built-in test runner and Supertest. They exercise API routes and ownership/validation behavior with model persistence mocked, so they do not need Atlas credentials. They do not replace a real Atlas integration check. No browser-test framework was present in the existing client setup; the frontend is checked with Oxlint and a production build.

## Manual verification

1. Configure a valid Atlas URI and a long random JWT secret in the ignored `server/.env`; make sure the Atlas network access rules allow this machine.
2. Start the server and client. Confirm `http://localhost:5000/api/health` returns `{"status":"ok"}`.
3. Register a new account, sign out, then sign back in. In browser developer tools, confirm the `devtrack_token` cookie is HttpOnly and is not readable by page JavaScript.
4. Create a project, edit its title/status/dates, and delete it after confirming the warning. Confirm its task records are removed with it.
5. Add tasks with each priority/status and due dates. Try title search, project/status/priority filters, sorting by created/due date, Kanban/list views, task edits, status changes, and deletion.
6. Register a second account and verify its dashboard and project/task lists do not expose the first account's records.

## Folder overview

```text
client/
  src/
    api/                 Axios API client
    auth/                Session context and hook
    components/          App shell, protected route, page states
    pages/               Auth, dashboard, projects, project details, tasks
    App.jsx              Client routes
    devtrack.css         Responsive application styling
server/
  src/
    config/              MongoDB connection
    controllers/         Auth, dashboard, project, and task handlers
    middleware/          Auth, validation, allowed fields
    models/              User, Project, and Task schemas
    routes/              Auth, dashboard, project, and task routes
    app.js               Express app and middleware
    server.js            Environment loading, database connection, listener
  test/                  Supertest API tests
  .env.example           Environment variable template
```
