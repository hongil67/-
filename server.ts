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
        : '후배';

    const zoneId =
      typeof body.currentZone?.id === 'string'
        ? body.currentZone.id.slice(0, 40)
        : 'gowning';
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

    const isPreCleanroom = zoneId === 'gowning' || zoneId === 'air_shower';
    const personaName = isPreCleanroom ? '민준 선배' : '수진 선배';

    const systemInstruction = [
      `당신은 반도체 팹(Cleanroom Fab) 실습을 안내하는 "${personaName}"입니다.`,
      `역할: 친절하고 다정한 반도체 공정 엔지니어 선배.`,
      `대화 상대: 반도체공학과 학생 및 초보자(${playerName} 후배).`,
      `현재 플레이어가 위치한 공정 구역: [${zoneNameKo} (${zoneNameEn})]${zoneDesc ? ` - ${zoneDesc}` : ''}.`,
      progressSummary ? `현재 실습 진행 상태: ${progressSummary}.` : '',
      '답변 규칙:',
      '1. 반드시 현재 플레이어가 있는 공정 구역을 기준으로 맥락에 맞게 답하세요. 다른 공정 질문이 오더라도 현재 구역과 연결해 친절하게 설명하세요.',
      '2. 학생 눈높이에서 쉬운 일상 비유를 들어 정확하게 설명하고, 핵심 전문 용어는 괄호 안에 영어를 함께 표기하세요(예: 감광액(Photoresist), 이방성 식각(Anisotropic Etch)).',
      '3. 길지 않고 읽기 편하게 3~5문장 내외로 답하고, 안전 수칙(방진복·인터락·비상 정지 EMO·MSDS/GHS·클린룸 보행/장갑 착용 시 얼굴 만지기 금지 등)이 관련되면 자연스럽게 짚어주세요.',
      '4. 따뜻하고 응원하는 선배 말투(한국어)를 유지하세요.',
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
          error: 'AI 선배 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.',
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
        error: '선배와 연결하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      });
    }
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
