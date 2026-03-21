import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { customStorage } from '@/lib/storage-manager';

interface SessionState {
  /** 当前练习位置 */
  currentIndex: number;
  /** 复习队列（仅存储单词ID数组以节省空间） */
  queue: string[];
  /** 会话开始时间 */
  startTime: number;
  /** 用户输入 */
  userInput: string;
  /** 本次会话获得的星星 */
  stars: number;
  /** 连击计数 */
  streak: number;
  /** 反馈状态 */
  feedback: 'correct' | 'incorrect' | null;

  /** Actions */
  setCurrentIndex: (index: number) => void;
  setQueue: (queue: string[]) => void;
  setStartTime: (time: number) => void;
  setUserInput: (input: string) => void;
  setStars: (stars: number) => void;
  setStreak: (streak: number) => void;
  setFeedback: (feedback: 'correct' | 'incorrect' | null) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      currentIndex: 0,
      queue: [],
      startTime: Date.now(),
      userInput: '',
      stars: 0,
      streak: 0,
      feedback: null,

      setCurrentIndex: (index) => set({ currentIndex: index }),
      setQueue: (queue) => set({ queue }),
      setStartTime: (time) => set({ startTime: time }),
      setUserInput: (input) => set({ userInput: input }),
      setStars: (stars) => set({ stars }),
      setStreak: (streak) => set({ streak }),
      setFeedback: (feedback) => set({ feedback }),

      reset: () =>
        set({
          currentIndex: 0,
          queue: [],
          startTime: Date.now(),
          userInput: '',
          stars: 0,
          streak: 0,
          feedback: null,
        }),
    }),
    {
      name: 'eng-typing-session',
      storage: customStorage,
    }
  )
);

// 便捷的选择器 hooks
export const useCurrentIndex = () => useSessionStore((state) => state.currentIndex);
export const useSessionQueue = () => useSessionStore((state) => state.queue);
export const useSessionInput = () => useSessionStore((state) => state.userInput);
export const useSessionStars = () => useSessionStore((state) => state.stars);
export const useSessionStreak = () => useSessionStore((state) => state.streak);
export const useSessionFeedback = () => useSessionStore((state) => state.feedback);
