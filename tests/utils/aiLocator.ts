import { spawn } from 'child_process';
import path from 'path';

// ---------------------------------------------------------------------------
// Interfaces (matching Python script output format)
// ---------------------------------------------------------------------------

interface PythonDetection {
  label: string;
  confidence: number;
  bbox: [number, number, number, number]; // [xmin, ymin, xmax, ymax]
}

interface PythonError {
  error: string;
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const PYTHON_SCRIPT = path.resolve(__dirname, '../../ai_locator.py');
const PYTHON_CMD = process.env.PYTHON_CMD ?? '/home/baranek/playwright-yolo/.venv/bin/python';

// ---------------------------------------------------------------------------
// Runtime type guards
// ---------------------------------------------------------------------------

function isPythonDetection(value: unknown): value is PythonDetection {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.label === 'string' &&
    typeof obj.confidence === 'number' &&
    Array.isArray(obj.bbox) &&
    obj.bbox.length === 4 &&
    obj.bbox.every((v) => typeof v === 'number')
  );
}

function isPythonError(value: unknown): value is PythonError {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.error === 'string';
}

function parseDetections(json: unknown): PythonDetection[] {
  if (!Array.isArray(json)) return [];
  return json.filter(isPythonDetection);
}

// ---------------------------------------------------------------------------
// Spawn Python process
// ---------------------------------------------------------------------------

function runPythonDetector(screenshotPath: string): Promise<PythonDetection[]> {
  return new Promise((resolve, reject) => {
    const proc = spawn(PYTHON_CMD, [PYTHON_SCRIPT, screenshotPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Python process exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const json: unknown = JSON.parse(stdout.trim());

        if (isPythonError(json)) {
          reject(new Error(`Python script error: ${json.error}`));
          return;
        }

        const detections = parseDetections(json);
        resolve(detections);
      } catch (parseError) {
        reject(new Error(`Failed to parse Python output: ${stdout}`));
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to spawn Python process: ${err.message}`));
    });
  });
}

// ---------------------------------------------------------------------------
// Main exported function
// ---------------------------------------------------------------------------

/**
 * Run a local YOLO model via Python to detect UI elements and return the
 * center coordinates of the best-matching bounding box for `elementLabel`.
 *
 * Returns `null` when the element cannot be located (no match, low score, or
 * detection error) so that the caller can fall back gracefully.
 */
export async function findElementUsingML(
  screenshotPath: string,
  elementLabel: string,
): Promise<{ x: number; y: number } | null> {
  try {
    console.log(
      `[aiLocator] Running Python detector on screenshot: ${screenshotPath}`,
    );

    const detections = await runPythonDetector(screenshotPath);
    console.log(`[aiLocator] Got ${detections.length} detections`);
    console.log(`[aiLocator] Detections: ${JSON.stringify(detections, null, 2)}`);

    // Filter by label (case-insensitive, substring match in either direction)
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

    // Apply confidence threshold and pick the best box
    const minScore = parseFloat(process.env.AI_MIN_CONFIDENCE ?? '0.5') || 0.5;

    const aboveThreshold = labelMatches
      .filter((d) => d.confidence >= minScore)
      .sort((a, b) => b.confidence - a.confidence);

    if (aboveThreshold.length === 0) {
      console.log(
        `[aiLocator] All ${labelMatches.length} matching detections scored below ` +
          `threshold ${minScore}`,
      );
      return null;
    }

    const best = aboveThreshold[0];
    const [xmin, ymin, xmax, ymax] = best.bbox;

    const centerX = xmin + (xmax - xmin) / 2;
    const centerY = ymin + (ymax - ymin) / 2;

    console.log(
      `[aiLocator] Selected: label="${best.label}", confidence=${best.confidence.toFixed(3)}, ` +
        `bbox=[${xmin}, ${ymin}, ${xmax}, ${ymax}], ` +
        `center=(${centerX}, ${centerY})`,
    );

    return { x: centerX, y: centerY };
  } catch (error) {
    console.error('[aiLocator] Detection failed', error);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Dev / manual-test entrypoint
// ---------------------------------------------------------------------------

if (require.main === module) {
  const testScreenshot = process.argv[2];
  const testLabel = process.argv[3] ?? 'button';

  if (!testScreenshot) {
    console.error('Usage: ts-node aiLocator.ts <screenshot-path> [label]');
    process.exit(1);
  }

  findElementUsingML(testScreenshot, testLabel).then((result) => {
    console.log('[aiLocator] Result:', result);
  });
}
