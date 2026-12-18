import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Audio TTS requires apiVersion: "v1beta" (SDK 3.0+ defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface SaudiVoicePreset {
  id: 'faisal' | 'noura' | 'salman';
  voice: string;
  label: string;
  description: string;
  style: string;
}

const SAUDI_VOICE_PRESETS: Record<SaudiVoicePreset['id'], SaudiVoicePreset> = {
  faisal: {
    id: 'faisal',
    voice: 'Charon',
    label: 'فيصل',
    description: 'صوت سعودي رجالي هادئ وواضح',
    style:
      'Warm, articulate, friendly native Saudi Arabic speaker with a natural Riyadh Najdi accent, calm quiz host tone, clear pronunciation, steady pace',
  },
  noura: {
    id: 'noura',
    voice: 'Kore',
    label: 'نورة',
    description: 'صوت سعودي نسائي دافئ ومشجع',
    style:
      'Warm, cheerful, encouraging native Saudi Arabic female speaker with a gentle Najdi and Hijazi Saudi accent, clear articulation, friendly quiz presenter tone',
  },
  salman: {
    id: 'salman',
    voice: 'Puck',
    label: 'سلمان',
    description: 'صوت سعودي حماسي للمسابقات',
    style:
      'Upbeat, energetic, welcoming native Saudi Arabic male game-show host with an authentic Saudi Gulf accent, lively and clear delivery',
  },
};

// Bounded in-memory LRU cache for instant replays without extra upstream calls.
const MAX_CACHE_ENTRIES = 80;
const ttsCache = new Map<string, Buffer>();

function getCachedAudio(key: string): Buffer | undefined {
  const existing = ttsCache.get(key);
  if (!existing) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, existing);
  return existing;
}

function setCachedAudio(key: string, buffer: Buffer): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, buffer);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function synthesizeSaudiSpeech(
  text: string,
  preset: SaudiVoicePreset,
): Promise<Buffer> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: preset.style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'ar-SA',
              voice: preset.voice,
            },
          ],
        },
        store: false,
      });

      const base64Audio = interaction.output_audio?.data;
      if (!base64Audio) {
        throw new Error('لم يتم إرجاع بيانات صوتية من الخدمة.');
      }
      return Buffer.from(base64Audio, 'base64');
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || (typeof status === 'number' && status >= 500);
      if (!retryable || attempt === 1) break;
      await sleep(450);
    }
  }
  throw lastError;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/tts/status', (_req: Request, res: Response) => {
    res.json({
      available: Boolean(process.env.GEMINI_API_KEY),
      voices: Object.values(SAUDI_VOICE_PRESETS).map((v) => ({
        id: v.id,
        label: v.label,
        description: v.description,
      })),
    });
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'خدمة الصوت السعودي غير مهيأة حالياً على الخادم.',
      });
      return;
    }

    const body = (req.body ?? {}) as { text?: unknown; voiceId?: unknown };
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'النص المطلوب قراءته فارغ.' });
      return;
    }
    if (rawText.length > 1200) {
      res.status(400).json({ error: 'النص أطول من الحد المسموح للقراءة الصوتية.' });
      return;
    }

    const requestedVoice = typeof body.voiceId === 'string' ? body.voiceId : 'faisal';
    const preset: SaudiVoicePreset =
      requestedVoice in SAUDI_VOICE_PRESETS
        ? SAUDI_VOICE_PRESETS[requestedVoice as SaudiVoicePreset['id']]
        : SAUDI_VOICE_PRESETS.faisal;

    const cacheKey = `${preset.id}:${rawText}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-TTS-Cache', 'HIT');
      res.send(cached);
      return;
    }

    try {
      const wavBuffer = await synthesizeSaudiSpeech(rawText, preset);
      setCachedAudio(cacheKey, wavBuffer);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('X-TTS-Cache', 'MISS');
      res.send(wavBuffer);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 429) {
        res.status(429).json({
          error: 'تم تجاوز حد طلبات الصوت مؤقتاً، حاول بعد لحظات.',
        });
        return;
      }
      if (status === 403 || status === 400) {
        res.status(502).json({
          error: 'تعذر توليد الصوت السعودي من الخدمة، تحقق من إعدادات المفتاح في الإعدادات.',
        });
        return;
      }
      res.status(500).json({
        error: 'حدث خطأ أثناء توليد الصوت السعودي. حاول مرة أخرى.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mizan Al-Aql server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
