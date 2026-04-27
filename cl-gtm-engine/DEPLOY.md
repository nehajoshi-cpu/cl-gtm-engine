# CL GTM Engine — Deployment Guide
## Netlify (Frontend) + Railway (Backend)

---

## Folder Structure

```
cl-gtm-engine/               ← Push this entire folder to GitHub
├── frontend/                ← Netlify deploys this
│   ├── src/
│   │   ├── App.jsx          ← Main React app
│   │   ├── main.jsx         ← React entry point
│   │   └── config.js        ← Reads env variables
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/                 ← Railway deploys this
│   ├── main.py              ← FastAPI server
│   ├── scraper.py           ← CL + competitor scraper
│   ├── trends.py            ← Google Trends
│   ├── store.py             ← JSON data store
│   ├── requirements.txt
│   └── Procfile             ← Tells Railway how to start
├── netlify.toml             ← Netlify build config
└── .gitignore
```

---

## STEP 1 — Push to GitHub

```bash
# Navigate to the project folder
cd cl-gtm-engine

# Initialise git
git init
git add .
git commit -m "Initial commit — CL GTM Engine Sprint 2"

# Create a new repo on github.com (name it cl-gtm-engine)
# Then push:
git remote add origin https://github.com/YOUR_USERNAME/cl-gtm-engine.git
git branch -M main
git push -u origin main
```

---

## STEP 2 — Deploy Backend to Railway

Railway runs the Python FastAPI backend.

1. Go to **railway.app** → Sign up / Log in with GitHub
2. Click **New Project** → **Deploy from GitHub repo**
3. Select your `cl-gtm-engine` repo
4. Railway will auto-detect the backend folder. If not:
   - Click **Settings** → **Root Directory** → set to `backend`
5. Railway reads `Procfile` and runs:
   ```
   uvicorn main:app --host 0.0.0.0 --port $PORT
   ```
6. Once deployed, copy your Railway URL — it looks like:
   ```
   https://cl-gtm-engine-production.up.railway.app
   ```
7. Add environment variable in Railway dashboard:
   - **Settings → Variables → Add Variable**
   - `FRONTEND_URL` = `https://your-site.netlify.app` (fill in after Netlify deploy)

✅ Test your backend is live:
```
https://your-railway-url.up.railway.app/health
```
Should return: `{"status":"ok","version":"2.0.0"}`

---

## STEP 3 — Deploy Frontend to Netlify

1. Go to **app.netlify.com** → Log in with GitHub
2. Click **Add new site** → **Import an existing project**
3. Select your `cl-gtm-engine` repo
4. Netlify reads `netlify.toml` and sets:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Before clicking Deploy, add **Environment Variables**:
   - Go to **Site configuration → Environment variables → Add variable**

   | Variable | Value |
   |----------|-------|
   | `VITE_BACKEND_URL` | Your Railway URL e.g. `https://cl-gtm-engine-production.up.railway.app` |
   | `VITE_ANTHROPIC_KEY` | Your Anthropic API key from console.anthropic.com |

6. Click **Deploy site**
7. Netlify gives you a URL like `https://cl-gtm-engine.netlify.app`

✅ Your app is live.

---

## STEP 4 — Connect Frontend URL back to Railway

Now that you have your Netlify URL, go back to Railway:
- **Settings → Variables**
- Update `FRONTEND_URL` = `https://cl-gtm-engine.netlify.app`
- Railway redeploys automatically — CORS will now allow your Netlify domain

---

## STEP 5 — Set a Custom Domain (Optional)

In Netlify: **Domain management → Add custom domain**
e.g. `gtm.careerlauncher.com`

You'll need to add a CNAME record in your DNS:
```
CNAME  gtm  cl-gtm-engine.netlify.app
```

---

## Future Updates — Push to Deploy

Once set up, every update is:

```bash
# Make your changes to any file
git add .
git commit -m "describe what changed"
git push
```

- Netlify auto-rebuilds the frontend in ~60 seconds
- Railway auto-redeploys the backend in ~90 seconds

No manual deployment steps needed.

---

## Environment Variables Summary

### Netlify (Frontend)
| Variable | Where to get it |
|----------|----------------|
| `VITE_BACKEND_URL` | Your Railway app URL |
| `VITE_ANTHROPIC_KEY` | console.anthropic.com → API Keys |

### Railway (Backend)
| Variable | Value |
|----------|-------|
| `FRONTEND_URL` | Your Netlify site URL |

---

## Local Development

Run both together on your machine:

**Terminal 1 — Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Frontend runs on http://localhost:3000
Backend runs on http://localhost:8000
Vite proxies `/api` → `localhost:8000` automatically (configured in vite.config.js)

---

## Troubleshooting

**"Failed to fetch" errors on Netlify**
→ Check `VITE_BACKEND_URL` is set correctly in Netlify env vars
→ Make sure Railway backend is running (check Railway logs)

**CORS errors**
→ Go to Railway → add `FRONTEND_URL` = your exact Netlify URL
→ Redeploy Railway

**Build fails on Netlify**
→ Check build logs in Netlify dashboard
→ Most common cause: missing env variable or syntax error in App.jsx

**pytrends 429 rate limit**
→ Google Trends is rate-limiting the backend
→ Wait 30-60 min, app falls back to Claude web search automatically

---

*CL GTM Engine — Sprint 2 | April 2026*
