import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronDown, Play } from 'lucide-react';

interface HowToPlayModalProps {
  reviewMode?: boolean;
  onConfirmStart: () => void;
  onClose?: () => void;
}

const GUIDE_ITEMS = [
  {
    num: 1,
    title: '목표',
    body: '웨이퍼 한 장을 반도체 칩으로 완성하세요.',
  },
  {
    num: 2,
    title: '진행',
    body: '바닥의 빛나는 화살표를 따라 1번부터 10번 장비까지 차례로 실습합니다. 실습에 성공하면 그 공정이 웨이퍼 속에서 어떻게 일어나는지 3D로 보여줍니다.',
  },
  {
    num: 3,
    title: '조작',
    body: '이동 WASD(휴대폰은 왼쪽 조이스틱), 둘러보기 마우스(휴대폰은 화면 드래그), 장비 사용 E키(휴대폰은 사용 버튼), 공격 클릭, 스킬 E키 대신 Q키, 다음 단계 N키, 설정 ESC.',
  },
  {
    num: 4,
    title: '파티클 몬스터',
    body: '클린룸에 나타나는 먼지 몬스터를 처치하세요. 웨이퍼에 닿으면 수율이 떨어집니다.',
  },
  {
    num: 5,
    title: '막히면',
    body: "퀴즈를 틀려도 '다음으로 넘어가기'로 계속 진행할 수 있습니다.",
  },
  {
    num: 6,
    title: '클리어',
    body: '마지막 패키징까지 끝내면 칩이 완성되고, 수율과 정답률로 등급을 받습니다.',
  },
];

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  reviewMode = false,
  onConfirmStart,
  onClose,
}) => {
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const [scrolledToBottom, setScrolledToBottom] = useState(reviewMode);

  const checkScrollPosition = useCallback(() => {
    if (reviewMode) return;
    const el = scrollBoxRef.current;
    if (!el) return;
    const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
    if (remaining <= 10) {
      setScrolledToBottom(true);
    }
  }, [reviewMode]);

  useEffect(() => {
    if (reviewMode) {
      setScrolledToBottom(true);
      return;
    }
    setScrolledToBottom(false);
    const rafId = window.requestAnimationFrame(() => {
      checkScrollPosition();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [checkScrollPosition, reviewMode]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#050B18]/88 backdrop-blur-xs"
      onClick={reviewMode ? onClose : undefined}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">게임 방법</h2>
          </div>
        </div>

        {/* Scrollable 6-step Guide Card Body */}
        <div
          ref={scrollBoxRef}
          onScroll={checkScrollPosition}
          className="px-5 py-4 max-h-[250px] sm:max-h-[280px] overflow-y-auto space-y-3 bg-slate-50/70"
        >
          {GUIDE_ITEMS.map((item) => (
            <div
              key={item.num}
              className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-lg bg-sky-600 text-white font-mono-nums text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {item.num}
                </span>
                <div className="min-w-0 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <strong className="text-slate-900 font-extrabold mr-1.5">
                    {item.title}:
                  </strong>
                  <span>{item.body}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col gap-2">
          {!reviewMode && !scrolledToBottom && (
            <div className="flex items-center justify-center gap-1 text-xs font-semibold text-sky-700">
              <ChevronDown className="w-4 h-4 animate-bounce" />
              <span>내용을 끝까지 내려 읽으면 시작할 수 있습니다</span>
            </div>
          )}

          {reviewMode ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>닫기</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!scrolledToBottom}
              onClick={onConfirmStart}
              className={`w-full py-3.5 px-5 rounded-xl font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all ${
                scrolledToBottom
                  ? 'bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white shadow-md cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>확인하고 게임 시작</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
