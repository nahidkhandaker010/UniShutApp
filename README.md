# UniShut — University Shuttle Management System

React frontend, Spring Boot backend, and a separate Expo mobile prototype.

## Structure

```text
Uni-Shut-Full-Stack/
  Backend/
    pom.xml
    src/main/java/com/unishut/
      config/ controller/ dto/ exception/ model/
      repository/ security/ service/ threading/ websocket/
    src/main/resources/       # Application profiles and future SQL scripts
  Frontend/
    src/                      # React pages, components, contexts, services
    package.json
    vite.config.js
  Mobile/                     # Retained Expo prototype; see Mobile/README.md
  scripts/                    # Local development launchers
  package.json
  .gitignore
```

## Run locally

Requirements: Node.js 20.19+ (Node 22 LTS recommended), JDK 17+, and Maven 3.6.3+.
The launcher also detects IntelliJ's bundled Maven on Windows. Alternatively,
set `MAVEN_HOME` to your Maven installation folder.

From the repository root:

```powershell
npm.cmd run setup
npm.cmd run dev
```

Open **http://localhost:5173** after both servers have started. Spring Boot
starts first, then starts Vite automatically. Press Ctrl+C to stop.
The frontend sends `/api` requests through Vite to **http://localhost:8080/api**.
Keep ports 5173, 8080 and GPS TCP port 9090 available.

On Windows, the frontend launcher temporarily maps a free drive letter when
the repository path contains `#`, which Vite cannot otherwise resolve correctly.
It removes its own mapping when the frontend exits normally.

The default `dev` profile uses an **in-memory H2 database**: no MySQL setup is
required, and data resets when the backend stops.
Initial admin: `admin@unishut.com` / `Admin1234` (local development only).
Register student accounts through the UI.

### Run separately

Use two terminals from the repository root:

```powershell
npm.cmd run dev:backend
```

```powershell
npm.cmd run dev:frontend
```

For IDE launches, run `com.unishut.UniShutApplication` with working directory
`Backend` or the repository root. Install frontend dependencies first.
To disable automatic frontend startup, set `unishut.frontend.enabled=false`.

### Build

```powershell
npm.cmd run build
mvn -f Backend/pom.xml clean verify
```

Frontend output is `Frontend/dist`; backend output is `Backend/target`.
These and dependency folders are generated and ignored by Git.
`npm run build` builds the web frontend; it does not package it inside Spring Boot.
`npm --prefix Frontend run preview` previews the production bundle only;
use the development command above for the configured API proxy.

### MySQL / future deployment

Keep the existing MySQL settings in `Backend/src/main/resources/application.properties`.
Create the `unishut` database, update credentials, then select a non-dev profile:

```powershell
$env:SPRING_PROFILES_ACTIVE = 'mysql'
npm.cmd run dev
```

This selects the base MySQL configuration instead of H2. Set deployment
credentials and JWT secret before production use. For a separately hosted frontend,
set `VITE_API_BASE` before building (see `Frontend/.env.example`).

The backend's SQL placeholders, GPS simulators, WebSocket classes, deployment
configuration, and Mobile source are retained for future work.

Author: Md. Faruk Ahmed
