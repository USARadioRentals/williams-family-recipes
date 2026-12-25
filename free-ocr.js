/**
 * Free, zero-API-key in-browser OCR using Tesseract.js (loaded on-demand from CDN)
 * + heuristic recipe parser for printed/typed recipe cards, cookbook pages, and screenshots.
 */

const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
let tesseractLoadPromise = null;

function ensureTesseractLoaded() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractLoadPromise) return tesseractLoadPromise;

  tesseractLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = TESSERACT_CDN;
    script.async = true;
    script.onload = () => {
      if (window.Tesseract) resolve(window.Tesseract);
      else reject(new Error("Tesseract OCR loaded but unavailable."));
    };
    script.onerror = () => {
      tesseractLoadPromise = null;
      reject(new Error("Could not load free OCR library. Check your internet connection."));
    };
    document.head.appendChild(script);
  });

  return tesseractLoadPromise;
}

const MEASUREMENT_RE =
  /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½⅓⅔¼¾⅛⅜⅝⅞]+)\s*(cups?|c\.?|tbsp\.?|tbs\.?|tablespoons?|tsp\.?|teaspoons?|oz\.?|ounces?|lbs?\.?|pounds?|#|g|kg|ml|l|pinch|dash|pkg\.?|packages?|cans?|cloves?|slices?|sticks?|stalks?|bunch|small|medium|med\.?|large|lg\.?|pts?\.?|qts?\.?)?\b/i;

function guessCategoryFromText(text) {
  const t = text.toLowerCase();
  if (/\b(cake|pie|cookie|brownie|fudge|pudding|candy|praline|cobbler|sundae|frosting|icing|chocolate|sugar|sweet)\b/.test(t)) {
    return "Dessert";
  }
  if (/\b(bread|loaf|muffin|biscuit|cornbread|corn bread|crust|pastry|roll|scone)\b/.test(t)) {
    return "Baking & Breads";
  }
  if (/\b(soup|stew|chowder|chili|salad|slaw|bouillabaisse)\b/.test(t)) {
    return "Soup & Salad";
  }
  if (/\b(dip|spread|appetizer|cheese ball|tidbit|wings|taquita|pat[eé])\b/.test(t)) {
    return "Appetizer";
  }
  if (/\b(sauce|dressing|marinade|gravy|hollandaise|bearnaise|glaze)\b/.test(t)) {
    return "Sauce & Dressing";
  }
  if (/\b(pancake|waffle|omelet|breakfast|french toast|bacon and eggs)\b/.test(t)) {
    return "Breakfast";
  }
  if (/\b(punch|cocktail|lemonade|smoothie|tea|coffee|drink)\b/.test(t)) {
    return "Beverage";
  }
  if (/\b(chicken|beef|pork|shrimp|fish|steak|veal|ham|turkey|brisket|lasagna|casserole|spaghetti|meatball|ribs|lamb)\b/.test(t)) {
    return "Main Dish";
  }
  if (/\b(rice|potato|vegetable|beans|corn|noodle)\b/.test(t)) {
    return "Side Dish";
  }
  return "Other";
}

function parseRawRecipeText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 1);

  if (lines.length === 0) {
    return {
      title: "Scanned Recipe",
      category: "Other",
      servings: "",
      prep_time: "",
      cook_time: "",
      ingredients: [],
      instructions: [],
      handwritten_notes: "OCR could not detect clear text. Click Edit to type or use Gemini AI for handwritten cursive.",
      tags: ["scanned"],
    };
  }

  // Title: first short non-measurement line
  let title = lines[0];
  let startIdx = 1;
  if (title.length > 70 || MEASUREMENT_RE.test(title)) {
    title = "Scanned Family Recipe";
    startIdx = 0;
  }

  // Extract servings & cook time hints
  const fullText = lines.join("\n");
  const servingsMatch = fullText.match(/(?:serves?|yield|makes?)\s*:?\s*([0-9\-–]+(?:\s+[a-z]+)?)/i);
  const servings = servingsMatch ? servingsMatch[0].trim() : "";

  const tempMatch = fullText.match(/\b(2\d\d|3\d\d|4\d\d|500)\s*°?\s*F\b/i);
  const timeMatch = fullText.match(/\b(\d+(?:\s*[-–to]+\s*\d+)?\s*(?:min(?:utes?)?|hrs?|hours?))\b/i);
  const cook_time = [timeMatch ? timeMatch[1] : "", tempMatch ? `at ${tempMatch[1]}°F` : ""]
    .filter(Boolean)
    .join(" ");

  const ingredients = [];
  const instructions = [];
  let mode = "auto"; // "ingredients" | "instructions" | "auto"

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i];
    if (/^ingredients?:?$/i.test(line)) {
      mode = "ingredients";
      continue;
    }
    if (/^(directions?|instructions?|method|preparation|steps?):?$/i.test(line)) {
      mode = "instructions";
      continue;
    }

    const cleaned = line.replace(/^[\-\*•·]\s*/, "");
    const m = cleaned.match(MEASUREMENT_RE);

    if (mode === "ingredients" || (mode === "auto" && m && cleaned.length < 95)) {
      if (m) {
        const amount = m[0].trim();
        const item = cleaned.slice(m[0].length).replace(/^[\s,\-]+/, "").trim() || cleaned;
        ingredients.push({ amount, item });
      } else {
        ingredients.push({ amount: "", item: cleaned });
      }
    } else {
      mode = "instructions";
      instructions.push(cleaned.replace(/^\d+[\.\)]\s*/, ""));
    }
  }

  // If everything fell into one bucket, keep it readable
  if (instructions.length === 0 && ingredients.length === 0) {
    instructions.push(fullText);
  }

  return {
    title,
    category: guessCategoryFromText(fullText),
    servings,
    prep_time: "",
    cook_time,
    ingredients,
    instructions,
    handwritten_notes:
      "Scanned with Free In-Browser OCR (no API key). Click Edit if any words need touch-up — for cursive handwriting, Gemini AI is even more accurate.",
    tags: ["free-ocr"],
  };
}

async function freeOcrRecipePhotos({ imageSources, onProgress }) {
  const Tesseract = await ensureTesseractLoaded();
  let combinedText = "";

  for (let i = 0; i < imageSources.length; i++) {
    const src = imageSources[i];
    const result = await Tesseract.recognize(src, "eng", {
      logger: (m) => {
        if (onProgress && m.status === "recognizing text") {
          const pct = Math.round((m.progress || 0) * 100);
          onProgress(`Free OCR scanning photo ${i + 1} of ${imageSources.length} (${pct}%)…`);
        } else if (onProgress && m.status) {
          onProgress(`Free OCR: ${m.status}…`);
        }
      },
    });
    const text = result?.data?.text || "";
    if (text.trim()) {
      combinedText += (combinedText ? "\n" : "") + text.trim();
    }
  }

  return parseRawRecipeText(combinedText);
}

window.FreeRecipeOCR = {
  freeOcrRecipePhotos,
};
