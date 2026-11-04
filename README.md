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

The default `dev` profile uses a **local file H2 database**: no MySQL setup is
required. Data survives restart in `Backend/data/unishut.mv.db` with the root launcher.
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

## Authentication screens and API

- `/login`: Student, Driver and Admin roles. Students can sign in with their
  9-digit student ID or registered email; the server checks the selected role.
- `/register`: public registration is for students only. Requires a UIU email
  (`@uiu.ac.bd` or a UIU subdomain), unique 9-digit student ID, password with
  8+ characters including an uppercase letter and number, queue-rule agreement,
  and a valid JPG/PNG campus ID photo (up to 2 MB / 20 megapixels).
- Registration submits multipart `POST /api/auth/register`: `registration` is an
  application/json part, `idCard` is the photo. It returns `{token, tokenType, user}`.
  ID bytes are stored privately in the database and excluded from user responses.
  Upload is a submission for future review, not proof of verified enrollment;
  no administrator review screen or automatic enrollment check is implemented yet.
- Login submits `{email, password, role, rememberMe}` to `/api/auth/login`.
  Here `email` may contain a student ID. Remembered tokens last 30 days; otherwise
  the JWT uses the configured default lifetime and browser session storage.
  Logout clears both persistent and session authentication storage.
- University SSO and self-service password reset are not configured. The UI
  indicates this and directs recovery requests to the campus administrator.
- The default H2 database now persists locally: accounts and submitted photos
  survive restart. Database files are excluded from Git.

Backend auth integration tests: `mvn -f Backend/pom.xml test`.
They use an isolated H2 database and disable frontend/GPS startup.

## Student routes, seat holds, waitlist and ID-card boarding

See [the step-by-step journey guide](docs/student-journey.md) for all screens,
booking rules, driver controls, API endpoints and hardware/map limitations.
