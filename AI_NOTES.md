# AI Notes & Architecture Sync Guide — Williams Family Recipes

> **Purpose:** Keep any AI assistant, coding agent, or future contributor cleanly in sync with the architecture, data formats, Gemini API conventions, and deployment workflow of **Williams Family Recipes**.

## 1. Project Identity & Live URLs
- **App Name:** Williams Family Recipes (featuring June Williams's 99 heirloom recipe cards)
- **Live Web App (GitHub Pages PWA):** `https://usaradiorentals.github.io/williams-family-recipes/`
- **GitHub Repository:** `https://github.com/USARadioRentals/williams-family-recipes` (branch: `main`)
- **Local Workspace Path (Windows):** `c:\Users\paul.USARADIO24\Desktop\FastFoto\Recipes`
- **Runtime Constraint:** **Zero-build, zero-dependency static web app** (plain HTML, CSS, vanilla JS). The user's Windows machine does **not** require Node.js, Python, or Git to run the app locally (`Start-RecipeBook.bat` uses built-in Windows PowerShell `TcpListener`). Do **not** introduce a build step (Vite/Webpack/React bundler) unless explicitly requested.

---

## 2. File Map
| File | Role |
|---|---|
| `index.html` | Main PWA shell, modals (Recipe Detail, Add Recipe Photo/Manual with live in-app `getUserMedia` camera viewfinder + `capture="environment"` fallback for Android & iPhone, Grocery List, Settings/GitHub Sync), and script tags |
| `styles.css` | Heirloom cookbook theme, responsive grid, grouped section headers, print styles |
| `app.js` | State management, filtering/searching, grouped sorting (Type / Contributor), serving scaler, Grocery List, Cook Mode (Wake Lock), auto-detected Kitchen Timers, `#recipe=<id>` share deep links, Surprise Me picker, PWA install & built-in updater, GitHub Contents API publisher |
| `free-ocr.js` | Free, zero-API-key in-browser OCR using Tesseract.js (loaded on demand from CDN) + heuristic recipe parser for printed/typed photos |
| `gemini-api.js` | Browser client for the **Gemini Interactions API (`v1`)** — photo transcription (`response_format` JSON schema) & stateful multi-turn Chef Gemini chat (`previous_interaction_id`) |
| `cards-manifest.js` | Auto-generated manifest (`window.JUNE_WILLIAMS_CARDS`) mapping all 99 cards (`june-1770`..`june-1868`) to their 169 `Scan_XXXX_a.jpg` / `_b.jpg` files |
| `recipes-seed.js` | Offline fallback (`window.PRELOADED_RECIPES`) containing all 99 transcribed recipes so `index.html` works even via `file://` |
| `recipes-data.json` | Canonical JSON store loaded over HTTP/HTTPS (GitHub Pages & local PowerShell server) and written by local saves / GitHub Sync |
| `version.json` | Built-in updater manifest (`version`, `updatedAt`, `recipeCount`, `notes`) checked on launch and via **Check Updates** |
| `manifest.webmanifest` & `icon.svg` | PWA install metadata & app icon |
| `sw.js` | Service Worker (network-first for code/data, cache-first for immutable scan JPEGs, `no-store` for `version.json` and `/api/*`) |
| `Start-RecipeBook.bat` / `.ps1` | Local Windows zero-install launcher (`http://127.0.0.1:8765/`) with `/api/data` and `/api/upload-photo` endpoints |
| `.github/workflows/pages.yml` | GitHub Actions workflow that deploys the repo root directly to GitHub Pages on every push to `main` |
| `Scan_1770_a.jpg` .. `Scan_1868_a.jpg` | 169 original Epson FastFoto recipe card scans (70 double-sided front+back, 29 single-sided). **Do not rename or delete.** |
| `thumbs/Scan_XXXX_a.jpg` | 99 lightweight 520px-wide grid thumbnails (~28 KB each) of each card's front. Grid uses these with `onerror` fallback to the full scan. Regenerate with PowerShell `System.Drawing` if scans change. |

---

## 3. Data Schema (`recipes-data.json` & `recipes-seed.js`)
```json
{
  "version": 1,
  "updatedAt": "2026-12-25T21:45:00Z",
  "cards": {
    "june-1772": {
      "author": "June Williams",
      "title": "Shrimp Encino",
      "category": "Main Dish",
      "servings": "Serves 4",
      "prep_time": "15 min",
      "cook_time": "10 min",
      "ingredients": [
        { "amount": "2 1/2 lb", "item": "large fresh or frozen shrimp, shelled and deveined" }
      ],
      "instructions": ["Step 1...", "Step 2..."],
      "handwritten_notes": "Good w/ rice.",
      "tags": ["seafood", "shrimp"],
      "transcribed": true
    }
  },
  "customRecipes": []
}
```
- **Allowed `category` values:** `Main Dish`, `Dessert`, `Baking & Breads`, `Appetizer`, `Sauce & Dressing`, `Soup & Salad`, `Side Dish`, `Breakfast`, `Beverage`, `Other`.
- **Optional per-recipe family fields (v1.3.0+):** `favorite` (bool), `rating` (0–5), `cookedLog` (`[{ "date": ISO, "by": "name", "note": "..." }]`). Persisted in `cards` and `customRecipes`.
- **Settings (`localStorage` `williams_family_settings_v1`):** `apiKey`, `model`, `githubRepo`, `githubBranch`, `githubToken`, `theme` (`light`/`dark`), `units` (`us`/`metric`), `cookName`. Grocery list lives in `williams_family_grocery_v1`.
- **Custom/newly added recipes** live in `customRecipes` with `isCustom: true`, `id: "custom-<timestamp>"`, `author` (who it's from), and `images: [...]` (either relative paths in `added-photos/` or compact JPEG data URLs).
- **Known non-recipe keepsakes preserved in `Other`:** `june-1833` (David Williams immunization card), `june-1834` (Jerry immunization card), `june-1851` (Lou Regester varnish/cabinet care note), `june-1866` (Uncle Don's Toys receipt).

---

## 4. Gemini API Rules (Do Not Regress)
- Endpoint: `POST https://generativelanguage.googleapis.com/v1/interactions`
- Auth header: `x-goog-api-key` (user-supplied in Settings, stored only in `localStorage` under `williams_family_settings_v1` — **never commit API keys or tokens**).
- Current models: `gemini-helium` (default) and `gemini-4-neon` (frontier option for faded cursive). Never downgrade to deprecated `gemini-2.5-*`, `gemini-2.0-*`, or `gemini-1.5-*` models.
- Structured output uses the v1 `response_format` schema: `{ type: "text", mime_type: "application/json", schema: { ... } }`.

---

## 5. Checklist Whenever an AI Updates This Project
1. **If adding/editing recipes in the repo:**
   - Update **`recipes-data.json`** (canonical) AND **`recipes-seed.js`** (offline fallback).
   - Update **`version.json`** (`updatedAt` ISO timestamp, `recipeCount`, and a short `notes` summary) so the built-in updater alerts family members.
2. **If changing UI/JS/CSS (`index.html`, `app.js`, `styles.css`, `gemini-api.js`):**
   - Bump `APP_VERSION` in `app.js` and `version` in `version.json`.
   - Bump `CACHE_NAME` in `sw.js` (e.g., `williams-family-recipes-v2`) so installed PWAs refresh cached assets cleanly.
3. **Deployment:**
   - Push to `main` on `USARadioRentals/williams-family-recipes` — `.github/workflows/pages.yml` automatically deploys to `https://usaradiorentals.github.io/williams-family-recipes/`.
   - Confirm the Actions run succeeds before telling the user the update is live.
4. **Keep this file (`AI_NOTES.md`) updated** whenever new features, files, or data schema fields are added.
