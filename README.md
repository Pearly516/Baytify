# Baytify — Milestone 2

**Your space. Your style.** Baytify is a university prototype of a furniture marketplace and room-design tool. Users browse a sample catalog from four fictional Egyptian brands, plan a room in 3D, place furniture over a photo or live camera view, and ask an AI assistant to suggest and arrange furniture within a budget.

> **Live demo:** https://baytify-9bhj.vercel.app · Milestone 1: see the first commit in this repository's history.

## Features

| Page | Route | What it does |
|---|---|---|
| Home | `/` | Featured products and brands |
| Shop by Brand | `/shop` | Filterable sample catalog (`?brand=noura` etc.) |
| Room Planner | `/planner` | Scaled room (2–15 m per side), orbitable 3D view and drag-and-drop editor, live EGP budget |
| Premium Studio | `/premium` | Camera or uploaded photo, manual furniture overlays, **AI "Suggest & place furniture"** (retries automatically when the free AI is busy), quick rule-based suggestion |
| Plans | `/plans` | Free and proposed Premium plans (illustrative pricing) |

Milestone 2 adds:
- **Accounts:** register and log in with bcrypt-hashed passwords and a JWT session (1 hour).
- **Saved designs:** create, list, update and delete planner and premium designs, stored per user in PostgreSQL. Another user's designs return 404.
- **AI recommendations:** a vision model measures the room in the photo (floor corners, wall width, doors, windows, existing furniture) and picks and places up to four catalog products within the budget. The server checks every item (real catalog ID, budget, no overlaps, doors kept clear) and draws it at real size from the photo's perspective. Room settings (number of people, main use, how full, kids or pets, measured room width, notes) shape the choice, and the server makes sure everyone has a seat, the bed fits, and dining chairs go around the table, or says honestly when the budget can't.
- **3D catalog:** 17 original fictional furniture models (GLB) with pre-rendered angle images as a fallback.

## Tech stack

- **Frontend:** React 18, Vite 5, React Router, Bootstrap 5, three.js, lucide-react
- **Backend:** Node.js 20+, Express 4, `pg`, bcryptjs, jsonwebtoken
- **Database:** PostgreSQL (schema in `server/schema.sql`, created automatically on startup)
- **AI:** Google Gemini API (free tier) when `GEMINI_API_KEY` is set; otherwise local [Ollama](https://ollama.com) with `qwen2.5vl:3b`
- **Hosting (free tiers, no card):** Vercel (website + API as a serverless function), Neon (PostgreSQL)

```
Browser (React) ──/api──▶ Express API (Vercel function, api/index.js) ──▶ PostgreSQL (Neon)
                                               └──────────▶ Gemini API (or local Ollama)
```

## Project structure

```
src/
  pages/        Home, Shop, Planner, Premium, Plans
  components/   ProductCard, ProductPreview, Room3D, FurnitureShape, SaveDesign
  data/         products.js (fictional catalog, shared with the server)
  api.js        fetch wrapper (adds the bearer token)
server/
  index.js      Express app: auth, designs CRUD, products, AI endpoint
  ollama.js     AI call (Gemini or Ollama) + furniture placement
  layout.js     layout validation (catalog IDs, budget, bounds, angles)
  schema.sql    users and designs tables
  *.test.js     unit tests · api-smoke.js live API test
public/furniture/  GLB models and rendered images
tools/          Python (VTK, trimesh) scripts that generate the models and renders
```

## Run locally

Requires Node.js 20+ and a PostgreSQL database. A free [Neon](https://neon.tech) database works, so you don't need to install Postgres.

```bash
npm install
cp .env.example .env      # then fill in the values below
npm run server            # API on http://localhost:3001
npm run dev               # app on http://localhost:5173 (second terminal)
```

| Variable | Used by | Value |
|---|---|---|
| `DATABASE_URL` | API | PostgreSQL connection string (Neon: include `?sslmode=require`) |
| `JWT_SECRET` | API | 32+ random characters: `openssl rand -hex 32` |
| `FRONTEND_ORIGIN` | API | Exact frontend URL allowed by CORS, e.g. `http://localhost:5173` |
| `GEMINI_API_KEY` | API | Free key from [Google AI Studio](https://aistudio.google.com/apikey). Leave empty to use local Ollama |
| `GEMINI_MODEL` | API | Optional comma-separated fallback list, default `gemini-flash-latest,gemini-flash-lite-latest` |
| `HOST` | API | Optional; leave empty locally (loopback only) |
| `PORT` | API | Default `3001` (hosts set this themselves) |
| `VITE_API_URL` | Frontend build | API base URL, e.g. `http://localhost:3001/api` |

Never commit `.env`; it is listed in `.gitignore`.

## Deploy (free)

The website and the API both deploy to Vercel from this repo. `api/index.js` runs the Express app as a serverless function, and `vercel.json` sends `/api/*` to it and all other paths to the React app.

1. **Neon:** create a project and copy its connection string.
2. **Vercel:** import this repo (framework: Vite) and set these environment variables:
   - `DATABASE_URL`: the Neon connection string
   - `JWT_SECRET`: output of `openssl rand -hex 32`
   - `GEMINI_API_KEY`: from Google AI Studio
   - `FRONTEND_ORIGIN`: the site URL, e.g. `https://baytify.vercel.app`
   - `VITE_API_URL`: `/api`
3. Deploy. Every push to `main` redeploys automatically.

Free-tier notes: Gemini's free tier has a daily request quota. The function runs in Frankfurt (`fra1`), next to the Neon database.

## API

All endpoints use JSON. 🔒 means `Authorization: Bearer <token>` is required.

| Method | Path | Body | Responses |
|---|---|---|---|
| POST | `/api/auth/register` | `{email, password}` (8–72 bytes) | 201 · 400 · 409 |
| POST | `/api/auth/login` | `{email, password}` | 200 `{token}` · 401 |
| GET | `/api/products` | — | 200 catalog |
| GET 🔒 | `/api/designs` | — | 200 array |
| GET 🔒 | `/api/designs/:id` | — | 200 · 404 |
| POST 🔒 | `/api/designs` | `{name, data:{mode:"planner", room:{w:4,l:5}, items:[]}}` | 201 · 400 |
| PUT 🔒 | `/api/designs/:id` | same as POST | 200 · 400 · 404 |
| DELETE 🔒 | `/api/designs/:id` | — | 200 · 404 |
| POST 🔒 | `/api/ai/recommend` | `{image: JPEG data URL, budget ≥ 1000, style, roomType, aspect}` plus optional `people` (1–8), `use`, `fullness`, `kids`, `roomWidth` (2–15 m), `notes` (≤ 150 chars) | 200 `{items,total,rejected,analysis,reasons,scene}` · 400 · 502 · 503 |

## Tests

```bash
npm test                                           # unit tests (AI calls are mocked)
API_URL=http://localhost:3001/api node server/api-smoke.js   # live API (use https://<site>.vercel.app/api for production)
```

The latest unit test output is in `TEST_RESULTS.txt`. `api-smoke.js` creates two test accounts.

### Manual acceptance checklist
1. Register two accounts and log in.
2. Room Planner: create a 4 m × 5 m room, add, drag, rotate and remove furniture, then save. Reload the page and confirm the design is still there.
3. Update and delete the design. As the second account, confirm the first account's design is not accessible.
4. Try to save with an empty name and confirm it shows an error.
5. Premium Studio: upload a room photo, click **Suggest & place furniture**, and confirm the items stay within budget. Compare with **Quick suggestion (no AI)**.
6. Camera: allow it and confirm it works, then deny it and confirm a clear error appears.
7. Check layouts at 375 px, 768 px and 1440 px wide.

## Data and limitations

- **All brands (Noura Living, Oak & Olive, Casa Cairo, Atelier Nine), products, sizes and prices are fictional.** The 3D models are original stylized designs, not scans of real products.
- **AI placement is approximate.** Sizes and positions are estimated from a single photo, and real objects in front of the new furniture are not hidden. If the room can't be measured, the layout falls back to fixed positions. All positions are editable.
- **Privacy:** room photos are sent to the AI provider for analysis and are not stored by Baytify. Inputs to the Gemini free tier may be used by Google, so use non-sensitive photos only. Photo backgrounds are not saved with designs.
- **Sessions:** tokens expire after 1 hour. Logout clears the browser session but does not revoke tokens.
- **No payments.** Premium pricing (EGP 199/month) is a hypothetical business-model assumption.

## Team members

Names, student IDs and responsibilities: TO BE PROVIDED.
