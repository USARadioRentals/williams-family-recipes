/**
 * Williams Family Recipes — Interactive Family Cookbook & PWA
 * Supports sorting/grouping by Recipe Type and Contributor, Photo + Manual adding,
 * Gemini AI transcription & Chef assistant, PWA Install, Built-in Updater, and GitHub Sync.
 */

const APP_VERSION = "1.3.0";
const STORAGE_KEY = "williams_family_recipes_v1";
const SETTINGS_KEY = "williams_family_settings_v1";
const VERSION_KEY = "williams_family_known_version_v1";
const GROCERY_KEY = "williams_family_grocery_v1";

const CATEGORIES = [
  "All",
  "Main Dish",
  "Dessert",
  "Baking & Breads",
  "Appetizer",
  "Sauce & Dressing",
  "Soup & Salad",
  "Side Dish",
  "Breakfast",
  "Beverage",
  "Other",
];

const state = {
  recipes: [],
  settings: {
    apiKey: "",
    model: window.GeminiRecipeAPI.DEFAULT_MODEL,
    githubRepo: "USARadioRentals/williams-family-recipes",
    githubBranch: "main",
    githubToken: "",
    bannerDismissed: false,
  },
  serverMode: false,
  hostedMode: false,
  deferredInstallPrompt: null,
  filters: {
    search: "",
    category: "All",
    author: "all",
    status: "all",
    sort: "type-grouped",
  },
  activeRecipeId: null,
  activeImageIdx: 0,
  imageRotation: 0,
  scaleFactor: 1,
  editMode: false,
  cookMode: false,
  wakeLock: null,
  groceryItems: [],
  timer: {
    label: "",
    remainingSec: 0,
    running: false,
    intervalId: null,
  },
  addTab: "photo",
  chefSession: {
    recipeId: null,
    interactionId: null,
    messages: [],
  },
  pendingUploads: [],
  cameraStream: null,
  cameraFacing: "environment",
};

// DOM references
const el = {
  headerStats: document.getElementById("headerStats"),
  versionBadge: document.getElementById("versionBadge"),
  storageStatus: document.getElementById("storageStatus"),
  apiBanner: document.getElementById("apiBanner"),
  btnBannerSetup: document.getElementById("btnBannerSetup"),
  btnBannerDismiss: document.getElementById("btnBannerDismiss"),
  updateBanner: document.getElementById("updateBanner"),
  updateBannerText: document.getElementById("updateBannerText"),
  btnApplyUpdate: document.getElementById("btnApplyUpdate"),
  btnInstallApp: document.getElementById("btnInstallApp"),
  btnCheckUpdates: document.getElementById("btnCheckUpdates"),
  btnGroceryList: document.getElementById("btnGroceryList"),
  groceryCountBadge: document.getElementById("groceryCountBadge"),
  btnSurpriseMe: document.getElementById("btnSurpriseMe"),
  btnThemeToggle: document.getElementById("btnThemeToggle"),

  searchInput: document.getElementById("searchInput"),
  authorFilter: document.getElementById("authorFilter"),
  statusFilter: document.getElementById("statusFilter"),
  sortSelect: document.getElementById("sortSelect"),
  categoryPills: document.getElementById("categoryPills"),
  resultsCount: document.getElementById("resultsCount"),
  progressSummary: document.getElementById("progressSummary"),
  recipeGrid: document.getElementById("recipeGrid"),
  authorSuggestions: document.getElementById("authorSuggestions"),

  detailModal: document.getElementById("detailModal"),
  detailModalHeading: document.getElementById("detailModalHeading"),
  detailModalBody: document.getElementById("detailModalBody"),
  btnDetailCookMode: document.getElementById("btnDetailCookMode"),
  btnDetailShare: document.getElementById("btnDetailShare"),
  btnDetailTranscribe: document.getElementById("btnDetailTranscribe"),
  btnDetailEdit: document.getElementById("btnDetailEdit"),
  btnDetailPrint: document.getElementById("btnDetailPrint"),
  btnDetailClose: document.getElementById("btnDetailClose"),

  addModal: document.getElementById("addModal"),
  btnAddRecipe: document.getElementById("btnAddRecipe"),
  btnAddClose: document.getElementById("btnAddClose"),
  tabBtnPhoto: document.getElementById("tabBtnPhoto"),
  tabBtnManual: document.getElementById("tabBtnManual"),
  addTabPhoto: document.getElementById("addTabPhoto"),
  addTabManual: document.getElementById("addTabManual"),
  addFooterPhoto: document.getElementById("addFooterPhoto"),
  addFooterManual: document.getElementById("addFooterManual"),
  photoDropzone: document.getElementById("photoDropzone"),
  cameraFileInput: document.getElementById("cameraFileInput"),
  photoFileInput: document.getElementById("photoFileInput"),
  btnTakePhoto: document.getElementById("btnTakePhoto"),
  btnChooseGallery: document.getElementById("btnChooseGallery"),
  uploadPreviewGrid: document.getElementById("uploadPreviewGrid"),
  newRecipeAuthor: document.getElementById("newRecipeAuthor"),
  newRecipeCategory: document.getElementById("newRecipeCategory"),
  newRecipeTitle: document.getElementById("newRecipeTitle"),
  addExtractStatus: document.getElementById("addExtractStatus"),
  btnAddSaveManualPhoto: document.getElementById("btnAddSaveManualPhoto"),
  btnAddFreeOcr: document.getElementById("btnAddFreeOcr"),
  btnAddExtractGemini: document.getElementById("btnAddExtractGemini"),
  manualTitle: document.getElementById("manualTitle"),
  manualAuthor: document.getElementById("manualAuthor"),
  manualCategory: document.getElementById("manualCategory"),
  manualServings: document.getElementById("manualServings"),
  manualCookTime: document.getElementById("manualCookTime"),
  manualIngredients: document.getElementById("manualIngredients"),
  manualInstructions: document.getElementById("manualInstructions"),
  manualNotes: document.getElementById("manualNotes"),
  btnAddSaveTyped: document.getElementById("btnAddSaveTyped"),

  settingsModal: document.getElementById("settingsModal"),
  btnSettings: document.getElementById("btnSettings"),
  btnSettingsClose: document.getElementById("btnSettingsClose"),
  inputApiKey: document.getElementById("inputApiKey"),
  selectModel: document.getElementById("selectModel"),
  inputGithubRepo: document.getElementById("inputGithubRepo"),
  inputGithubBranch: document.getElementById("inputGithubBranch"),
  inputGithubToken: document.getElementById("inputGithubToken"),
  btnPublishGithub: document.getElementById("btnPublishGithub"),
  btnSettingsCheckUpdate: document.getElementById("btnSettingsCheckUpdate"),
  githubSyncStatus: document.getElementById("githubSyncStatus"),
  btnSettingsSave: document.getElementById("btnSettingsSave"),
  btnExportJson: document.getElementById("btnExportJson"),
  importJsonInput: document.getElementById("importJsonInput"),

  groceryModal: document.getElementById("groceryModal"),
  btnGroceryClose: document.getElementById("btnGroceryClose"),
  groceryManualInput: document.getElementById("groceryManualInput"),
  btnGroceryAddManual: document.getElementById("btnGroceryAddManual"),
  groceryListContainer: document.getElementById("groceryListContainer"),
  btnGroceryClearChecked: document.getElementById("btnGroceryClearChecked"),
  btnGroceryClearAll: document.getElementById("btnGroceryClearAll"),
  btnGroceryCopy: document.getElementById("btnGroceryCopy"),

  timerBar: document.getElementById("timerBar"),
  timerLabel: document.getElementById("timerLabel"),
  timerCountdown: document.getElementById("timerCountdown"),
  btnTimerToggle: document.getElementById("btnTimerToggle"),
  btnTimerDismiss: document.getElementById("btnTimerDismiss"),

  cameraModal: document.getElementById("cameraModal"),
  cameraVideo: document.getElementById("cameraVideo"),
  cameraFlash: document.getElementById("cameraFlash"),
  cameraStatusBadge: document.getElementById("cameraStatusBadge"),
  cameraShotCount: document.getElementById("cameraShotCount"),
  btnCameraClose: document.getElementById("btnCameraClose"),
  btnCameraSwitch: document.getElementById("btnCameraSwitch"),
  btnCameraShutter: document.getElementById("btnCameraShutter"),
  btnCameraDone: document.getElementById("btnCameraDone"),

  lightbox: document.getElementById("lightbox"),
  lightboxImg: document.getElementById("lightboxImg"),
  toast: document.getElementById("toast"),
};

// -------------------- Utilities --------------------

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

let toastTimer = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("show"), 3400);
}

function formatScaledNumber(val) {
  const rounded = Math.round(val * 1000) / 1000;
  const whole = Math.floor(rounded);
  const frac = rounded - whole;
  const common = [
    [1 / 8, "1/8"],
    [1 / 4, "1/4"],
    [1 / 3, "1/3"],
    [3 / 8, "3/8"],
    [1 / 2, "1/2"],
    [5 / 8, "5/8"],
    [2 / 3, "2/3"],
    [3 / 4, "3/4"],
    [7 / 8, "7/8"],
  ];
  if (frac < 0.04) return String(whole);
  for (const [num, label] of common) {
    if (Math.abs(frac - num) < 0.045) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }
  return Number(rounded.toFixed(2)).toString();
}

function scaleAmount(amountStr, factor) {
  if (!amountStr || factor === 1) return amountStr || "";
  return amountStr.replace(/(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)/g, (match) => {
    let num = 0;
    if (match.includes(" ") && match.includes("/")) {
      const [w, f] = match.split(/\s+/);
      const [n, d] = f.split("/").map(Number);
      num = Number(w) + n / d;
    } else if (match.includes("/")) {
      const [n, d] = match.split("/").map(Number);
      num = n / d;
    } else {
      num = Number(match);
    }
    if (!Number.isFinite(num)) return match;
    return formatScaledNumber(num * factor);
  });
}

const METRIC_UNITS = [
  { re: /^(cups?|c\.?)$/i, factor: 240, unit: "ml" },
  { re: /^(tbsp\.?|tbs\.?|tblsp\.?|tablespoons?)$/i, factor: 15, unit: "ml" },
  { re: /^T$/, factor: 15, unit: "ml" },
  { re: /^(tsp\.?|teaspoons?)$/i, factor: 5, unit: "ml" },
  { re: /^t$/, factor: 5, unit: "ml" },
  { re: /^(lbs?\.?|pounds?|#)$/i, factor: 454, unit: "g" },
  { re: /^(oz\.?|ounces?)$/i, factor: 28, unit: "g" },
  { re: /^(pts?\.?|pints?)$/i, factor: 473, unit: "ml" },
  { re: /^(qts?\.?|quarts?)$/i, factor: 946, unit: "ml" },
];

function parseQty(str) {
  const s = str.trim();
  if (/^\d+\s+\d+\/\d+$/.test(s)) {
    const [w, f] = s.split(/\s+/);
    const [n, d] = f.split("/").map(Number);
    return Number(w) + n / d;
  }
  if (/^\d+\/\d+$/.test(s)) {
    const [n, d] = s.split("/").map(Number);
    return n / d;
  }
  return Number(s);
}

function isMetric() {
  return state.settings.units === "metric";
}

function toMetric(amountStr) {
  if (!amountStr) return amountStr;
  const NUM = "(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)";
  const m = amountStr.match(new RegExp(`^\\s*${NUM}(?:\\s*[-–]\\s*${NUM})?\\s*([A-Za-z#\\.]+)(.*)$`));
  if (!m) return amountStr;
  const u = METRIC_UNITS.find((def) => def.re.test(m[3]));
  if (!u) return amountStr;
  const lo = parseQty(m[1]) * u.factor;
  const hi = m[2] ? parseQty(m[2]) * u.factor : null;
  if (!Number.isFinite(lo)) return amountStr;
  const big = (hi ?? lo) >= 1000;
  const unit = big ? (u.unit === "ml" ? "L" : "kg") : u.unit;
  const show = (v) => (big ? String(Math.round(v / 100) / 10) : String(v < 10 ? Math.round(v * 2) / 2 : Math.round(v)));
  return `${show(lo)}${hi != null ? `–${show(hi)}` : ""} ${unit}${m[4]}`;
}

function convertTempsInText(text) {
  return String(text || "").replace(/\b(\d{3})\s*°?\s*(?:degrees\s*)?F\b/gi, (_, f) => {
    const c = Math.round(((Number(f) - 32) * 5) / 9 / 5) * 5;
    return `${c}°C`;
  });
}

function displayAmount(amount) {
  const scaled = scaleAmount(amount, state.scaleFactor);
  return isMetric() ? toMetric(scaled) : scaled;
}

function lastCookedDate(r) {
  const log = r.cookedLog || [];
  return log.length ? log[log.length - 1].date || "" : "";
}

function renderCookLogHtml(r) {
  const log = r.cookedLog || [];
  const stars = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<button class="star-btn ${n <= (r.rating || 0) ? "on" : ""}" data-rate="${n}" title="${n} star${n === 1 ? "" : "s"}">★</button>`
    )
    .join("");
  const entries = log
    .slice(-5)
    .reverse()
    .map((e) => {
      const d = new Date(e.date);
      const when = isNaN(d) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
      return `<li>🍽️ ${escapeHtml(when)} — <strong>${escapeHtml(e.by || "Family")}</strong>${e.note ? `: ${escapeHtml(e.note)}` : ""}</li>`;
    })
    .join("");
  return `
    <div class="cook-log-box no-print">
      <div class="cook-log-head">
        <div style="display:flex; align-items:center; gap:8px;">
          <strong style="font-size:0.88rem;">Family Rating:</strong>
          <span class="star-row">${stars}</span>
        </div>
        <button id="btnMadeThis" class="btn btn-sage btn-sm">🍽️ I Made This!</button>
      </div>
      ${
        log.length
          ? `<div style="font-size:0.8rem; color:var(--ink-muted); margin-top:8px;">Made ${log.length} time${log.length === 1 ? "" : "s"}</div><ul class="cook-log-list">${entries}</ul>`
          : `<div style="font-size:0.82rem; color:var(--ink-muted); margin-top:8px;">Not cooked yet — tap <strong>I Made This!</strong> after you cook it to keep a family cooking log.</div>`
      }
    </div>
  `;
}

function applyTheme() {
  let theme = state.settings.theme;
  if (!theme) {
    theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
  if (el.btnThemeToggle) el.btnThemeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#17130f" : "#b84a2d");
}

function parseIngredientLines(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.includes("|")) {
        const [amount, ...rest] = line.split("|");
        return { amount: amount.trim(), item: rest.join("|").trim() };
      }
      return { amount: "", item: line };
    });
}

// -------------------- Persistence & Remote Sync --------------------

function buildInitialRecipes(savedMap = {}, customRecipes = []) {
  const manifest = Array.isArray(window.JUNE_WILLIAMS_CARDS) ? window.JUNE_WILLIAMS_CARDS : [];
  const preloaded = window.PRELOADED_RECIPES || {};

  const baseCards = manifest.map((card) => {
    const seed = preloaded[card.id] || {};
    const saved = savedMap[card.id] || {};
    return {
      id: card.id,
      cardNumber: card.cardNumber,
      isCustom: false,
      author: saved.author || seed.author || card.author || "June Williams",
      images: card.images,
      title: saved.title || seed.title || `Recipe Card #${card.cardNumber}`,
      category: saved.category || seed.category || "Other",
      servings: saved.servings ?? seed.servings ?? "",
      prep_time: saved.prep_time ?? seed.prep_time ?? "",
      cook_time: saved.cook_time ?? seed.cook_time ?? "",
      ingredients: saved.ingredients || seed.ingredients || [],
      instructions: saved.instructions || seed.instructions || [],
      handwritten_notes: saved.handwritten_notes ?? seed.handwritten_notes ?? "",
      tags: saved.tags || seed.tags || [],
      transcribed: Boolean(saved.transcribed ?? seed.transcribed ?? false),
      favorite: Boolean(saved.favorite ?? false),
      rating: Number(saved.rating || 0),
      cookedLog: Array.isArray(saved.cookedLog) ? saved.cookedLog : [],
      addedAt: saved.addedAt || card.cardNumber,
    };
  });

  // Deduplicate custom recipes by id
  const seenCustom = new Set();
  const dedupedCustom = [];
  for (const c of customRecipes) {
    if (c && c.id && !seenCustom.has(c.id)) {
      seenCustom.add(c.id);
      dedupedCustom.push(c);
    }
  }

  return [...dedupedCustom, ...baseCards];
}

async function loadState() {
  try {
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    if (rawSettings) Object.assign(state.settings, JSON.parse(rawSettings));
  } catch (_) {}

  let remoteData = null;
  let localData = null;

  if (location.protocol.startsWith("http")) {
    // 1. Check local PowerShell server API
    try {
      const res = await fetch("/api/data", { cache: "no-store" });
      if (res.ok) {
        state.serverMode = true;
        remoteData = await res.json();
      }
    } catch (_) {
      state.serverMode = false;
    }

    // 2. If hosted on GitHub Pages / static web host, load recipes-data.json
    if (!state.serverMode) {
      state.hostedMode = true;
      try {
        const res = await fetch("./recipes-data.json", { cache: "no-store" });
        if (res.ok) {
          remoteData = await res.json();
        }
      } catch (_) {}
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) localData = JSON.parse(raw);
  } catch (_) {}

  // Merge remoteData (GitHub / folder) with localData (user's local edits/favorites)
  const mergedCards = Object.assign({}, remoteData?.cards || {}, localData?.cards || {});
  const mergedCustom = [
    ...(Array.isArray(localData?.customRecipes) ? localData.customRecipes : []),
    ...(Array.isArray(remoteData?.customRecipes) ? remoteData.customRecipes : []),
  ];

  state.recipes = buildInitialRecipes(mergedCards, mergedCustom);

  try {
    const rawGrocery = localStorage.getItem(GROCERY_KEY);
    if (rawGrocery) state.groceryItems = JSON.parse(rawGrocery);
  } catch (_) {}
  updateGroceryBadge();

  updateStorageIndicator();
  updateApiBanner();
}

function buildPersistPayload() {
  const cards = {};
  const customRecipes = [];

  for (const r of state.recipes) {
    if (r.isCustom) {
      customRecipes.push(r);
    } else {
      cards[r.id] = {
        author: r.author,
        title: r.title,
        category: r.category,
        servings: r.servings,
        prep_time: r.prep_time,
        cook_time: r.cook_time,
        ingredients: r.ingredients,
        instructions: r.instructions,
        handwritten_notes: r.handwritten_notes,
        tags: r.tags,
        transcribed: r.transcribed,
        favorite: r.favorite,
        rating: r.rating || 0,
        cookedLog: r.cookedLog || [],
        addedAt: r.addedAt,
      };
    }
  }

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    cards,
    customRecipes,
  };
}

async function saveState() {
  const payload = buildPersistPayload();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn("localStorage quota exceeded; relying on server/export.", e);
  }

  if (state.serverMode) {
    try {
      await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      console.warn("Could not save to local server:", e);
    }
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  updateApiBanner();
}

function updateStorageIndicator() {
  el.versionBadge.textContent = `v${APP_VERSION}`;
  if (state.serverMode) {
    el.storageStatus.textContent = "Local Folder Sync";
    el.storageStatus.className = "storage-pill";
  } else if (state.hostedMode) {
    el.storageStatus.textContent = "Web App · Auto-Update Ready";
    el.storageStatus.className = "storage-pill";
  } else {
    el.storageStatus.textContent = "Offline File Mode";
    el.storageStatus.className = "storage-pill local";
  }
}

function updateApiBanner() {
  el.apiBanner.style.display =
    state.settings.apiKey || state.settings.bannerDismissed ? "none" : "block";
}

// -------------------- Built-in Updater & PWA --------------------

function initPwaAndUpdater() {
  if (!location.protocol.startsWith("http")) return;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    el.btnInstallApp.style.display = "inline-flex";
  });

  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null;
    el.btnInstallApp.style.display = "none";
    showToast("Williams Family Recipes installed!");
  });

  // Silent background check on load
  checkForUpdates(true);
}

async function checkForUpdates(silent = false) {
  if (!location.protocol.startsWith("http")) {
    if (!silent) showToast("Open the hosted GitHub web app to check for live updates.");
    return;
  }

  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const remote = await res.json();
    const remoteStamp = `${remote.version || "1.0.0"}@${remote.updatedAt || ""}`;
    const known = localStorage.getItem(VERSION_KEY);

    if (!known) {
      localStorage.setItem(VERSION_KEY, remoteStamp);
      if (!silent) showToast(`You're up to date (v${remote.version || APP_VERSION}, ${remote.recipeCount || state.recipes.length} recipes).`);
      return;
    }

    if (known !== remoteStamp) {
      el.updateBannerText.innerHTML = `<strong>Update Available (v${escapeHtml(remote.version || APP_VERSION)})!</strong> ${escapeHtml(remote.notes || "New family recipes or improvements are ready.")}`;
      el.updateBanner.style.display = "block";
      el.btnApplyUpdate.onclick = async () => {
        localStorage.setItem(VERSION_KEY, remoteStamp);
        if (navigator.serviceWorker?.controller) {
          navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHE" });
        }
        location.reload();
      };
      if (!silent) showToast("Update found! Click 'Update Now' in the banner.");
    } else if (!silent) {
      showToast(`Already up to date (v${remote.version || APP_VERSION}).`);
    }
  } catch (err) {
    if (!silent) showToast("Could not check for updates right now.");
  }
}

async function githubPutFile({ repo, branch, token, path, contentUtf8, message }) {
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${path}`;
  let sha = null;

  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
  });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  }

  // Encode UTF-8 safely to base64
  const bytes = new TextEncoder().encode(contentUtf8);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const contentBase64 = btoa(binary);

  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      content: contentBase64,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    const errJson = await putRes.json().catch(() => ({}));
    throw new Error(errJson.message || `GitHub HTTP ${putRes.status}`);
  }
}

async function publishToGitHub() {
  const repo = el.inputGithubRepo.value.trim();
  const branch = el.inputGithubBranch.value.trim() || "main";
  const token = el.inputGithubToken.value.trim();

  if (!repo || !token) {
    showToast("Enter your GitHub repo (owner/repo) and Personal Access Token first.");
    return;
  }

  state.settings.githubRepo = repo;
  state.settings.githubBranch = branch;
  state.settings.githubToken = token;
  saveSettings();

  el.btnPublishGithub.disabled = true;
  el.githubSyncStatus.textContent = "☁️ Publishing recipes to GitHub…";

  try {
    const payload = buildPersistPayload();
    const nowIso = new Date().toISOString();

    await githubPutFile({
      repo,
      branch,
      token,
      path: "recipes-data.json",
      contentUtf8: JSON.stringify(payload, null, 2),
      message: `Update Williams Family Recipes (${state.recipes.length} recipes)`,
    });

    const versionObj = {
      version: APP_VERSION,
      updatedAt: nowIso,
      recipeCount: state.recipes.length,
      notes: `Updated family recipes (${state.recipes.length} total recipes).`,
    };
    await githubPutFile({
      repo,
      branch,
      token,
      path: "version.json",
      contentUtf8: JSON.stringify(versionObj, null, 2),
      message: `Bump recipe catalog timestamp (${state.recipes.length} recipes)`,
    });

    localStorage.setItem(VERSION_KEY, `${versionObj.version}@${versionObj.updatedAt}`);
    el.githubSyncStatus.textContent = "✅ Published! Family members will automatically see the update.";
    showToast("Published to GitHub!");
  } catch (err) {
    el.githubSyncStatus.textContent = `❌ Publish failed: ${err.message}`;
  } finally {
    el.btnPublishGithub.disabled = false;
  }
}

// -------------------- Rendering: Filters, Sorting & Grouped Grid --------------------

function getFilteredRecipes() {
  const q = state.filters.search.trim().toLowerCase();
  const cat = state.filters.category;
  const author = state.filters.author;
  const status = state.filters.status;

  let list = state.recipes.filter((r) => {
    if (cat !== "All" && r.category !== cat) return false;
    if (author !== "all" && r.author !== author) return false;
    if (status === "transcribed" && !r.transcribed) return false;
    if (status === "untranscribed" && r.transcribed) return false;
    if (status === "favorites" && !r.favorite) return false;
    if (status === "cooked" && !(r.cookedLog || []).length) return false;
    if (status === "never-cooked" && (r.cookedLog || []).length) return false;

    if (q) {
      const hay = [
        r.title,
        r.author,
        r.category,
        r.cardNumber ? String(r.cardNumber) : "",
        r.handwritten_notes,
        ...(r.tags || []),
        ...(r.ingredients || []).map((i) => `${i.amount} ${i.item}`),
        ...(r.instructions || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!q.split(/\s+/).every((word) => hay.includes(word))) return false;
    }
    return true;
  });

  const sort = state.filters.sort;
  list = [...list].sort((a, b) => {
    if (sort === "type-grouped") {
      const catA = CATEGORIES.indexOf(a.category);
      const catB = CATEGORIES.indexOf(b.category);
      if (catA !== catB) return (catA === -1 ? 99 : catA) - (catB === -1 ? 99 : catB);
      return a.title.localeCompare(b.title);
    }
    if (sort === "author-grouped") {
      const cmp = (a.author || "").localeCompare(b.author || "");
      if (cmp !== 0) return cmp;
      return a.title.localeCompare(b.title);
    }
    if (sort === "card-asc") {
      return (a.cardNumber || 999999) - (b.cardNumber || 999999);
    }
    if (sort === "title-asc") {
      return a.title.localeCompare(b.title);
    }
    if (sort === "rating-desc") {
      const diff = (b.rating || 0) - (a.rating || 0);
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
    if (sort === "cooked-recent") {
      return lastCookedDate(b).localeCompare(lastCookedDate(a)) || a.title.localeCompare(b.title);
    }
    if (sort === "newest") {
      return (b.addedAt || 0) - (a.addedAt || 0);
    }
    return 0;
  });

  return list;
}

function renderAuthorFilter() {
  const counts = {};
  for (const r of state.recipes) {
    const a = r.author || "Family Collection";
    counts[a] = (counts[a] || 0) + 1;
  }
  const authors = Object.keys(counts).sort((a, b) => a.localeCompare(b));
  const current = state.filters.author;

  el.authorFilter.innerHTML =
    `<option value="all">From: Everyone (${authors.length})</option>` +
    authors
      .map(
        (a) =>
          `<option value="${escapeHtml(a)}" ${a === current ? "selected" : ""}>From: ${escapeHtml(a)} (${counts[a]})</option>`
      )
      .join("");

  el.authorSuggestions.innerHTML = authors
    .map((a) => `<option value="${escapeHtml(a)}"></option>`)
    .join("");
}

function renderCategoryPills() {
  const counts = {};
  for (const r of state.recipes) {
    counts[r.category] = (counts[r.category] || 0) + 1;
  }
  el.categoryPills.innerHTML = CATEGORIES.map((cat) => {
    const active = state.filters.category === cat ? "active" : "";
    const count = cat === "All" ? state.recipes.length : counts[cat] || 0;
    if (cat !== "All" && count === 0) return "";
    return `<button class="pill ${active}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} (${count})</button>`;
  }).join("");
}

function renderHeaderStats() {
  const total = state.recipes.length;
  const contributors = new Set(state.recipes.map((r) => r.author).filter(Boolean)).size;
  el.headerStats.textContent = `${total} Recipes · ${contributors} Contributor${contributors === 1 ? "" : "s"}`;
  const favs = state.recipes.filter((r) => r.favorite).length;
  el.progressSummary.textContent = favs ? `★ ${favs} favorite${favs === 1 ? "" : "s"}` : "Featuring June Williams's heirloom collection";
}

function renderCardHtml(r) {
  const fullImg = r.images?.[0] || "";
  const thumb = !r.isCustom && /^Scan_\d+_a\.jpg$/i.test(fullImg) ? `thumbs/${fullImg}` : fullImg;
  const sides = r.images?.length > 1 ? `<span class="badge badge-sides">Front + Back</span>` : "";
  const badge = r.isCustom
    ? `<span class="badge badge-transcribed">Family Added</span>`
    : r.transcribed
    ? `<span class="badge badge-transcribed">Card #${r.cardNumber}</span>`
    : `<span class="badge badge-pending">Scan #${r.cardNumber || "New"}</span>`;

  const previewText = r.transcribed
    ? (r.ingredients || [])
        .slice(0, 4)
        .map((i) => i.item)
        .join(" · ") || r.handwritten_notes || "Click to open recipe"
    : "Original handwritten scan — click to view or transcribe with Gemini.";

  return `
    <article class="recipe-card" data-id="${escapeHtml(r.id)}">
      <div class="card-thumb-wrap">
        ${
          thumb
            ? `<img class="card-thumb" src="${escapeHtml(thumb)}" alt="${escapeHtml(r.title)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${escapeHtml(fullImg)}'" />`
            : `<div style="width:100%;height:100%;display:grid;place-items:center;font-family:var(--font-serif);color:var(--ink-muted);padding:20px;text-align:center;background:linear-gradient(135deg,#f6ecdc,#ede0cb);">🍽️<br/>${escapeHtml(r.category)}</div>`
        }
        <div class="card-badges">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${badge}
            ${sides}
          </div>
          <button class="fav-btn ${r.favorite ? "active" : ""}" data-fav="${escapeHtml(r.id)}" title="Favorite">
            ${r.favorite ? "♥" : "♡"}
          </button>
        </div>
      </div>
      <div class="card-body">
        <div class="card-meta-row">
          <span class="card-author">From ${escapeHtml(r.author)}</span>
          <span>${r.rating ? `<span class="card-stars">${"★".repeat(r.rating)}</span> · ` : ""}${escapeHtml(r.category)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(r.title)}</h3>
        <p class="card-preview">${escapeHtml(previewText)}</p>
        <div class="card-footer">
          <div class="tag-row">
            ${(r.tags || [])
              .slice(0, 2)
              .map((t) => `<span class="tag">#${escapeHtml(t)}</span>`)
              .join("")}
          </div>
          <span style="font-size:0.78rem; color: var(--ink-muted);">${escapeHtml(r.servings || "")}</span>
        </div>
      </div>
    </article>
  `;
}

function renderGrid() {
  renderHeaderStats();
  renderAuthorFilter();
  renderCategoryPills();

  const list = getFilteredRecipes();
  el.resultsCount.textContent = `Showing ${list.length} of ${state.recipes.length} recipes`;

  if (list.length === 0) {
    el.recipeGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div style="font-size: 40px; margin-bottom: 10px;">🍽️</div>
        <h3>No matching recipes found</h3>
        <p>Try clearing your search or filters, or add a new family recipe.</p>
      </div>
    `;
    return;
  }

  const sort = state.filters.sort;
  if (sort === "type-grouped" || sort === "author-grouped") {
    const groups = new Map();
    for (const r of list) {
      const key = sort === "type-grouped" ? r.category || "Other" : `From ${r.author || "Family Collection"}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }

    let html = "";
    for (const [label, items] of groups.entries()) {
      html += `
        <div class="group-section-header">
          <h2>${escapeHtml(label)}</h2>
          <span class="group-section-count">${items.length} recipe${items.length === 1 ? "" : "s"}</span>
        </div>
      `;
      html += items.map(renderCardHtml).join("");
    }
    el.recipeGrid.innerHTML = html;
    return;
  }

  el.recipeGrid.innerHTML = list.map(renderCardHtml).join("");
}

// -------------------- Recipe Detail Modal --------------------

function getActiveRecipe() {
  return state.recipes.find((r) => r.id === state.activeRecipeId) || null;
}

function openRecipeDetail(id) {
  state.activeRecipeId = id;
  state.activeImageIdx = 0;
  state.imageRotation = 0;
  state.scaleFactor = 1;
  state.editMode = false;
  setCookMode(false);

  if (state.chefSession.recipeId !== id) {
    state.chefSession = { recipeId: id, interactionId: null, messages: [] };
  }

  try {
    history.replaceState(null, "", `#recipe=${encodeURIComponent(id)}`);
  } catch (_) {}

  renderDetailModal();
  el.detailModal.classList.add("open");
}

function closeRecipeDetail() {
  el.detailModal.classList.remove("open");
  state.editMode = false;
  setCookMode(false);
  try {
    if (location.hash.startsWith("#recipe=")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  } catch (_) {}
}

async function setCookMode(enabled) {
  state.cookMode = enabled;
  const modalBox = el.detailModal.querySelector(".modal");
  if (modalBox) modalBox.classList.toggle("cook-mode", enabled);
  if (el.btnDetailCookMode) {
    el.btnDetailCookMode.classList.toggle("btn-cook-active", enabled);
    el.btnDetailCookMode.textContent = enabled ? "🍳 Cook Mode ON" : "🍳 Cook Mode";
  }

  if (enabled && "wakeLock" in navigator) {
    try {
      state.wakeLock = await navigator.wakeLock.request("screen");
    } catch (_) {}
  } else if (!enabled && state.wakeLock) {
    try {
      await state.wakeLock.release();
    } catch (_) {}
    state.wakeLock = null;
  }
}

function extractTimerDurations(recipe) {
  const source = [recipe.cook_time || "", ...(recipe.instructions || [])].join(" ");
  const found = [];
  const seen = new Set();
  const re = /\b(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?)\b/gi;
  let m;
  while ((m = re.exec(source)) !== null) {
    const val = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    const secs = unit.startsWith("h") ? Math.round(val * 3600) : Math.round(val * 60);
    if (secs >= 30 && secs <= 28800 && !seen.has(secs)) {
      seen.add(secs);
      const label = unit.startsWith("h") ? `${val} hr` : `${val} min`;
      found.push({ label, secs });
    }
  }
  return found.slice(0, 5);
}

function formatTimerClock(totalSec) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function playTimerChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.2 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.2);
      osc.stop(ctx.currentTime + idx * 0.2 + 0.5);
    });
  } catch (_) {}
}

function startKitchenTimer(label, seconds) {
  clearInterval(state.timer.intervalId);
  state.timer = {
    label,
    remainingSec: seconds,
    running: true,
    intervalId: null,
  };
  el.timerLabel.textContent = label;
  el.timerCountdown.textContent = formatTimerClock(seconds);
  el.btnTimerToggle.textContent = "Pause";
  el.timerBar.style.display = "flex";

  state.timer.intervalId = setInterval(() => {
    if (!state.timer.running) return;
    state.timer.remainingSec--;
    el.timerCountdown.textContent = formatTimerClock(Math.max(0, state.timer.remainingSec));
    if (state.timer.remainingSec <= 0) {
      clearInterval(state.timer.intervalId);
      state.timer.running = false;
      el.btnTimerToggle.textContent = "Done!";
      playTimerChime();
      showToast(`⏱️ Timer finished: ${state.timer.label}!`);
    }
  }, 1000);
}

function saveGroceryList() {
  try {
    localStorage.setItem(GROCERY_KEY, JSON.stringify(state.groceryItems));
  } catch (_) {}
  updateGroceryBadge();
}

function updateGroceryBadge() {
  const unchecked = state.groceryItems.filter((i) => !i.checked).length;
  el.groceryCountBadge.textContent = String(unchecked);
  el.groceryCountBadge.style.display = unchecked > 0 ? "inline-block" : "none";
}

function renderGroceryModal() {
  if (state.groceryItems.length === 0) {
    el.groceryListContainer.innerHTML = `<p style="color:var(--ink-muted); text-align:center; padding:24px 0;">Your grocery list is empty. Open any recipe and click <strong>Add to Grocery List</strong>!</p>`;
    return;
  }
  el.groceryListContainer.innerHTML = `<ul class="grocery-list">${state.groceryItems
    .map(
      (item, idx) => `
      <li class="${item.checked ? "checked" : ""}">
        <label style="display:flex; align-items:center; gap:10px; cursor:pointer; flex:1;">
          <input type="checkbox" data-grocery-toggle="${idx}" ${item.checked ? "checked" : ""} />
          <span>${escapeHtml(item.text)}${item.from ? `<span class="grocery-from">(${escapeHtml(item.from)})</span>` : ""}</span>
        </label>
        <button class="btn btn-ghost btn-sm" data-grocery-del="${idx}" title="Remove">✕</button>
      </li>
    `
    )
    .join("")}</ul>`;

  el.groceryListContainer.querySelectorAll("[data-grocery-toggle]").forEach((cb) => {
    cb.onchange = () => {
      const idx = Number(cb.dataset.groceryToggle);
      if (state.groceryItems[idx]) {
        state.groceryItems[idx].checked = cb.checked;
        saveGroceryList();
        renderGroceryModal();
      }
    };
  });
  el.groceryListContainer.querySelectorAll("[data-grocery-del]").forEach((btn) => {
    btn.onclick = () => {
      state.groceryItems.splice(Number(btn.dataset.groceryDel), 1);
      saveGroceryList();
      renderGroceryModal();
    };
  });
}

async function shareActiveRecipe() {
  const r = getActiveRecipe();
  if (!r) return;
  const url = `${location.origin}${location.pathname}#recipe=${encodeURIComponent(r.id)}`;
  const shareText = `${r.title} (from ${r.author}) — Williams Family Recipes`;

  if (navigator.share) {
    try {
      await navigator.share({ title: r.title, text: shareText, url });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast("Recipe link copied to clipboard!");
  } catch (_) {
    prompt("Copy this recipe link:", url);
  }
}

function renderDetailModal() {
  const r = getActiveRecipe();
  if (!r) return;

  el.detailModalHeading.textContent = r.title;
  el.btnDetailTranscribe.style.display = r.images?.length ? "inline-flex" : "none";
  el.btnDetailTranscribe.innerHTML = r.transcribed ? "✨ Re-read with Gemini" : "✨ Transcribe with Gemini";
  el.btnDetailEdit.textContent = state.editMode ? "Cancel Edit" : "✏️ Edit";

  const images = r.images || [];
  const currentImg = images[state.activeImageIdx] || "";
  const sideLabel =
    images.length > 1
      ? state.activeImageIdx === 0
        ? "Front of Card"
        : state.activeImageIdx === 1
        ? "Back of Card"
        : `Photo ${state.activeImageIdx + 1}`
      : "Original Photo";

  const leftColumnHtml = `
    <div class="scan-viewer">
      <div class="scan-stage" id="scanStage" title="Click to zoom full-screen">
        ${
          currentImg
            ? `<img id="detailScanImg" src="${escapeHtml(currentImg)}" alt="${escapeHtml(r.title)}" style="transform: rotate(${state.imageRotation}deg);" />`
            : `<div style="color:#d6c7b2; padding:40px; text-align:center;">No photo attached<br/><small>Typed family recipe</small></div>`
        }
      </div>
      ${
        currentImg
          ? `<div class="scan-controls">
              <span style="font-size:0.82rem; font-weight:700; color: var(--ink-muted);">${escapeHtml(sideLabel)}</span>
              <div style="display:flex; gap:6px;">
                ${
                  images.length > 1
                    ? `<button class="btn btn-sm" id="btnFlipSide">🔄 Flip Card (${state.activeImageIdx + 1}/${images.length})</button>`
                    : ""
                }
                <button class="btn btn-sm" id="btnRotateImg">↻ Rotate</button>
                <button class="btn btn-sm" id="btnZoomImg">🔍 Zoom</button>
              </div>
            </div>`
          : ""
      }
      ${
        images.length > 1
          ? `<div class="scan-thumbs">
              ${images
                .map(
                  (src, idx) => `
                  <button class="scan-thumb-btn ${idx === state.activeImageIdx ? "active" : ""}" data-thumb-idx="${idx}">
                    <img src="${escapeHtml(src)}" alt="Side ${idx + 1}" />
                  </button>`
                )
                .join("")}
            </div>`
          : ""
      }
    </div>
  `;

  let rightColumnHtml = "";

  if (state.editMode) {
    const ingText = (r.ingredients || [])
      .map((i) => (i.amount ? `${i.amount} | ${i.item}` : i.item))
      .join("\n");
    const stepsText = (r.instructions || []).join("\n");

    rightColumnHtml = `
      <div>
        <div class="form-group">
          <label>Recipe Title</label>
          <input id="editTitle" class="form-control" value="${escapeHtml(r.title)}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Who is this recipe from?</label>
            <input id="editAuthor" class="form-control" list="authorSuggestions" value="${escapeHtml(r.author)}" />
          </div>
          <div class="form-group">
            <label>Recipe Type / Category</label>
            <select id="editCategory" class="form-control">
              ${CATEGORIES.filter((c) => c !== "All")
                .map((c) => `<option value="${escapeHtml(c)}" ${c === r.category ? "selected" : ""}>${escapeHtml(c)}</option>`)
                .join("")}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Servings</label>
            <input id="editServings" class="form-control" value="${escapeHtml(r.servings)}" />
          </div>
          <div class="form-group">
            <label>Cook / Prep Time</label>
            <input id="editCookTime" class="form-control" value="${escapeHtml(r.cook_time)}" />
          </div>
        </div>
        <div class="form-group">
          <label>Ingredients (one per line; optional <code>amount | ingredient</code>)</label>
          <textarea id="editIngredients" class="form-control" rows="7">${escapeHtml(ingText)}</textarea>
        </div>
        <div class="form-group">
          <label>Instructions (one step per line)</label>
          <textarea id="editInstructions" class="form-control" rows="7">${escapeHtml(stepsText)}</textarea>
        </div>
        <div class="form-group">
          <label>Handwritten Margin Notes / Family Memory</label>
          <textarea id="editNotes" class="form-control" rows="2">${escapeHtml(r.handwritten_notes)}</textarea>
        </div>
        <div class="form-group">
          <label>Tags (comma-separated)</label>
          <input id="editTags" class="form-control" value="${escapeHtml((r.tags || []).join(", "))}" />
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px;">
          ${r.isCustom ? `<button id="btnDeleteCustom" class="btn btn-sm" style="color:#b82d2d;">🗑️ Delete Recipe</button>` : `<span></span>`}
          <button id="btnSaveEdit" class="btn btn-primary">💾 Save Changes</button>
        </div>
      </div>
    `;
  } else {
    const scales = [
      { label: "½×", val: 0.5 },
      { label: "1×", val: 1 },
      { label: "2×", val: 2 },
      { label: "3×", val: 3 },
    ];

    rightColumnHtml = `
      <div>
        <div class="recipe-header-block">
          <div class="recipe-kicker">
            <span class="card-author">From ${escapeHtml(r.author)}</span>
            <span>·</span>
            <span>${escapeHtml(r.category)}</span>
            ${r.cardNumber ? `<span>· Card #${r.cardNumber}</span>` : ""}
          </div>
          <h2 class="recipe-title-lg">${escapeHtml(r.title)}</h2>
          <div class="recipe-facts">
            ${r.servings ? `<span>🍽️ ${escapeHtml(r.servings)}</span>` : ""}
            ${r.prep_time ? `<span>🔪 Prep: ${escapeHtml(r.prep_time)}</span>` : ""}
            ${r.cook_time ? `<span>🔥 Cook: ${escapeHtml(isMetric() ? convertTempsInText(r.cook_time) : r.cook_time)}</span>` : ""}
          </div>
        </div>

        <div class="scaler-bar no-print">
          <span style="font-size:0.85rem; font-weight:700;">Scale Servings:</span>
          <div class="scaler-buttons">
            ${scales
              .map(
                (s) =>
                  `<button class="scale-btn ${state.scaleFactor === s.val ? "active" : ""}" data-scale="${s.val}">${s.label}</button>`
              )
              .join("")}
          </div>
          <div class="unit-toggle">
            <button data-units="us" class="${isMetric() ? "" : "active"}">US</button>
            <button data-units="metric" class="${isMetric() ? "active" : ""}">Metric</button>
          </div>
        </div>

        <h3 class="section-heading">
          <span>Ingredients</span>
          <button id="btnAddToGrocery" class="btn btn-sm no-print">🛒 Add to Grocery List</button>
        </h3>
        <ul class="ingredient-list">
          ${(r.ingredients || [])
            .map((ing, idx) => {
              const scaled = displayAmount(ing.amount);
              return `
                <li data-ing-idx="${idx}">
                  <input type="checkbox" class="no-print" />
                  <span>
                    ${scaled ? `<span class="ing-amount">${escapeHtml(scaled)}</span> ` : ""}
                    ${escapeHtml(ing.item)}
                  </span>
                </li>
              `;
            })
            .join("")}
        </ul>

        <h3 class="section-heading">
          <span>Instructions</span>
          <span class="no-print" style="font-family:var(--font-sans); font-size:0.75rem; font-weight:500; color:var(--ink-muted);">Click a step to check it off</span>
        </h3>
        ${(() => {
          const timers = extractTimerDurations(r);
          if (!timers.length) return "";
          return `<div class="timer-chips no-print">${timers
            .map(
              (t) =>
                `<button class="timer-chip" data-start-timer="${t.secs}" data-timer-name="${escapeHtml(r.title)} (${t.label})">⏱️ Start ${escapeHtml(t.label)} timer</button>`
            )
            .join("")}</div>`;
        })()}
        <ol class="steps-list">
          ${(r.instructions || [])
            .map((step) => `<li class="step-item">${escapeHtml(isMetric() ? convertTempsInText(step) : step)}</li>`)
            .join("")}
        </ol>

        ${
          r.handwritten_notes
            ? `<div class="notes-box"><strong>Notes:</strong> ${escapeHtml(r.handwritten_notes)}</div>`
            : ""
        }

        ${
          r.tags && r.tags.length
            ? `<div class="tag-row" style="margin-bottom:14px;">${r.tags
                .map((t) => `<span class="tag">#${escapeHtml(t)}</span>`)
                .join("")}</div>`
            : ""
        }

        ${renderCookLogHtml(r)}

        <div class="chef-panel no-print">
          <div class="chef-header">
            <h3>👨‍🍳 Ask Chef Gemini</h3>
            <span style="font-size:0.75rem; color:var(--ink-muted);">Powered by ${escapeHtml(state.settings.model)}</span>
          </div>
          <div class="chef-chips">
            <button class="chef-chip" data-chef-q="What are good ingredient substitutions if I'm missing something?">Substitutions</button>
            <button class="chef-chip" data-chef-q="What side dishes or drinks pair best with this recipe?">Pairing ideas</button>
            <button class="chef-chip" data-chef-q="Can I make this ahead of time or freeze leftovers?">Make-ahead tips</button>
            <button class="chef-chip" data-chef-q="Explain any vintage measurements or techniques in this recipe.">Vintage tips</button>
          </div>
          <div id="chefMessages" class="chef-messages">
            ${state.chefSession.messages
              .map((m) => `<div class="chef-msg ${m.role}">${escapeHtml(m.text)}</div>`)
              .join("")}
          </div>
          <div class="chef-input-row">
            <input id="chefInput" type="text" placeholder="Ask about substitutions, scaling, wine pairings..." />
            <button id="btnChefSend" class="btn btn-sage btn-sm">Ask</button>
          </div>
        </div>
      </div>
    `;
  }

  el.detailModalBody.innerHTML = `<div class="recipe-spread">${leftColumnHtml}${rightColumnHtml}</div>`;
  wireDetailEvents();
}

function wireDetailEvents() {
  const r = getActiveRecipe();
  if (!r) return;

  const btnFlip = document.getElementById("btnFlipSide");
  if (btnFlip) {
    btnFlip.onclick = () => {
      state.activeImageIdx = (state.activeImageIdx + 1) % r.images.length;
      state.imageRotation = 0;
      renderDetailModal();
    };
  }

  const btnRotate = document.getElementById("btnRotateImg");
  if (btnRotate) {
    btnRotate.onclick = () => {
      state.imageRotation = (state.imageRotation + 90) % 360;
      const img = document.getElementById("detailScanImg");
      if (img) img.style.transform = `rotate(${state.imageRotation}deg)`;
    };
  }

  const openZoom = () => {
    const src = r.images?.[state.activeImageIdx];
    if (!src) return;
    el.lightboxImg.src = src;
    el.lightbox.classList.add("open");
  };
  const scanStage = document.getElementById("scanStage");
  if (scanStage) scanStage.onclick = openZoom;
  const btnZoom = document.getElementById("btnZoomImg");
  if (btnZoom) btnZoom.onclick = openZoom;

  el.detailModalBody.querySelectorAll("[data-thumb-idx]").forEach((btn) => {
    btn.onclick = () => {
      state.activeImageIdx = Number(btn.dataset.thumbIdx);
      state.imageRotation = 0;
      renderDetailModal();
    };
  });

  el.detailModalBody.querySelectorAll("[data-scale]").forEach((btn) => {
    btn.onclick = () => {
      state.scaleFactor = Number(btn.dataset.scale);
      renderDetailModal();
    };
  });

  el.detailModalBody.querySelectorAll(".ingredient-list input[type='checkbox']").forEach((cb) => {
    cb.onchange = () => cb.closest("li").classList.toggle("checked", cb.checked);
  });

  el.detailModalBody.querySelectorAll(".step-item").forEach((li) => {
    li.onclick = () => li.classList.toggle("done");
  });

  el.detailModalBody.querySelectorAll("[data-units]").forEach((btn) => {
    btn.onclick = () => {
      state.settings.units = btn.dataset.units;
      saveSettings();
      renderDetailModal();
    };
  });

  el.detailModalBody.querySelectorAll("[data-rate]").forEach((btn) => {
    btn.onclick = async () => {
      const n = Number(btn.dataset.rate);
      r.rating = r.rating === n ? 0 : n;
      await saveState();
      renderGrid();
      renderDetailModal();
    };
  });

  const btnMadeThis = document.getElementById("btnMadeThis");
  if (btnMadeThis) {
    btnMadeThis.onclick = async () => {
      const by = prompt("Who cooked it?", state.settings.cookName || "");
      if (by === null) return;
      const note = prompt("Any notes for next time? (optional)", "") || "";
      state.settings.cookName = by.trim();
      saveSettings();
      r.cookedLog = [
        ...(r.cookedLog || []),
        { date: new Date().toISOString(), by: by.trim() || "Family", note: note.trim() },
      ];
      await saveState();
      renderGrid();
      renderDetailModal();
      showToast(`Logged! "${r.title}" made ${r.cookedLog.length} time${r.cookedLog.length === 1 ? "" : "s"}.`);
    };
  }

  const btnAddGrocery = document.getElementById("btnAddToGrocery");
  if (btnAddGrocery) {
    btnAddGrocery.onclick = () => {
      const ings = r.ingredients || [];
      if (!ings.length) {
        showToast("No ingredients listed on this card.");
        return;
      }
      let added = 0;
      ings.forEach((ing, idx) => {
        const li = el.detailModalBody.querySelector(`[data-ing-idx="${idx}"]`);
        if (li && li.classList.contains("checked")) return;
        const scaled = displayAmount(ing.amount);
        const text = `${scaled ? scaled + " " : ""}${ing.item}`.trim();
        state.groceryItems.push({ text, from: r.title, checked: false });
        added++;
      });
      saveGroceryList();
      showToast(`Added ${added} ingredient${added === 1 ? "" : "s"} to Grocery List!`);
    };
  }

  el.detailModalBody.querySelectorAll("[data-start-timer]").forEach((btn) => {
    btn.onclick = () => {
      startKitchenTimer(btn.dataset.timerName, Number(btn.dataset.startTimer));
      showToast(`⏱️ Started ${btn.dataset.timerName}`);
    };
  });

  const btnSaveEdit = document.getElementById("btnSaveEdit");
  if (btnSaveEdit) {
    btnSaveEdit.onclick = async () => {
      r.title = document.getElementById("editTitle").value.trim() || r.title;
      r.author = document.getElementById("editAuthor").value.trim() || "June Williams";
      r.category = document.getElementById("editCategory").value;
      r.servings = document.getElementById("editServings").value.trim();
      r.cook_time = document.getElementById("editCookTime").value.trim();
      r.ingredients = parseIngredientLines(document.getElementById("editIngredients").value);
      r.instructions = document
        .getElementById("editInstructions")
        .value.split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      r.handwritten_notes = document.getElementById("editNotes").value.trim();
      r.tags = document
        .getElementById("editTags")
        .value.split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      r.transcribed = true;
      state.editMode = false;
      await saveState();
      renderGrid();
      renderDetailModal();
      showToast("Recipe saved!");
    };
  }

  const btnDeleteCustom = document.getElementById("btnDeleteCustom");
  if (btnDeleteCustom) {
    btnDeleteCustom.onclick = async () => {
      if (!confirm(`Delete "${r.title}" from Williams Family Recipes?`)) return;
      state.recipes = state.recipes.filter((item) => item.id !== r.id);
      await saveState();
      closeRecipeDetail();
      renderGrid();
      showToast("Recipe deleted.");
    };
  }

  // Chef Gemini chat
  const chefInput = document.getElementById("chefInput");
  const btnChefSend = document.getElementById("btnChefSend");
  const sendChefQuestion = async (q) => {
    const question = q.trim();
    if (!question) return;
    if (!state.settings.apiKey) {
      openSettingsModal();
      showToast("Add your Gemini API key in Settings to chat with Chef Gemini.");
      return;
    }

    state.chefSession.messages.push({ role: "user", text: question });
    state.chefSession.messages.push({ role: "assistant", text: "Thinking…" });
    if (chefInput) chefInput.value = "";
    renderChefMessages();

    try {
      const res = await window.GeminiRecipeAPI.askChefGemini({
        apiKey: state.settings.apiKey,
        model: state.settings.model,
        recipe: r,
        question,
        previousInteractionId: state.chefSession.interactionId,
      });
      state.chefSession.interactionId = res.id;
      state.chefSession.messages[state.chefSession.messages.length - 1] = {
        role: "assistant",
        text: res.text || "I didn't catch that — could you ask again?",
      };
    } catch (err) {
      state.chefSession.messages[state.chefSession.messages.length - 1] = {
        role: "assistant",
        text: `Error: ${err.message}`,
      };
    }
    renderChefMessages();
  };

  if (btnChefSend && chefInput) {
    btnChefSend.onclick = () => sendChefQuestion(chefInput.value);
    chefInput.onkeydown = (e) => {
      if (e.key === "Enter") sendChefQuestion(chefInput.value);
    };
  }

  el.detailModalBody.querySelectorAll("[data-chef-q]").forEach((chip) => {
    chip.onclick = () => sendChefQuestion(chip.dataset.chefQ);
  });
}

function renderChefMessages() {
  const box = document.getElementById("chefMessages");
  if (!box) return;
  box.innerHTML = state.chefSession.messages
    .map((m) => `<div class="chef-msg ${m.role}">${escapeHtml(m.text)}</div>`)
    .join("");
  box.scrollTop = box.scrollHeight;
}

async function transcribeSingleRecipe(id) {
  const r = state.recipes.find((item) => item.id === id);
  if (!r || !r.images?.length) return;
  if (!state.settings.apiKey) {
    openSettingsModal();
    showToast("Add your Gemini API key to re-read recipe photos.");
    return;
  }

  const origLabel = el.btnDetailTranscribe.innerHTML;
  el.btnDetailTranscribe.disabled = true;
  el.btnDetailTranscribe.innerHTML = `<span class="spinner"></span> Reading card…`;

  try {
    const parsed = await window.GeminiRecipeAPI.transcribeRecipePhotos({
      apiKey: state.settings.apiKey,
      model: state.settings.model,
      imageSources: r.images,
      authorHint: r.author || "June Williams",
    });

    Object.assign(r, {
      title: parsed.title || r.title,
      category: parsed.category || "Other",
      servings: parsed.servings || "",
      prep_time: parsed.prep_time || "",
      cook_time: parsed.cook_time || "",
      ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
      instructions: Array.isArray(parsed.instructions) ? parsed.instructions : [],
      handwritten_notes: parsed.handwritten_notes || "",
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      transcribed: true,
    });

    await saveState();
    renderGrid();
    if (state.activeRecipeId === id) renderDetailModal();
    showToast(`Updated "${r.title}"!`);
  } catch (err) {
    alert(`Transcription failed:\n${err.message}`);
  } finally {
    el.btnDetailTranscribe.disabled = false;
    el.btnDetailTranscribe.innerHTML = origLabel;
  }
}

// -------------------- Add Recipe Modal (Photo & Manual) --------------------

function setAddTab(tab) {
  state.addTab = tab;
  el.tabBtnPhoto.classList.toggle("active", tab === "photo");
  el.tabBtnManual.classList.toggle("active", tab === "manual");
  el.addTabPhoto.style.display = tab === "photo" ? "block" : "none";
  el.addTabManual.style.display = tab === "manual" ? "block" : "none";
  el.addFooterPhoto.style.display = tab === "photo" ? "flex" : "none";
  el.addFooterManual.style.display = tab === "manual" ? "flex" : "none";
}

function openAddModal() {
  state.pendingUploads = [];
  el.uploadPreviewGrid.innerHTML = "";
  el.newRecipeTitle.value = "";
  el.newRecipeCategory.value = "";
  el.addExtractStatus.textContent = "";
  el.photoFileInput.value = "";
  if (el.cameraFileInput) el.cameraFileInput.value = "";

  el.manualTitle.value = "";
  el.manualAuthor.value = "";
  el.manualServings.value = "";
  el.manualCookTime.value = "";
  el.manualIngredients.value = "";
  el.manualInstructions.value = "";
  el.manualNotes.value = "";

  setAddTab("photo");
  el.addModal.classList.add("open");
}

function closeAddModal() {
  el.addModal.classList.remove("open");
}

async function handleSelectedFiles(fileList) {
  const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
  for (const file of files) {
    const opt = await window.GeminiRecipeAPI.blobToOptimizedBase64(file, 1600, 0.86);
    state.pendingUploads.push({
      file,
      name: file.name,
      dataUrl: opt.dataUrl,
      base64: opt.base64,
      mimeType: opt.mimeType,
    });
  }
  renderUploadPreviews();
}

function renderUploadPreviews() {
  el.uploadPreviewGrid.innerHTML = state.pendingUploads
    .map(
      (item, idx) => `
      <div class="upload-preview-item">
        <img src="${item.dataUrl}" alt="${escapeHtml(item.name)}" />
        <button class="upload-preview-remove" data-remove-upload="${idx}" title="Remove">✕</button>
      </div>
    `
    )
    .join("");

  el.uploadPreviewGrid.querySelectorAll("[data-remove-upload]").forEach((btn) => {
    btn.onclick = () => {
      state.pendingUploads.splice(Number(btn.dataset.removeUpload), 1);
      renderUploadPreviews();
    };
  });
}

async function persistUploadedImages(uploads) {
  const storedPaths = [];
  for (let i = 0; i < uploads.length; i++) {
    const u = uploads[i];
    if (state.serverMode) {
      try {
        const res = await fetch("/api/upload-photo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: u.name || `recipe_${Date.now()}_${i}.jpg`,
            dataBase64: u.base64,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.path) {
            storedPaths.push(json.path);
            continue;
          }
        }
      } catch (_) {}
    }
    storedPaths.push(u.dataUrl);
  }
  return storedPaths;
}

async function addNewRecipeFromPhotos(mode) {
  // mode: "gemini" | "free-ocr" | "manual"
  if (state.pendingUploads.length === 0) {
    showToast("Please select or take at least one recipe photo first.");
    return;
  }
  if (mode === "gemini" && !state.settings.apiKey) {
    closeAddModal();
    openSettingsModal();
    showToast("Add your Gemini API key — or use 'Free Scan (No Key)' instead!");
    return;
  }

  const author = el.newRecipeAuthor.value.trim() || "Williams Family";
  const manualTitle = el.newRecipeTitle.value.trim();
  const manualCategory = el.newRecipeCategory.value;

  el.btnAddExtractGemini.disabled = true;
  el.btnAddFreeOcr.disabled = true;
  el.btnAddSaveManualPhoto.disabled = true;

  try {
    let extracted = null;
    if (mode === "gemini") {
      el.addExtractStatus.textContent = "✨ Gemini is reading your recipe photo(s)…";
      extracted = await window.GeminiRecipeAPI.transcribeRecipePhotos({
        apiKey: state.settings.apiKey,
        model: state.settings.model,
        imageSources: state.pendingUploads.map((u) => u.dataUrl),
        authorHint: author,
      });
    } else if (mode === "free-ocr") {
      el.addExtractStatus.textContent = "🆓 Loading free in-browser OCR (no API key)…";
      extracted = await window.FreeRecipeOCR.freeOcrRecipePhotos({
        imageSources: state.pendingUploads.map((u) => u.dataUrl),
        onProgress: (msg) => {
          el.addExtractStatus.textContent = `🆓 ${msg}`;
        },
      });
    }

    el.addExtractStatus.textContent = "Saving photo(s) to recipe book…";
    const savedImages = await persistUploadedImages(state.pendingUploads);

    const newRecipe = {
      id: `custom-${Date.now()}`,
      cardNumber: null,
      isCustom: true,
      author,
      images: savedImages,
      title: manualTitle || extracted?.title || "Untitled Family Recipe",
      category: manualCategory || extracted?.category || "Other",
      servings: extracted?.servings || "",
      prep_time: extracted?.prep_time || "",
      cook_time: extracted?.cook_time || "",
      ingredients: extracted?.ingredients || [],
      instructions: extracted?.instructions || [],
      handwritten_notes: extracted?.handwritten_notes || "",
      tags: extracted?.tags || [],
      transcribed: Boolean(extracted),
      favorite: false,
      addedAt: Date.now(),
    };

    state.recipes.unshift(newRecipe);
    await saveState();
    closeAddModal();
    renderGrid();
    openRecipeDetail(newRecipe.id);
    if (mode === "free-ocr") {
      showToast(`Free OCR scanned "${newRecipe.title}" — click Edit if any text needs touch-up!`);
    } else {
      showToast(`Added "${newRecipe.title}" from ${author}!`);
    }
  } catch (err) {
    el.addExtractStatus.textContent = "";
    alert(`Could not add recipe:\n${err.message}`);
  } finally {
    el.btnAddExtractGemini.disabled = false;
    el.btnAddFreeOcr.disabled = false;
    el.btnAddSaveManualPhoto.disabled = false;
  }
}

async function addManualTypedRecipe() {
  const title = el.manualTitle.value.trim();
  if (!title) {
    showToast("Please enter a recipe title.");
    el.manualTitle.focus();
    return;
  }
  const author = el.manualAuthor.value.trim() || "Williams Family";
  const newRecipe = {
    id: `custom-${Date.now()}`,
    cardNumber: null,
    isCustom: true,
    author,
    images: [],
    title,
    category: el.manualCategory.value || "Other",
    servings: el.manualServings.value.trim(),
    prep_time: "",
    cook_time: el.manualCookTime.value.trim(),
    ingredients: parseIngredientLines(el.manualIngredients.value),
    instructions: el.manualInstructions.value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
    handwritten_notes: el.manualNotes.value.trim(),
    tags: [],
    transcribed: true,
    favorite: false,
    addedAt: Date.now(),
  };

  state.recipes.unshift(newRecipe);
  await saveState();
  closeAddModal();
  renderGrid();
  openRecipeDetail(newRecipe.id);
  showToast(`Added "${newRecipe.title}" from ${author}!`);
}

// -------------------- Settings & Backup --------------------

function openSettingsModal() {
  el.inputApiKey.value = state.settings.apiKey || "";
  el.selectModel.value = state.settings.model || window.GeminiRecipeAPI.DEFAULT_MODEL;
  el.inputGithubRepo.value = state.settings.githubRepo || "";
  el.inputGithubBranch.value = state.settings.githubBranch || "main";
  el.inputGithubToken.value = state.settings.githubToken || "";
  el.githubSyncStatus.textContent = "";
  el.settingsModal.classList.add("open");
}

function closeSettingsModal() {
  el.settingsModal.classList.remove("open");
}

function exportBackupJson() {
  const data = JSON.stringify(buildPersistPayload(), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `williams-family-recipes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported Williams Family Recipes backup!");
}

async function importBackupJson(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    state.recipes = buildInitialRecipes(parsed.cards || {}, parsed.customRecipes || []);
    await saveState();
    renderGrid();
    showToast("Imported recipe book backup!");
  } catch (err) {
    alert(`Invalid backup file: ${err.message}`);
  }
}

// -------------------- Global Event Wiring --------------------

function initEvents() {
  el.searchInput.addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    renderGrid();
  });

  el.authorFilter.addEventListener("change", (e) => {
    state.filters.author = e.target.value;
    renderGrid();
  });

  el.statusFilter.addEventListener("change", (e) => {
    state.filters.status = e.target.value;
    renderGrid();
  });

  el.sortSelect.addEventListener("change", (e) => {
    state.filters.sort = e.target.value;
    renderGrid();
  });

  el.categoryPills.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    state.filters.category = btn.dataset.cat;
    renderGrid();
  });

  el.recipeGrid.addEventListener("click", async (e) => {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.stopPropagation();
      const r = state.recipes.find((x) => x.id === favBtn.dataset.fav);
      if (r) {
        r.favorite = !r.favorite;
        await saveState();
        renderGrid();
      }
      return;
    }

    const card = e.target.closest(".recipe-card");
    if (card) openRecipeDetail(card.dataset.id);
  });

  // Header actions
  el.btnInstallApp.onclick = async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    el.btnInstallApp.style.display = "none";
  };

  el.btnCheckUpdates.onclick = () => checkForUpdates(false);
  el.btnSettingsCheckUpdate.onclick = () => checkForUpdates(false);
  el.btnPublishGithub.onclick = publishToGitHub;

  el.btnBannerSetup.onclick = openSettingsModal;
  el.btnBannerDismiss.onclick = () => {
    state.settings.bannerDismissed = true;
    saveSettings();
  };

  // Detail modal
  el.btnDetailClose.onclick = closeRecipeDetail;
  el.detailModal.onclick = (e) => {
    if (e.target === el.detailModal) closeRecipeDetail();
  };
  el.btnDetailCookMode.onclick = () => setCookMode(!state.cookMode);
  el.btnDetailShare.onclick = shareActiveRecipe;
  el.btnDetailTranscribe.onclick = () => transcribeSingleRecipe(state.activeRecipeId);
  el.btnDetailEdit.onclick = () => {
    state.editMode = !state.editMode;
    renderDetailModal();
  };
  el.btnDetailPrint.onclick = () => window.print();

  // Surprise Me
  el.btnThemeToggle.onclick = () => {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    state.settings.theme = current === "dark" ? "light" : "dark";
    saveSettings();
    applyTheme();
  };

  el.btnSurpriseMe.onclick = () => {
    const list = getFilteredRecipes();
    if (!list.length) {
      showToast("No recipes in the current filter.");
      return;
    }
    const pick = list[Math.floor(Math.random() * list.length)];
    openRecipeDetail(pick.id);
    showToast(`🎲 How about "${pick.title}"?`);
  };

  // Grocery List modal
  el.btnGroceryList.onclick = () => {
    renderGroceryModal();
    el.groceryModal.classList.add("open");
  };
  el.btnGroceryClose.onclick = () => el.groceryModal.classList.remove("open");
  el.groceryModal.onclick = (e) => {
    if (e.target === el.groceryModal) el.groceryModal.classList.remove("open");
  };
  const addManualGrocery = () => {
    const text = el.groceryManualInput.value.trim();
    if (!text) return;
    state.groceryItems.unshift({ text, from: "", checked: false });
    el.groceryManualInput.value = "";
    saveGroceryList();
    renderGroceryModal();
  };
  el.btnGroceryAddManual.onclick = addManualGrocery;
  el.groceryManualInput.onkeydown = (e) => {
    if (e.key === "Enter") addManualGrocery();
  };
  el.btnGroceryClearChecked.onclick = () => {
    state.groceryItems = state.groceryItems.filter((i) => !i.checked);
    saveGroceryList();
    renderGroceryModal();
  };
  el.btnGroceryClearAll.onclick = () => {
    if (!state.groceryItems.length || !confirm("Clear your entire grocery list?")) return;
    state.groceryItems = [];
    saveGroceryList();
    renderGroceryModal();
  };
  el.btnGroceryCopy.onclick = async () => {
    const unchecked = state.groceryItems.filter((i) => !i.checked);
    const items = unchecked.length ? unchecked : state.groceryItems;
    if (!items.length) {
      showToast("Grocery list is empty.");
      return;
    }
    const text =
      "Williams Family Grocery List:\n" +
      items.map((i) => `• ${i.text}`).join("\n");
    if (navigator.share) {
      try {
        await navigator.share({ title: "Williams Family Grocery List", text });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("Grocery list copied!");
    } catch (_) {
      prompt("Copy grocery list:", text);
    }
  };

  // Floating Timer controls
  el.btnTimerToggle.onclick = () => {
    if (state.timer.remainingSec <= 0) {
      el.timerBar.style.display = "none";
      return;
    }
    state.timer.running = !state.timer.running;
    el.btnTimerToggle.textContent = state.timer.running ? "Pause" : "Resume";
  };
  el.btnTimerDismiss.onclick = () => {
    clearInterval(state.timer.intervalId);
    state.timer.running = false;
    el.timerBar.style.display = "none";
  };

  // Add Recipe modal
  el.btnAddRecipe.onclick = openAddModal;
  el.btnAddClose.onclick = closeAddModal;
  el.addModal.onclick = (e) => {
    if (e.target === el.addModal) closeAddModal();
  };
  el.tabBtnPhoto.onclick = () => setAddTab("photo");
  el.tabBtnManual.onclick = () => setAddTab("manual");

function stopCameraStream() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
  if (el.cameraVideo) {
    el.cameraVideo.srcObject = null;
  }
}

function updateCameraShotCount() {
  if (!el.cameraShotCount) return;
  const n = state.pendingUploads.length;
  el.cameraShotCount.textContent = `${n} photo${n === 1 ? "" : "s"} added`;
}

async function startCameraStream(facing = "environment") {
  stopCameraStream();
  state.cameraFacing = facing;
  const constraints = {
    audio: false,
    video: {
      facingMode: { ideal: facing },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
  };
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  state.cameraStream = stream;
  el.cameraVideo.srcObject = stream;
  await el.cameraVideo.play();
  if (el.cameraStatusBadge) {
    el.cameraStatusBadge.textContent = facing === "environment" ? "Rear Camera" : "Front Camera";
  }
}

async function openLiveCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    el.cameraFileInput.value = "";
    el.cameraFileInput.click();
    return;
  }

  updateCameraShotCount();
  el.cameraModal.classList.add("open");

  try {
    await startCameraStream("environment");
  } catch (err) {
    el.cameraModal.classList.remove("open");
    stopCameraStream();
    showToast("Camera permission blocked or unavailable — opening file picker.");
    el.cameraFileInput.value = "";
    el.cameraFileInput.click();
  }
}

function closeLiveCamera() {
  stopCameraStream();
  el.cameraModal.classList.remove("open");
}

async function captureCameraFrame() {
  const video = el.cameraVideo;
  if (!video || !video.videoWidth || !video.videoHeight) return;

  if (el.cameraFlash) {
    el.cameraFlash.classList.add("flash");
    setTimeout(() => el.cameraFlash.classList.remove("flash"), 160);
  }

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) return;

  const opt = await window.GeminiRecipeAPI.blobToOptimizedBase64(blob, 1600, 0.86);
  const idx = state.pendingUploads.length + 1;
  state.pendingUploads.push({
    file: null,
    name: `camera_recipe_${Date.now()}_${idx}.jpg`,
    dataUrl: opt.dataUrl,
    base64: opt.base64,
    mimeType: opt.mimeType,
  });
  renderUploadPreviews();
  updateCameraShotCount();
  showToast(`📸 Captured photo ${idx}! Snap another or tap Done.`);
}

  el.btnTakePhoto.onclick = openLiveCamera;
  el.btnCameraClose.onclick = closeLiveCamera;
  el.btnCameraDone.onclick = closeLiveCamera;
  el.btnCameraShutter.onclick = captureCameraFrame;
  el.btnCameraSwitch.onclick = async () => {
    const next = state.cameraFacing === "environment" ? "user" : "environment";
    try {
      await startCameraStream(next);
    } catch (_) {
      showToast("Could not switch camera on this device.");
    }
  };
  el.cameraModal.onclick = (e) => {
    if (e.target === el.cameraModal) closeLiveCamera();
  };
  el.btnChooseGallery.onclick = () => {
    el.photoFileInput.value = "";
    el.photoFileInput.click();
  };
  el.photoDropzone.onclick = () => {
    el.photoFileInput.value = "";
    el.photoFileInput.click();
  };
  el.cameraFileInput.onchange = (e) => handleSelectedFiles(e.target.files);
  el.photoFileInput.onchange = (e) => handleSelectedFiles(e.target.files);
  el.photoDropzone.ondragover = (e) => {
    e.preventDefault();
    el.photoDropzone.classList.add("dragover");
  };
  el.photoDropzone.ondragleave = () => el.photoDropzone.classList.remove("dragover");
  el.photoDropzone.ondrop = (e) => {
    e.preventDefault();
    el.photoDropzone.classList.remove("dragover");
    handleSelectedFiles(e.dataTransfer.files);
  };
  el.btnAddExtractGemini.onclick = () => addNewRecipeFromPhotos("gemini");
  el.btnAddFreeOcr.onclick = () => addNewRecipeFromPhotos("free-ocr");
  el.btnAddSaveManualPhoto.onclick = () => addNewRecipeFromPhotos("manual");
  el.btnAddSaveTyped.onclick = addManualTypedRecipe;

  // Settings modal
  el.btnSettings.onclick = openSettingsModal;
  el.btnSettingsClose.onclick = closeSettingsModal;
  el.settingsModal.onclick = (e) => {
    if (e.target === el.settingsModal) closeSettingsModal();
  };
  el.btnSettingsSave.onclick = () => {
    state.settings.apiKey = el.inputApiKey.value.trim();
    state.settings.model = el.selectModel.value;
    state.settings.githubRepo = el.inputGithubRepo.value.trim();
    state.settings.githubBranch = el.inputGithubBranch.value.trim() || "main";
    state.settings.githubToken = el.inputGithubToken.value.trim();
    saveSettings();
    closeSettingsModal();
    showToast("Settings saved!");
  };
  el.btnExportJson.onclick = exportBackupJson;
  el.importJsonInput.onchange = (e) => {
    if (e.target.files?.[0]) importBackupJson(e.target.files[0]);
  };

  // Lightbox
  el.lightbox.onclick = () => el.lightbox.classList.remove("open");

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (el.cameraModal.classList.contains("open")) {
        closeLiveCamera();
        return;
      }
      el.lightbox.classList.remove("open");
      closeRecipeDetail();
      closeAddModal();
      closeSettingsModal();
    }
  });
}

// -------------------- Boot --------------------

(async function boot() {
  initEvents();
  await loadState();
  applyTheme();
  renderGrid();
  initPwaAndUpdater();

  // Open deep-linked recipe if #recipe=<id> is in the URL
  if (location.hash.startsWith("#recipe=")) {
    const targetId = decodeURIComponent(location.hash.slice("#recipe=".length));
    if (state.recipes.some((r) => r.id === targetId)) {
      openRecipeDetail(targetId);
    }
  }
})();
