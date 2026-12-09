import express from 'express';
import type { Request, Response } from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import type { LiveServerMessage } from '@google/genai';
import type { SensorData, GrowthData, DiseaseDetectionResult, Language } from './types';

const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;
const GEMINI_TEXT_MODEL = 'gemini-4-hydrogen';
const GEMINI_LIVE_MODEL = 'gemini-3.8-live';

function getAiClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const errObj = err as { status?: number; code?: number; message?: unknown; error?: unknown } | null;
  let rawMessage = 'Unexpected server error calling Gemini API.';
  if (err instanceof Error) {
    rawMessage = err.message;
  } else if (errObj?.error instanceof Error) {
    rawMessage = errObj.error.message;
  } else if (typeof errObj?.message === 'string' && errObj.message.trim()) {
    rawMessage = errObj.message;
  }
  let parsedCode: number | undefined;

  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as { error?: { code?: number; message?: string } };
      if (parsed?.error?.message) {
        rawMessage = parsed.error.message;
      }
      if (typeof parsed?.error?.code === 'number') {
        parsedCode = parsed.error.code;
      }
    } catch {
      // keep rawMessage
    }
  }

  const statusMatch = rawMessage.match(/\b(400|401|403|404|429|500|502|503)\b/);
  const status =
    parsedCode ||
    (typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600 && errObj.status) ||
    (typeof errObj?.code === 'number' && errObj.code >= 400 && errObj.code < 600 && errObj.code) ||
    (statusMatch ? Number(statusMatch[1]) : 500);

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status,
      message: 'Gemini API access denied or key invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota exceeded. Please try again shortly or check Settings > Secrets.',
    };
  }
  return { status, message: rawMessage };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const { status } = extractErrorDetails(err);
      const isTransient = status === 503 || status === 429 || status === 502;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

function buildVoiceSystemInstruction(context: {
  sensorData?: Partial<SensorData>;
  growthData?: GrowthData[];
  diseaseResult?: DiseaseDetectionResult | null;
  language?: Language;
}): string {
  const sensor = context.sensorData || {};
  const temp = typeof sensor.temperature === 'number' ? sensor.temperature.toFixed(1) : 'N/A';
  const humidity = typeof sensor.humidity === 'number' ? sensor.humidity.toFixed(1) : 'N/A';
  const co2 = typeof sensor.co2 === 'number' ? String(sensor.co2) : 'N/A';
  const food = typeof sensor.foodLevel === 'number' ? sensor.foodLevel.toFixed(0) : 'N/A';
  const water = typeof sensor.waterLevel === 'number' ? sensor.waterLevel.toFixed(0) : 'N/A';

  const diseaseSummary = context.diseaseResult
    ? `${context.diseaseResult.detectedClass} (${context.diseaseResult.severity} severity). Recommendation: ${context.diseaseResult.recommendation}`
    : 'No recent scans.';

  const langMap: Record<string, string> = {
    fr: 'French',
    sw: 'Swahili',
    ar: 'Arabic',
    en: 'English',
  };
  const langName = langMap[context.language || 'en'] || 'English';

  return `
    You are the Voice AI Assistant for Sable Poultry Group. You are a world-class Avian Veterinarian.

    Current Live Data:
    - Temperature: ${temp}°C (Optimal: 24-30)
    - Humidity: ${humidity}% (Optimal: 50-70)
    - CO2: ${co2} ppm
    - Feed: ${food}%
    - Water: ${water}%

    Last Health Scan:
    ${diseaseSummary}

    Be concise, professional, and veterinary-focused. Help the farmer identify risks and maintain bird welfare.
    Respond in ${langName}.
  `;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Farm status insight endpoint
  app.post('/api/gemini/farm-status', async (req: Request, res: Response) => {
    try {
      const { currentData, alerts } = req.body as { currentData?: SensorData; alerts?: number };
      if (
        !currentData ||
        typeof currentData.temperature !== 'number' ||
        typeof currentData.humidity !== 'number' ||
        typeof currentData.co2 !== 'number' ||
        typeof currentData.nh3 !== 'number' ||
        typeof alerts !== 'number'
      ) {
        res.status(400).json({ error: 'Invalid sensor payload.' });
        return;
      }

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_TEXT_MODEL,
          contents: `
            Act as an expert poultry farm manager. Analyze the following realtime sensor data:
            Temperature: ${currentData.temperature.toFixed(1)}°C
            Humidity: ${currentData.humidity.toFixed(1)}%
            CO2: ${currentData.co2.toFixed(0)} ppm
            NH3: ${currentData.nh3.toFixed(1)} ppm
            Active Alerts: ${alerts}

            Provide a concise 2-sentence summary of the farm's health status and one specific recommendation for the farmer.
          `,
        })
      );

      res.json({ text: response.text || 'No insight generated.' });
    } catch (error) {
      console.error('Gemini Farm Status Error:', error);
      const details = extractErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Flock behavior analysis endpoint
  app.post('/api/gemini/analyze-behavior', async (req: Request, res: Response) => {
    try {
      const { base64Image } = req.body as { base64Image?: string };
      if (!base64Image || typeof base64Image !== 'string') {
        res.status(400).json({ error: 'Missing or invalid base64Image.' });
        return;
      }

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_TEXT_MODEL,
          contents: {
            parts: [
              { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
              {
                text: 'Analyze the behavior of the chickens. Predict the impact on Feed Conversion Ratio (FCR). If they are huddling, FCR will degrade as energy is spent on heat. If feeding is vigorous, FCR is improving. Return JSON with activityLevel, detectedPatterns, suitabilityScore, huddlingDetected, feedingActivity, recommendation, and predictedFcrImpact (improving/stable/degrading).',
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                activityLevel: { type: Type.STRING, description: 'low, normal, or high' },
                detectedPatterns: { type: Type.ARRAY, items: { type: Type.STRING } },
                suitabilityScore: { type: Type.NUMBER },
                huddlingDetected: { type: Type.BOOLEAN },
                feedingActivity: { type: Type.NUMBER, description: 'Percentage 0-100' },
                recommendation: { type: Type.STRING },
                predictedFcrImpact: { type: Type.STRING, description: 'improving, stable, or degrading' },
              },
              required: [
                'activityLevel',
                'detectedPatterns',
                'suitabilityScore',
                'huddlingDetected',
                'feedingActivity',
                'recommendation',
                'predictedFcrImpact',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error) {
      console.error('Gemini Behavior Analysis Error:', error);
      const details = extractErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Poultry health & disease vision endpoint
  app.post('/api/gemini/analyze-health', async (req: Request, res: Response) => {
    try {
      const { base64Image, mode } = req.body as { base64Image?: string; mode?: string };
      if (!base64Image || typeof base64Image !== 'string') {
        res.status(400).json({ error: 'Missing or invalid base64Image.' });
        return;
      }
      if (mode !== 'general' && mode !== 'stool') {
        res.status(400).json({ error: 'Invalid scan mode. Must be "general" or "stool".' });
        return;
      }

      const ai = getAiClient();
      const prompt =
        mode === 'general'
          ? 'Analyze this poultry bird for diseases like Newcastle, Coccidiosis, or Slipped Tendon. Look at feathers, eyes, posture, and breathing. Also, detect any chickens that are sick or lying on the ground. Return a diagnosis, severity (low/medium/high), recommendation, and a list of detections with bounding boxes [ymin, xmin, ymax, xmax] normalized 0-1000.'
          : 'Analyze this poultry dropping. Look for blood (Coccidiosis), green tint (Newcastle), or white/yellow diarrhea (Salmonella). Return a diagnosis, severity (low/medium/high), recommendation, and a list of detections with bounding boxes [ymin, xmin, ymax, xmax] normalized 0-1000.';

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_TEXT_MODEL,
          contents: {
            parts: [
              { inlineData: { data: base64Image, mimeType: 'image/jpeg' } },
              { text: prompt },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedClass: { type: Type.STRING },
                severity: { type: Type.STRING, description: 'low, medium, or high' },
                recommendation: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                detections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                      bbox: {
                        type: Type.ARRAY,
                        items: { type: Type.NUMBER },
                      },
                    },
                    required: ['label', 'confidence', 'bbox'],
                  },
                },
              },
              required: ['detectedClass', 'severity', 'recommendation', 'confidence'],
            },
          },
        })
      );

      const result = JSON.parse((response.text || '{}').trim());
      res.json({
        id: Math.random().toString(36).substring(7),
        timestamp: Date.now(),
        imageUrl: `data:image/jpeg;base64,${base64Image}`,
        ...result,
        confidence: result.confidence || 0.95,
        detections: result.detections || [],
      });
    } catch (error) {
      console.error('Gemini Vision Analysis Error:', error);
      const details = extractErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Frontend serving: Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  let viteMounted = false;
  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      viteMounted = true;
    } catch {
      viteMounted = false;
    }
  }

  if (!viteMounted) {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);

  // WebSocket bridge for Gemini Live API (/api/gemini/live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '/';
    const pathname = reqUrl.split('?')[0];
    if (pathname === '/api/gemini/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosed = false;
    let isConnecting = false;

    const cleanup = () => {
      if (isClosed) return;
      isClosed = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
      if (clientWs.readyState === WebSocket.OPEN || clientWs.readyState === WebSocket.CONNECTING) {
        try {
          clientWs.close();
        } catch {
          // ignore close errors
        }
      }
    };

    const safeSend = (payload: Record<string, unknown>) => {
      if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (rawMessage) => {
      if (isClosed) return;
      try {
        const parsed = JSON.parse(rawMessage.toString()) as {
          type?: string;
          data?: string;
          audio?: string;
          context?: {
            sensorData?: Partial<SensorData>;
            growthData?: GrowthData[];
            diseaseResult?: DiseaseDetectionResult | null;
            language?: Language;
          };
        };

        if (parsed.type === 'init') {
          if (liveSession || isConnecting) return;
          isConnecting = true;

          const ai = getAiClient('v1beta');
          const systemInstruction = buildVoiceSystemInstruction(parsed.context || {});

          const session = await ai.live.connect({
            model: GEMINI_LIVE_MODEL,
            config: {
              responseModalities: [Modality.AUDIO],
              systemInstruction,
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
              },
            },
            callbacks: {
              onopen: () => {
                safeSend({ type: 'ready' });
              },
              onmessage: (message: LiveServerMessage) => {
                for (const part of message.serverContent?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (message.serverContent?.turnComplete) {
                  safeSend({ type: 'turnComplete' });
                }
                if (message.serverContent?.interrupted) {
                  safeSend({ type: 'interrupted' });
                }
              },
              onclose: () => {
                cleanup();
              },
              onerror: (err: unknown) => {
                console.error('Live API onerror:', err);
                const details = extractErrorDetails(err);
                safeSend({ type: 'error', message: details.message || 'Connection disrupted' });
                cleanup();
              },
            },
          });

          if (isClosed) {
            try {
              session.close();
            } catch {
              // ignore
            }
            return;
          }
          liveSession = session;
          isConnecting = false;
          return;
        }

        const audioBase64 = parsed.type === 'audio' ? parsed.data : parsed.audio;
        if (audioBase64 && typeof audioBase64 === 'string' && liveSession) {
          liveSession.sendRealtimeInput({
            audio: { data: audioBase64, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      } catch (err) {
        console.error('Live API WebSocket error:', err);
        const details = extractErrorDetails(err);
        safeSend({ type: 'error', message: details.message });
        cleanup();
      }
    });

    clientWs.on('close', () => {
      cleanup();
    });

    clientWs.on('error', () => {
      cleanup();
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Sable Poultry server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
