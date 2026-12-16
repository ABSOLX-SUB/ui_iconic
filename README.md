# ICORENIC Voice

The project has three main folders.

| Folder | What it is | Open locally |
| --- | --- | --- |
| [Main Web](<Main Web/README.md>) | The public website and the three product workspaces: Enterprise, Agent Space and API | http://localhost:5173/ |
| [Super Admin](<Super Admin/README.md>) | The ICORENIC team's dashboard, and the backend both dashboards share | http://localhost:5173/Super%20Admin/ |
| [Client Dashboard](<Client Dashboard/README.md>) | The dashboard each client company sees | http://localhost:5173/Client%20Dashboard/ |

The other folders support all three: `server` (local web server and data routes), `scripts` (start, check and build) and `tests`.

## Start everything

```powershell
npm start
```

This starts the website and the shared backend together, and starts the backend again if it stops. `npm run web` starts only the website.

## How the two dashboards stay connected

- Both use the same backend (`Super Admin/backend`) and the same database, through `/api/voice`.
- Saving a client in Super Admin creates or updates its company name and departments for the Client Dashboard.
- If the backend is off, Super Admin says the client was not sent, and tries again with the next save for a client while the page stays open.
- Example companies are never sent. Branding, services and access set under "Branding & department access" are not overwritten.

## First-time setup

Requires Node.js 24 or later and Python 3.12.

```powershell
npm ci
cd "Super Admin\backend"
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\start-local.ps1 -Service init
```

Databases, passwords and `.env` files are not in git. Each computer keeps its own.

## Check and build

```powershell
npm run check
npm test
npm run test:admin
npm run test:client
npm run build
```

`npm run build` writes the static site to `dist/`. The dashboards also need the backend running to load company data. To set up sign-in, see [AUTH-SETUP.md](AUTH-SETUP.md).
