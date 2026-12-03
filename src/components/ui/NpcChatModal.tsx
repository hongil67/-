import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Coins,
  Lightbulb,
  Loader2,
  Palette,
  Send,
  ShoppingBag,
  Sparkles,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import { ZONE_CONTEXT_MAP } from '../../data/processSteps';
import { SHOP_PRICES, SUIT_COLOR_PRESETS } from '../../data/gameSystems';
import {
  cancelChampionSpeech,
  speakStaffLine,
} from '../../utils/championVoice';

export interface NpcChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface NpcChatModalProps {
  playerName: string;
  currentZoneId: string;
  progressSummary: string;
  initialTab?: 'shop' | 'chat';
  gold: number;
  hintTokens: number;
  timeBoostTokens: number;
  currentSuitColorId?: string;
  unlockedSuitColors: string[];
  isMuted?: boolean;
  onBuyHint: () => void;
  onBuyTimeBoost: () => void;
  onSelectOrBuySuitColor: (presetId: string) => void;
  onClose: () => void;
}

export const NpcChatModal: React.FC<NpcChatModalProps> = ({
  playerName,
  currentZoneId,
  progressSummary,
  initialTab = 'chat',
  gold,
  hintTokens,
  timeBoostTokens,
  currentSuitColorId,
  unlockedSuitColors,
  isMuted = false,
  onBuyHint,
  onBuyTimeBoost,
  onSelectOrBuySuitColor,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'chat'>(initialTab);
  const zoneInfo = ZONE_CONTEXT_MAP[currentZoneId] ?? ZONE_CONTEXT_MAP.gowning;
  const personaName = '삼성전자 관계자';
  const visitorLabel = playerName.trim() || '학생';

  const [messages, setMessages] = useState<NpcChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: `안녕하세요, ${visitorLabel}님! 저는 실습 안내를 맡은 삼성전자 관계자입니다. 여기는 지금 "${zoneInfo.nameKo}" 구역이에요. 이 구역 장비나 반도체 기초 원리, 안전 수칙 중에 궁금한 점이 있으면 교과서 원리 기준으로 쉽게 설명해 드릴게요!`,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, activeTab]);

  useEffect(() => {
    if (isMuted) {
      cancelChampionSpeech();
    }
  }, [isMuted]);

  useEffect(() => {
    return () => {
      cancelChampionSpeech();
    };
  }, []);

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
          playerName: visitorLabel,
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
          data.error || '답변을 불러오지 못했습니다. 다시 시도해 주세요.'
        );
        return;
      }

      const replyText = data.reply!;
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
      speakStaffLine(replyText, isMuted);
    } catch {
      setErrorMsg('서버와 통신하지 못했습니다. 잠시 후 다시 질문해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  const activeSuitId = currentSuitColorId || 'default';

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
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 p-1.5">
              {activeTab === 'shop' ? (
                <ShoppingBag className="w-5 h-5" />
              ) : (
                <svg viewBox="0 0 24 28" className="w-full h-full" aria-hidden="true">
                  <rect x="9" y="1" width="6" height="2.5" rx="1" fill="#DBEAFE" />
                  <rect x="2" y="4" width="20" height="22" rx="2.5" fill="#FFFFFF" stroke="#DBEAFE" strokeWidth="1.6" />
                  <circle cx="12" cy="11.5" r="3" fill="#2563EB" />
                  <path d="M6.5 19.5c0-2.6 2.4-4 5.5-4s5.5 1.4 5.5 4" fill="#2563EB" />
                  <rect x="6" y="21.5" width="12" height="1.8" rx="0.9" fill="#60A5FA" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-sky-700 truncate">
                {activeTab === 'shop'
                  ? `클린룸 중앙 보급 상점 · ${zoneInfo.nameKo}`
                  : `현재 구역 기준 AI 답변 · ${zoneInfo.nameKo}`}
              </div>
              <h2 className="text-base font-extrabold text-slate-900 truncate">
                {personaName} ({activeTab === 'shop' ? '골드 상점' : '교과서 기초 공정 안내'})
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 font-mono-nums text-xs font-extrabold">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              <span>{gold} G</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-sky-100"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold transition-colors ${
              activeTab === 'shop'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>NPC 상점 (골드)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold transition-colors ${
              activeTab === 'chat'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>삼성전자 관계자에게 질문</span>
          </button>
        </div>

        {activeTab === 'shop' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {/* Inventory & Gold Summary */}
            <div className="p-3.5 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                퀴즈 정답, 공정 완료, 파티클 몬스터 처치로 모은 골드로 장비를 강화하세요!
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-amber-300 font-mono-nums">
                  힌트 {hintTokens}회
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-sky-300 font-mono-nums">
                  시간 +10초 {timeBoostTokens}개
                </span>
              </div>
            </div>

            {/* Consumables: Hint 1x & Time +10s */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      힌트 1회
                    </span>
                    <span className="font-mono-nums text-xs font-bold text-amber-700">
                      보유 {hintTokens}개
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    OX 퀴즈나 시약장 GHS 문제 풀이 중 정답 해설 힌트를 1회 즉시 볼 수 있습니다.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={gold < SHOP_PRICES.hint}
                  onClick={onBuyHint}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>구매하기 ({SHOP_PRICES.hint} G)</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                      <Timer className="w-4 h-4 text-sky-600" />
                      시간 +10초
                    </span>
                    <span className="font-mono-nums text-xs font-bold text-sky-700">
                      보유 {timeBoostTokens}개
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    식각 공정(EPD 타이머) 등 제한 시간 미니게임 진행 중 남은 시간을 10초 늘립니다.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={gold < SHOP_PRICES.timeBoost}
                  onClick={onBuyTimeBoost}
                  className="w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>구매하기 ({SHOP_PRICES.timeBoost} G)</span>
                </button>
              </div>
            </div>

            {/* Suit Color Customization */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <Palette className="w-4 h-4 text-indigo-600" />
                  <span>방진복 색 바꾸기</span>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  색상 해금 시 3D 캐릭터 & 1인칭 장갑 즉시 변경
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SUIT_COLOR_PRESETS.map((preset) => {
                  const isUnlocked =
                    preset.price === 0 || unlockedSuitColors.includes(preset.id);
                  const isActive = activeSuitId === preset.id;
                  const canAfford = gold >= preset.price;

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={!isUnlocked && !canAfford}
                      onClick={() => onSelectOrBuySuitColor(preset.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                        isActive
                          ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                          : isUnlocked
                            ? 'bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/40'
                            : canAfford
                              ? 'bg-amber-50/40 border-amber-200 hover:border-amber-400'
                              : 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-5 h-5 rounded-full border border-slate-300 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: preset.baseColor }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: preset.stripeColor }}
                            />
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            {preset.labelKo}
                          </span>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </div>

                      <div className="text-[10px] font-extrabold">
                        {isActive ? (
                          <span className="text-emerald-700">착용 중</span>
                        ) : isUnlocked ? (
                          <span className="text-sky-700">클릭해서 갈아입기</span>
                        ) : (
                          <span className="text-amber-700 font-mono-nums">
                            {preset.price} G 구매
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <>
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
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-extrabold text-sky-700">
                            {personaName}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakStaffLine(msg.text, isMuted)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-[10px] font-bold text-sky-700 transition-colors"
                            title="음성으로 듣기"
                          >
                            <Volume2 className="w-3 h-3" />
                            <span>듣기</span>
                          </button>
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
                    <span>{personaName}가 교과서 원리에 맞춰 알기 쉽게 답변을 적고 있어요...</span>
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
          </>
        )}
      </div>
    </div>
  );
};
