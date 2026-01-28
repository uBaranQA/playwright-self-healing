import { promises as fs } from 'fs';
import dotenv from 'dotenv';
dotenv.config();
// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

interface HFBox {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
}

interface HFDetection {
  score: number;
  label: string;
  box: HFBox;
}

// ---------------------------------------------------------------------------
// Environment configuration – validated at module initialization
// ---------------------------------------------------------------------------

const HF_API_TOKEN = process.env.HUGGINGFACE_API_TOKEN;
const HF_MODEL_ID = process.env.HUGGINGFACE_MODEL_ID;

if (!HF_API_TOKEN) {
  throw new Error(
    '[aiLocator] Missing required environment variable HUGGINGFACE_API_TOKEN. ' +
      'Set it to your Hugging Face API token before importing this module.',
  );
}

if (!HF_MODEL_ID) {
  throw new Error(
    '[aiLocator] Missing required environment variable HUGGINGFACE_MODEL_ID. ' +
      'Set it to an object-detection model ID (e.g. "facebook/detr-resnet-50").',
  );
}

// ---------------------------------------------------------------------------
// Runtime type guards
// ---------------------------------------------------------------------------

function isHFBox(value: unknown): value is HFBox {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.xmin === 'number' &&
    typeof obj.ymin === 'number' &&
    typeof obj.xmax === 'number' &&
    typeof obj.ymax === 'number'
  );
}

function isHFDetection(value: unknown): value is HFDetection {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.score === 'number' &&
    typeof obj.label === 'string' &&
    isHFBox(obj.box)
  );
}

function parseDetections(json: unknown): HFDetection[] {
  if (!Array.isArray(json)) return [];
  return json.filter(isHFDetection);
}

// ---------------------------------------------------------------------------
// Main exported function
// ---------------------------------------------------------------------------

/**
 * Send a screenshot to a Hugging Face object-detection model and return the
 * center coordinates of the best-matching bounding box for `elementLabel`.
 *
 * Returns `null` when the element cannot be located (no match, low score, or
 * API error) so that the caller can fall back gracefully.
 */
export async function findElementUsingML(
  screenshotPath: string,
  elementLabel: string,
): Promise<{ x: number; y: number } | null> {
  try {
    console.log(
      `[aiLocator] Sending request to model "${HF_MODEL_ID}" with screenshot: ${screenshotPath}`,
    );

    // 1. Load image bytes
    const imageBytes = await fs.readFile(screenshotPath);

    // 2. Call Hugging Face Inference API
    const response = await fetch(
      `https://router.huggingface.co/hf-inference/models/${HF_MODEL_ID}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${HF_API_TOKEN}`,
          'Content-Type': 'image/png',
        },
        body: imageBytes,
      },
    );

    if (!response.ok) {
      const text = await response.text();
      console.error(
        `[aiLocator] Hugging Face API returned ${response.status}: ${text}`,
      );
      return null;
    }

    // 3. Parse and validate response
    const json: unknown = await response.json();
    console.log('[aiLocator] Hugging Face response:', json);
    const detections = parseDetections(json);

    // 4. Filter by label (case-insensitive, substring match in either direction)
    const labelLower = elementLabel.toLowerCase();
    const labelMatches = detections.filter((d) => {
      const dLabelLower = d.label.toLowerCase();
      return dLabelLower.includes(labelLower) || labelLower.includes(dLabelLower);
    });

    if (labelMatches.length === 0) {
      console.log(
        `[aiLocator] No detections matched label "${elementLabel}" ` +
          `(${detections.length} total detections)`,
      );
      return null;
    }

    // 5. Apply score threshold and pick the best box
    const minScore = parseFloat(process.env.HF_MIN_SCORE ?? '0.5') || 0.5;

    const aboveThreshold = labelMatches
      .filter((d) => d.score >= minScore)
      .sort((a, b) => b.score - a.score);

    if (aboveThreshold.length === 0) {
      console.log(
        `[aiLocator] All ${labelMatches.length} matching detections scored below ` +
          `threshold ${minScore}`,
      );
      return null;
    }

    const best = aboveThreshold[0];
    const { box } = best;

    const centerX = box.xmin + (box.xmax - box.xmin) / 2;
    const centerY = box.ymin + (box.ymax - box.ymin) / 2;

    console.log(
      `[aiLocator] Selected: label="${best.label}", score=${best.score.toFixed(3)}, ` +
        `box=[${box.xmin}, ${box.ymin}, ${box.xmax}, ${box.ymax}], ` +
        `center=(${centerX}, ${centerY})`,
    );

    return { x: centerX, y: centerY };
  } catch (error) {
    console.error('[aiLocator] Hugging Face call failed', error);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Dev / manual-test entrypoint
// ---------------------------------------------------------------------------

if (require.main === module) {
  const testScreenshot = process.argv[2];
  const testLabel = process.argv[3] ?? 'Add to Cart';

  if (!testScreenshot) {
    console.error('Usage: ts-node aiLocator.ts <screenshot-path> [label]');
    process.exit(1);
  }

  findElementUsingML(testScreenshot, testLabel).then((result) => {
    console.log('[aiLocator] Result:', result);
  });
}
