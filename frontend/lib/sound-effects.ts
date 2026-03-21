/**
 * 音效播放器 - 使用 Web Audio API 生成音效
 * 不需要外部音频文件
 */

class SoundEffectsPlayer {
  private audioContext: AudioContext | null = null;

  private getAudioContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.audioContext;
  }

  /**
   * 播放成功音效（Duolingo风格：欢快的C大调琶音）
   */
  playSuccess(): void {
    try {
      const ctx = this.getAudioContext();

      // C大调琶音: C5 → E5 → G5 → C6
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const durations = [0.08, 0.08, 0.08, 0.16]; // 每个音符的时长

      notes.forEach((freq, i) => {
        const startTime = ctx.currentTime + i * durations[i];
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        // 使用正弦波，明亮音色
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, startTime);

        // 音量包络：快速起音，柔和衰减
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.25, startTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + durations[i]);

        oscillator.start(startTime);
        oscillator.stop(startTime + durations[i]);
      });
    } catch (error) {
      console.error('播放成功音效失败:', error);
    }
  }

  /**
   * 播放错误音效（不清脆、温和的错误提示）
   */
  playError(): void {
    try {
      const ctx = this.getAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      // 使用正弦波，最温和、不清脆
      oscillator.type = 'sine';
      // 低沉的降调: F4 → C4 (不太清脆)
      oscillator.frequency.setValueAtTime(349.23, ctx.currentTime); // F4
      oscillator.frequency.exponentialRampToValueAtTime(261.63, ctx.currentTime + 0.2); // C4

      // 音量包络：更柔和、更缓慢的起音和衰减
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.3);
    } catch (error) {
      console.error('播放错误音效失败:', error);
    }
  }

  /**
   * 播放连击音效（ ascending 音阶）
   */
  playStreak(streak: number): void {
    try {
      const ctx = this.getAudioContext();
      const notes = [523.25, 587.33, 659.25, 698.46, 783.99]; // C5, D5, E5, F5, G5
      const noteIndex = Math.min(streak - 2, notes.length - 1);

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.frequency.setValueAtTime(notes[noteIndex], ctx.currentTime);

      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.2);
    } catch (error) {
      console.error('播放连击音效失败:', error);
    }
  }

  /**
   * 播放完成音效（两个音符）
   */
  playComplete(): void {
    try {
      const ctx = this.getAudioContext();

      // 第一个音符
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      gain1.gain.setValueAtTime(0.3, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.15);

      // 第二个音符
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc2.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      gain2.gain.setValueAtTime(0.3, ctx.currentTime + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);

      osc2.start(ctx.currentTime + 0.15);
      osc2.stop(ctx.currentTime + 0.35);
    } catch (error) {
      console.error('播放完成音效失败:', error);
    }
  }

  /**
   * 播放"显示正确答案"音效（上升的提示音）
   */
  playShowAnswer(): void {
    try {
      const ctx = this.getAudioContext();

      // A4 → B4 → C#5 (上升的提示音，友好提示)
      const notes = [440.00, 493.88, 554.37]; // A4, B4, C#5
      const noteDuration = 0.1;

      notes.forEach((freq, i) => {
        const startTime = ctx.currentTime + i * noteDuration;
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(freq, startTime);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + noteDuration);

        oscillator.start(startTime);
        oscillator.stop(startTime + noteDuration);
      });
    } catch (error) {
      console.error('播放显示答案音效失败:', error);
    }
  }

  /**
   * 播放跳过音效
   */
  playSkip(): void {
    try {
      const ctx = this.getAudioContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(400, ctx.currentTime);

      gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.15);
    } catch (error) {
      console.error('播放跳过音效失败:', error);
    }
  }
}

// 单例模式
export const soundEffects = new SoundEffectsPlayer();
