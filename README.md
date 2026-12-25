# Williams Family Recipes

An interactive family cookbook web app (Progressive Web App) featuring **June Williams's 99 heirloom handwritten recipe cards**, with full support for adding new recipes from photos (powered by Gemini AI) or typing them manually.

## Features
- **Works on Windows, Mac, iPhone, iPad & Android** — open the GitHub Pages link in any browser, or click **Install App** / **Add to Home Screen** to use it like a native desktop or mobile app.
- **Built-in Auto-Updater** — checks `version.json` and `recipes-data.json` for new family recipes and app updates automatically.
- **Sort & Filter by Recipe Type and Who It's From** — view recipes grouped by Category (*Main Dish*, *Dessert*, *Baking & Breads*, etc.) or grouped by Contributor (*June Williams*, and any family members you add).
- **Add New Recipes** — snap or upload photos of recipe cards/cookbook pages for Gemini AI to transcribe automatically, or type recipes manually.
- **Interactive Cooking Tools** — serving scaler (`½×` to `3×`), ingredient checkboxes, step check-offs, front/back original card viewer with zoom & rotate, print view, and **Ask Chef Gemini**.
- **Optional GitHub Family Sync** — configure your GitHub repo and Personal Access Token in **Settings** to publish newly added recipes directly to the shared family site.

## Local Use (Windows)
Double-click `Start-RecipeBook.bat` to run locally with automatic folder sync.

## AI / Contributor Sync Notes
See [`AI_NOTES.md`](AI_NOTES.md) for the full architecture map, data schemas, Gemini API rules, and release checklist so future AI assistants stay in sync.
