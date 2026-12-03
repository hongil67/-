import React, { createContext, useContext } from 'react';

interface QuizAssistContextValue {
  forgiveWrongAttempt: () => void;
  hintTokens: number;
  consumeHintToken: () => boolean;
  timeBoostTokens: number;
  consumeTimeBoostToken: () => boolean;
}

const QuizAssistContext = createContext<QuizAssistContextValue>({
  forgiveWrongAttempt: () => {},
  hintTokens: 0,
  consumeHintToken: () => false,
  timeBoostTokens: 0,
  consumeTimeBoostToken: () => false,
});

export const QuizAssistProvider: React.FC<{
  forgiveWrongAttempt: () => void;
  hintTokens: number;
  consumeHintToken: () => boolean;
  timeBoostTokens: number;
  consumeTimeBoostToken: () => boolean;
  children: React.ReactNode;
}> = ({
  forgiveWrongAttempt,
  hintTokens,
  consumeHintToken,
  timeBoostTokens,
  consumeTimeBoostToken,
  children,
}) => (
  <QuizAssistContext.Provider
    value={{
      forgiveWrongAttempt,
      hintTokens,
      consumeHintToken,
      timeBoostTokens,
      consumeTimeBoostToken,
    }}
  >
    {children}
  </QuizAssistContext.Provider>
);

export function useQuizAssist() {
  return useContext(QuizAssistContext);
}
