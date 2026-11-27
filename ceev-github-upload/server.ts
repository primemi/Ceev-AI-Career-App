import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  extractGroundingSources,
  parseMarketTrendsText,
  validateMarketTrendsRole,
} from './src/utils/marketTrends.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatusCode(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const record = err as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.code === 'number') return record.code;
  }
  return 502;
}

function getFriendlyErrorMessage(err: unknown, status: number): string {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const upper = rawMessage.toUpperCase();

  if (status === 403 || upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID')) {
    return 'Gemini API authorization failed. Please check your GEMINI_API_KEY in Settings > Secrets.';
  }
  if (status === 429 || upper.includes('RESOURCE_EXHAUSTED')) {
    return 'Market Trends reached the current Gemini API quota limit. Wait a moment and try again, or select a billing-enabled API key in Settings > Secrets for higher quota.';
  }
  if (status === 404 || upper.includes('NOT_FOUND')) {
    return 'The configured Gemini model could not be reached. Please try again shortly.';
  }
  return 'Unable to fetch live hiring trends right now. Please try again.';
}

async function generateWithRetry<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const status = getErrorStatusCode(err);
      const isRetryable = status === 429 || status === 503 || status === 500;
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = 450 * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      if (req.path.startsWith('/api/')) {
        res.status(500).json({ error: 'Unexpected server error.' });
        return;
      }
      next(err);
    }
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/market-trends', async (req, res) => {
    const validation = validateMarketTrendsRole(req.body?.targetRole);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to load live search-grounded market trends.',
      });
      return;
    }

    const targetRole = validation.role;
    const currentYear = new Date().getFullYear();

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Research the latest ${currentYear} job market and hiring trends for "${targetRole}" roles using Google Search. Provide concise, factual insights grounded in recent industry reports, hiring analyses, and job market data.`,
          config: {
            systemInstruction: [
              'You are a concise labor market research analyst for a CV intelligence platform.',
              'Ground all observations in recent Google Search results and keep wording crisp, objective, and scannable.',
              'Respond using ONLY these exact uppercase section labels so the client can render structured cards:',
              'OVERVIEW: <2 concise sentences summarizing the current hiring landscape for the role>',
              'DEMAND_SIGNAL: <short 3-6 word hiring demand summary, e.g. Selective growth in senior roles>',
              'SALARY_OUTLOOK: <short 4-8 word compensation trend summary>',
              'HIRING_TRENDS:',
              '- <Short Trend Headline>: <1 crisp sentence with concrete market shift>',
              '- <Short Trend Headline>: <1 crisp sentence with concrete market shift>',
              '- <Short Trend Headline>: <1 crisp sentence with concrete market shift>',
              'TOP_SKILLS: <5 to 6 comma-separated high-demand skills appearing in recent postings>',
              'CV_RECOMMENDATION: <1 practical sentence advising how a candidate should tailor their CV right now>',
            ].join('\n'),
            tools: [{ googleSearch: {} }],
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        })
      );

      const text = response.text ?? '';
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const sources = extractGroundingSources(groundingMetadata?.groundingChunks, 6);
      const searchQueries = Array.isArray(groundingMetadata?.webSearchQueries)
        ? groundingMetadata.webSearchQueries
        : [];

      const report = parseMarketTrendsText(
        text,
        targetRole,
        sources,
        searchQueries,
        new Date().toISOString()
      );

      res.json(report);
    } catch (err) {
      const status = getErrorStatusCode(err);
      const message = getFriendlyErrorMessage(err, status);
      console.error('[api/market-trends] Gemini search grounding error:', status);
      res.status(status >= 400 && status < 600 ? status : 502).json({ error: message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ceev server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
