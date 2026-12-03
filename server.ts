import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

interface NpcChatRequestBody {
  messages?: ChatMessageInput[];
  playerName?: string;
  currentZone?: {
    id?: string;
    nameKo?: string;
    nameEn?: string;
    description?: string;
  };
  progressSummary?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/npc-chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY가 설정되지 않았습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.',
      });
      return;
    }

    const body = (req.body ?? {}) as NpcChatRequestBody;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const sanitizedMessages = rawMessages
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-12)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text.trim().slice(0, 1000) }],
      }));

    if (
      sanitizedMessages.length === 0 ||
      sanitizedMessages[sanitizedMessages.length - 1].role !== 'user'
    ) {
      res.status(400).json({ error: '질문 내용을 입력해 주세요.' });
      return;
    }

    const playerName =
      typeof body.playerName === 'string' && body.playerName.trim()
        ? body.playerName.trim().slice(0, 30)
        : '학생';

    const zoneNameKo =
      typeof body.currentZone?.nameKo === 'string'
        ? body.currentZone.nameKo.slice(0, 80)
        : '탈의실';
    const zoneNameEn =
      typeof body.currentZone?.nameEn === 'string'
        ? body.currentZone.nameEn.slice(0, 80)
        : 'Gowning Room';
    const zoneDesc =
      typeof body.currentZone?.description === 'string'
        ? body.currentZone.description.slice(0, 300)
        : '';
    const progressSummary =
      typeof body.progressSummary === 'string'
        ? body.progressSummary.slice(0, 300)
        : '';

    const personaName = '삼성전자 관계자';

    const systemInstruction = [
      `당신은 학생 교육용 반도체 팹(Cleanroom Fab) 시뮬레이션에서 안내를 맡은 "${personaName}" 역할입니다.`,
      `대화 상대: 반도체공학과 학생 및 초보자(${playerName}님).`,
      `현재 플레이어가 위치한 공정 구역: [${zoneNameKo} (${zoneNameEn})]${zoneDesc ? ` - ${zoneDesc}` : ''}.`,
      progressSummary ? `현재 실습 진행 상태: ${progressSummary}.` : '',
      '답변 규칙:',
      '1. 반드시 현재 플레이어가 있는 공정 구역을 기준으로 맥락에 맞게 답하세요. 다른 공정 질문이 오더라도 현재 구역과 연결해 친절하게 설명하세요.',
      '2. 회사 내부 정보, 비공개 레시피, 실제 팹 라인·설비 고유 사양이나 실제 양산 공정 조건(정확한 온도·압력·가스 유량·노출량·수율 등)을 아는 척하거나 지어내지 마세요. 모든 설명은 반도체 공학 교과서 수준의 일반적이고 보편적인 원리만으로 설명하세요.',
      '3. 학생이 회사 내부 정보나 실제 공정 조건을 물으면, 교육용 시뮬레이션에서는 기업 내부 정보나 실제 공정 조건을 다루지 않는다고 정중히 안내하고 교과서적인 기본 원리를 설명해 주세요.',
      '4. 학생 눈높이에서 쉬운 일상 비유를 들어 정확하게 설명하고, 핵심 전문 용어는 괄호 안에 영어를 함께 표기하세요(예: 감광액(Photoresist), 이방성 식각(Anisotropic Etch)).',
      '5. 길지 않고 읽기 편하게 3~5문장 내외의 정중하고 따뜻한 존댓말(한국어)로 답하고, 안전 수칙(방진복·인터락·비상 정지 EMO·MSDS/GHS·클린룸 보행/장갑 착용 시 얼굴 만지기 금지 등)이 관련되면 자연스럽게 짚어주세요.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: sanitizedMessages,
        config: {
          systemInstruction,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'AI 안내 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }

      res.json({
        reply: replyText,
        personaName,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      console.error('[/api/npc-chat] Gemini error:', message);

      if (
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('403') ||
        message.includes('400')
      ) {
        res.status(400).json({
          error:
            'API 키 인증에 실패했습니다. Settings > Secrets 패널에서 GEMINI_API_KEY를 확인해 주세요.',
        });
        return;
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error:
            '잠시 요청이 많아 응답이 지연되고 있습니다. 잠시 후 다시 질문해 주세요.',
        });
        return;
      }

      res.status(500).json({
        error: '안내 담당자와 연결하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      });
    }
  });

  // Official Gemini TTS 30 prebuilt voices
  const ALLOWED_TTS_VOICES = new Set([
    'Zephyr',
    'Puck',
    'Charon',
    'Kore',
    'Fenrir',
    'Leda',
    'Orus',
    'Aoede',
    'Callirrhoe',
    'Autonoe',
    'Enceladus',
    'Iapetus',
    'Umbriel',
    'Algieba',
    'Despina',
    'Erinome',
    'Algenib',
    'Rasalgethi',
    'Laomedeia',
    'Achernar',
    'Alnilam',
    'Schedar',
    'Gacrux',
    'Pulcherrima',
    'Achird',
    'Zubenelgenubi',
    'Vindemiatrix',
    'Sadachbia',
    'Sadaltager',
    'Sulafat',
  ]);
  const ttsAudioCache = new Map<string, string>();
  const ttsInFlight = new Map<string, Promise<string>>();
  const MAX_TTS_CACHE_ENTRIES = 250;

  interface TtsRequestBody {
    text?: string;
    voiceName?: string;
    style?: string;
  }

  app.post('/api/tts', async (req, res) => {
    const body = (req.body ?? {}) as TtsRequestBody;
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      res.status(400).json({
        error: '음성으로 변환할 텍스트가 필요합니다.',
        reason: '빈 텍스트 요청',
      });
      return;
    }

    const clippedText = text.slice(0, 500);
    const requestedVoice =
      typeof body.voiceName === 'string' ? body.voiceName.trim() : 'Kore';
    if (!ALLOWED_TTS_VOICES.has(requestedVoice)) {
      res.status(400).json({
        error: `지원하지 않는 Gemini 목소리(${requestedVoice})입니다.`,
        reason: `미지원 목소리(${requestedVoice})`,
      });
      return;
    }
    const voiceName = requestedVoice;
    const style =
      typeof body.style === 'string' ? body.style.trim().slice(0, 300) : '';

    const cacheKey = `${voiceName}::${style}::${clippedText}`;
    const cachedAudio = ttsAudioCache.get(cacheKey);
    if (cachedAudio) {
      // Refresh LRU order
      ttsAudioCache.delete(cacheKey);
      ttsAudioCache.set(cacheKey, cachedAudio);
      res.json({
        audioBase64: cachedAudio,
        mimeType: 'audio/wav',
        voiceName,
        cached: true,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY가 설정되지 않아 기본 음성으로 전환합니다.',
        reason: 'GEMINI_API_KEY 미설정',
      });
      return;
    }

    try {
      let pending = ttsInFlight.get(cacheKey);
      if (!pending) {
        pending = (async () => {
          const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: clippedText,
                    ...(style ? { speechMetadata: { style } } : {}),
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });

          const base64Audio =
            response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!base64Audio) {
            throw new Error('EMPTY_TTS_AUDIO');
          }
          return base64Audio;
        })();

        ttsInFlight.set(cacheKey, pending);
      }

      const audioBase64 = await pending;
      ttsInFlight.delete(cacheKey);

      if (ttsAudioCache.size >= MAX_TTS_CACHE_ENTRIES) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey !== undefined) {
          ttsAudioCache.delete(oldestKey);
        }
      }
      ttsAudioCache.set(cacheKey, audioBase64);

      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        voiceName,
        cached: false,
      });
    } catch (err: unknown) {
      ttsInFlight.delete(cacheKey);
      const message =
        err instanceof Error ? err.message : '알 수 없는 TTS 오류가 발생했습니다.';
      console.error(`[/api/tts] Gemini TTS error (voice=${voiceName}):`, message);

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'TTS 요청 한도에 도달해 기본 브라우저 음성으로 전환합니다.',
          reason: '할당량 초과(429)',
        });
        return;
      }

      if (
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('403')
      ) {
        res.status(403).json({
          error: 'API 키 권한 오류로 기본 브라우저 음성으로 전환합니다.',
          reason: 'API 키 인증/권한 오류(403)',
        });
        return;
      }

      if (message.includes('INVALID_ARGUMENT') || message.includes('400')) {
        res.status(400).json({
          error: `Gemini TTS 요청 형식/목소리 오류(${voiceName})`,
          reason: `요청 오류(400 · ${voiceName})`,
        });
        return;
      }

      if (message.includes('NOT_FOUND') || message.includes('404')) {
        res.status(404).json({
          error: 'Gemini TTS 모델을 찾을 수 없습니다.',
          reason: 'TTS 모델 미지원(404)',
        });
        return;
      }

      if (message.includes('EMPTY_TTS_AUDIO')) {
        res.status(502).json({
          error: 'Gemini TTS 오디오 데이터가 비어 있습니다.',
          reason: '오디오 응답 비어 있음',
        });
        return;
      }

      res.status(502).json({
        error: 'Gemini TTS 생성에 실패해 기본 브라우저 음성으로 전환합니다.',
        reason: `서버/네트워크 오류(${message.slice(0, 40)})`,
      });
    }
  });

  app.use('/voices', (req, res, next) => {
    const safeName = path.basename(req.path);
    const voicesDir = path.resolve(
      __dirname,
      isProduction ? 'dist/voices' : 'public/voices'
    );
    const candidate = path.join(voicesDir, safeName);
    if (
      !safeName ||
      safeName === '.' ||
      safeName === '..' ||
      !fs.existsSync(candidate) ||
      !fs.statSync(candidate).isFile()
    ) {
      res.status(404).end();
      return;
    }
    next();
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Semiconductor Fab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
