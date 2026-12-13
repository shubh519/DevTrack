# DevTrack deployment patch

This copy routes browser API calls through the Vercel origin to avoid cross-origin
cookie/CORS problems between a Vercel frontend and a Render API.

## Vercel
- Root Directory: `client`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable: `VITE_API_URL=/api`
- Redeploy after setting the variable.

`client/vercel.json` proxies `/api/*` to
`https://devtrack-h8ak.onrender.com/api/*`.

## Render
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Set `NODE_ENV=production`
- Set `MONGO_URI` to your MongoDB Atlas connection string.
- Set `JWT_SECRET` to a long random secret.
- Optional CORS allow-list: `CLIENT_URLS` as comma-separated exact Vercel origins.
  `CLIENT_URL` remains supported for a single origin.
- Do not set `PORT`; Render supplies it.

The API responds at `/api` and `/api/health`. The browser API base URL is
same-origin `/api`; Vercel forwards those requests to Render.
