import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send, Sparkles, X } from 'lucide-react';
import { ZONE_CONTEXT_MAP } from '../../data/processSteps';

export interface NpcChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface NpcChatModalProps {
  playerName: string;
  currentZoneId: string;
  progressSummary: string;
  onClose: () => void;
}

export const NpcChatModal: React.FC<NpcChatModalProps> = ({
  playerName,
  currentZoneId,
  progressSummary,
  onClose,
}) => {
  const zoneInfo = ZONE_CONTEXT_MAP[currentZoneId] ?? ZONE_CONTEXT_MAP.gowning;
  const isPreCleanroom =
    currentZoneId === 'gowning' || currentZoneId === 'air_shower';
  const personaName = isPreCleanroom ? '민준 선배' : '수진 선배';

  const [messages, setMessages] = useState<NpcChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: `안녕 ${playerName.trim() || '후배'}! 여기는 지금 "${zoneInfo.nameKo}"이야. 이 구역 장비나 반도체 원리, 안전 수칙 중에 헷갈리는 게 있으면 편하게 물어봐!`,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendQuestion = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg: NpcChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputText('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const response = await fetch('/api/npc-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName: playerName.trim() || '후배',
          currentZone: {
            id: zoneInfo.id,
            nameKo: zoneInfo.nameKo,
            nameEn: zoneInfo.nameEn,
            description: zoneInfo.description,
          },
          progressSummary,
          messages: nextMessages
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setErrorMsg(
          data.error || '선배의 답변을 불러오지 못했습니다. 다시 시도해 주세요.'
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch {
      setErrorMsg('서버와 통신하지 못했습니다. 잠시 후 다시 질문해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-sky-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-sky-700 truncate">
                현재 구역 기준 AI 답변 · {zoneInfo.nameKo}
              </div>
              <h2 className="text-base font-extrabold text-slate-900 truncate">
                {personaName}에게 물어보기 (친절한 공정 엔지니어 선배)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-sky-100 shrink-0"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Zone-Specific Question Chips */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 space-y-1.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-600" />
            <span>지금 구역({zoneInfo.nameKo}) 추천 질문:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {zoneInfo.quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendQuestion(q)}
                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-[11px] font-semibold text-slate-700 transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-sky-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {!isUser && (
                    <div className="text-[10px] font-extrabold text-sky-700 mb-0.5">
                      {personaName}
                    </div>
                  )}
                  {msg.text}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                <span>{personaName}가 학생 눈높이에 맞춰 답변을 적고 있어요...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(inputText);
          }}
          className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`${zoneInfo.nameKo}에 대해 궁금한 점을 입력하세요...`}
            maxLength={500}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 text-xs sm:text-sm text-slate-900"
          />
          <button
            type="submit"
            disabled={loading || !inputText.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>전송</span>
          </button>
        </form>
      </div>
    </div>
  );
};
