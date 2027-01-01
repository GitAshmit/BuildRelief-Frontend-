# BriefReady Frontend

BriefReady turns a vague client project request into an evidence-backed brief. It highlights verified quotes directly in the client's message, keeps unconfirmed scope locked to `"To be confirmed"`, and guides the workflow from client questions to final delivery verification.

Backend: https://github.com/GitAshmit/BuildRelief

## Tech stack

| Part | Used |
|---|---|
| UI | React 19 |
| Build tool | Vite 6 |
| Styling | Custom CSS (`src/index.css`) with CSS variables |
| API & Auth | Native `fetch` (`src/api/client.js`), JWT in `localStorage` |
| Hosting | Render (Static Site) |

## Screens & workflow

| View | Purpose |
|---|---|
| **Client Request** | Paste raw client text (up to 4,000 chars) and run `POST /analyze` |
| **1. Review** | Split view pairing UTF-16 quote highlights with **Confirmed**, **Unclear**, and **Missing** points |
| **2. Editable Brief** | Auto-built from Confirmed points and resolved answers, with an editable deliverables checklist and plain-text copy |
| **3. Questions** | Priority-ranked client questions with selection toggles, inline editing, and copy-selected export |
| **4. Test This Brief** | Runs `POST /loophole` to expose up to 5 "Hypothetical lazy build" gaps without altering the brief |
| **5. Answers** | Resolves Unclear/Missing points via `POST /resolve` into Confirmed points and `"Done when"` checklist lines |
| **6. Delivery Check** | Logged-in check (`POST /delivery-check`) comparing checklist items against notes and up to 3 screenshots, with manual status overrides |
| **My Projects** | Login/register (`AuthModal`) and save, open, rename, or delete projects (`/projects`) |

## Setup

Requires Node.js 18 or newer.

```bash
npm install
```

Create a `.env` file in the project root (see `.env.example`):

```bash
VITE_API_URL=http://localhost:8000
```

Run the dev server:

```bash
npm run dev
```

The app runs at `http://localhost:5173`.

### Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `VITE_API_URL` | Yes (in production) | `http://localhost:8000` | Base URL of the BriefReady backend (no trailing slash) |

## Project structure

```text
├── index.html
└── src/
    ├── App.jsx                 # Workspace state, tabs, auth, and API orchestration
    ├── index.css               # Theme tokens, layout, skeleton loader, and responsive styles
    ├── api/client.js           # Fetch wrapper and backend endpoint helpers
    ├── utils/briefHelpers.js   # UTF-16 highlight segmentation, brief sync, plain-text formatters
    └── components/             # UI views (Review, Brief, Questions, Loophole, Answers, Delivery, Auth, Projects)
```

## Deployment (Render)

Deploy as a **Static Site**:

- **Build command:** `npm install && npm run build`
- **Publish directory:** `dist`
- **Environment variable:** Set `VITE_API_URL` to your deployed backend URL (e.g. `https://your-backend.onrender.com`)

## Notes

- **My Projects** and **Delivery Check** require logging in (and saving the project first for delivery checks).
- Uploaded screenshots are resized client-side (max 1600px JPEG) and omitted when saving projects to stay within the backend's 200 KB JSON limit.
