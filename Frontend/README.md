# UniShut frontend

React 18 + Vite. Uses the Spring Boot REST API through `/api`.
See the repository README for the complete setup.

From this folder:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run build
```

`npm run dev` starts only Vite. Run the backend separately with
`npm run dev:backend` from the repository root, or start both using root `npm run dev`.
Use `VITE_API_BASE` for a separately deployed API. See `.env.example`.
