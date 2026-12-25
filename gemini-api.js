/**
 * Gemini API integration for June Williams's Interactive Recipe Book
 * Uses the Gemini Interactions API (v1) with gemini-helium / gemini-4-neon.
 */

const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions";
const DEFAULT_MODEL = "gemini-helium";

const RECIPE_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "The recipe title as written on the card or photo. If none is written, infer a clear traditional title.",
    },
    category: {
      type: "string",
      enum: [
        "Main Dish",
        "Side Dish",
        "Soup & Salad",
        "Dessert",
        "Baking & Breads",
        "Appetizer",
        "Sauce & Dressing",
        "Breakfast",
        "Beverage",
        "Other",
      ],
      description: "Best fitting cookbook category.",
    },
    servings: {
      type: "string",
      description: "Yield or servings if mentioned (e.g. '4-6 servings', 'Makes 24 cookies'), or empty string.",
    },
    prep_time: {
      type: "string",
      description: "Estimated or stated prep time (e.g. '15 min'), or empty string.",
    },
    cook_time: {
      type: "string",
      description: "Stated baking/cooking time and temperature if present (e.g. '35 min at 350°F'), or empty string.",
    },
    ingredients: {
      type: "array",
      description: "List of ingredients extracted from the recipe. Expand vintage shorthand like '#' to 'lb', 'T' to 'Tbsp', 't' to 'tsp', 'C.' to 'cup', 'pkg' to 'package'.",
      items: {
        type: "object",
        properties: {
          amount: {
            type: "string",
            description: "Quantity and unit (e.g. '2 1/2 lb', '6 Tbsp', '3/4 cup', 'to taste'). Empty string if none.",
          },
          item: {
            type: "string",
            description: "Ingredient name and preparation (e.g. 'large fresh or frozen shrimp', 'butter, melted').",
          },
        },
        required: ["amount", "item"],
      },
    },
    instructions: {
      type: "array",
      description: "Ordered, clear step-by-step cooking instructions faithfully preserving the original recipe's wording and intent across front and back of the card.",
      items: { type: "string" },
    },
    handwritten_notes: {
      type: "string",
      description: "Any margin notes, tips, serving suggestions, or underlined cautions written on the card (e.g. 'good w/ rice', 'time shrimp carefully'). Empty string if none.",
    },
    tags: {
      type: "array",
      description: "3 to 6 short lowercase tags (e.g. 'seafood', 'vintage', 'quick', 'comfort-food', 'holiday').",
      items: { type: "string" },
    },
  },
  required: [
    "title",
    "category",
    "servings",
    "prep_time",
    "cook_time",
    "ingredients",
    "instructions",
    "handwritten_notes",
    "tags",
  ],
};

function extractInteractionText(interaction) {
  if (!interaction) return "";
  if (typeof interaction.output_text === "string" && interaction.output_text.length > 0) {
    return interaction.output_text;
  }
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  let collected = "";
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step.type === "model_output" && Array.isArray(step.content)) {
      const text = step.content
        .filter((part) => part.type === "text" && typeof part.text === "string")
        .map((part) => part.text)
        .join("");
      if (text) {
        collected = text + collected;
      }
    } else if (collected) {
      break;
    }
  }
  return collected;
}

/**
 * Downscales an image Blob/File via Canvas to keep handwriting crisp while
 * keeping payloads fast and reliable for the Gemini API.
 */
async function blobToOptimizedBase64(blob, maxDim = 1600, quality = 0.88) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      const base64 = dataUrl.split(",")[1];
      resolve({ base64, mimeType: "image/jpeg", dataUrl });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not load image for Gemini processing."));
    };
    img.src = url;
  });
}

/**
 * Fetches an image URL (e.g. Scan_1770_a.jpg) or reads a data URL / File and
 * converts it into an optimized base64 payload for Gemini.
 */
async function prepareImageForGemini(source) {
  if (source instanceof Blob) {
    return blobToOptimizedBase64(source);
  }
  if (typeof source === "string" && source.startsWith("data:")) {
    const res = await fetch(source);
    const blob = await res.blob();
    return blobToOptimizedBase64(blob);
  }
  // Relative or HTTP URL
  const res = await fetch(source);
  if (!res.ok) {
    throw new Error(
      `Could not load image "${source}" (HTTP ${res.status}). If you opened index.html directly via file://, launch Start-RecipeBook.bat so the browser can read your scanned cards.`
    );
  }
  const blob = await res.blob();
  return blobToOptimizedBase64(blob);
}

async function callGeminiInteractions(apiKey, payload) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error("Please enter your Gemini API key in Settings first.");
  }
  const response = await fetch(GEMINI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey.trim(),
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const msg =
      data?.error?.message ||
      data?.message ||
      `Gemini API returned HTTP ${response.status}`;
    throw new Error(msg);
  }
  return data;
}

/**
 * Transcribes 1 or more recipe card / cookbook photos into a structured recipe JSON object.
 */
async function transcribeRecipePhotos({
  apiKey,
  model = DEFAULT_MODEL,
  imageSources,
  authorHint = "June Williams",
}) {
  const preparedImages = [];
  for (const src of imageSources) {
    preparedImages.push(await prepareImageForGemini(src));
  }

  const input = [
    {
      type: "text",
      text:
        `You are an expert archivist and culinary editor transcribing treasured family recipe cards (many handwritten in vintage cursive by ${authorHint}, sometimes spanning a front card and a back card). ` +
        `Read every word carefully across ALL ${preparedImages.length} image(s) in order. ` +
        `Expand vintage kitchen shorthand clearly (e.g., '#' -> 'lb', 'T' or 'Tblsp' -> 'Tbsp', 't' -> 'tsp', 'C.' -> 'cup', 'med.' -> 'medium', 'w/' -> 'with', '+' -> 'and'). ` +
        `Preserve the authentic home-cooking voice, margin notes, and underlined warnings. ` +
        `If a recipe is written in paragraph form without a separate ingredient list, still extract all ingredients cleanly into the ingredients array while keeping complete step-by-step instructions.`,
    },
  ];

  preparedImages.forEach((img, idx) => {
    if (preparedImages.length > 1) {
      input.push({
        type: "text",
        text: idx === 0 ? "Image 1 (Front of card / Page 1):" : `Image ${idx + 1} (Back of card / Page ${idx + 1}):`,
      });
    }
    input.push({
      type: "image",
      data: img.base64,
      mime_type: img.mimeType,
    });
  });

  const interaction = await callGeminiInteractions(apiKey, {
    model,
    input,
    store: false,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: RECIPE_SCHEMA,
    },
  });

  const rawText = extractInteractionText(interaction);
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  try {
    return JSON.parse(rawText);
  } catch (e) {
    // Strip markdown fences if any
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    return JSON.parse(cleaned);
  }
}

/**
 * Multi-turn stateful Kitchen Assistant ("Ask Chef Gemini") using Interactions API.
 */
async function askChefGemini({
  apiKey,
  model = DEFAULT_MODEL,
  recipe,
  question,
  previousInteractionId = null,
}) {
  const systemInstruction =
    "You are Chef Gemini, a warm, knowledgeable kitchen assistant helping a family cook from their heirloom recipe book (including June Williams's vintage handwritten recipe cards). " +
    "Give practical, concise, friendly answers about substitutions, vintage cooking measurements, techniques, scaling, and pairings. Use short bullet points when helpful.";

  let inputText = question;
  if (!previousInteractionId && recipe) {
    const ingList = (recipe.ingredients || [])
      .map((i) => `- ${i.amount ? i.amount + " " : ""}${i.item}`)
      .join("\n");
    const stepList = (recipe.instructions || [])
      .map((s, idx) => `${idx + 1}. ${s}`)
      .join("\n");
    inputText =
      `Here is the recipe we are cooking right now:\n` +
      `Title: ${recipe.title}\n` +
      `Contributor: ${recipe.author || "June Williams"}\n` +
      `Servings: ${recipe.servings || "Unspecified"}\n` +
      `Ingredients:\n${ingList || "(Not yet transcribed)"}\n\n` +
      `Instructions:\n${stepList || "(Not yet transcribed)"}\n` +
      (recipe.handwritten_notes ? `\nHandwritten Notes: ${recipe.handwritten_notes}\n` : "") +
      `\nUser question: ${question}`;
  }

  const payload = {
    model,
    system_instruction: systemInstruction,
    input: inputText,
    store: true,
  };
  if (previousInteractionId) {
    payload.previous_interaction_id = previousInteractionId;
  }

  const interaction = await callGeminiInteractions(apiKey, payload);
  return {
    id: interaction.id,
    text: extractInteractionText(interaction),
  };
}

window.GeminiRecipeAPI = {
  DEFAULT_MODEL,
  transcribeRecipePhotos,
  askChefGemini,
  blobToOptimizedBase64,
};
