# WorkZen frontend deployment

## Vercel project settings

- **Project root:** `workzen-client`
- **Build command:** `npm run build`
- **Output directory:** `dist`

The root `vercel.json` rewrite serves `index.html` for frontend routes, so direct visits and browser refreshes work with React Router.

## API environment variable

Set `VITE_API_URL` in the Vercel project's environment variables to the publicly reachable HTTPS backend API base URL, including `/api` (for example, `https://<your-backend-host>/api`). Do not put credentials or other secrets in this value: Vite embeds `VITE_` variables in the client build.

Set it for the environments you use, such as **Production** and **Preview**. The backend must allow the deployed frontend origin in its CORS configuration.

The local `.env.example` uses `/api`; this keeps local development working with the `/api` proxy configured in `vite.config.js`. Leave that local value unchanged.

## Build and redeploy

After setting or changing `VITE_API_URL`, save the Vercel environment variable and redeploy the project. Environment variable changes apply to new builds; an existing deployment will not pick them up until it is rebuilt.
