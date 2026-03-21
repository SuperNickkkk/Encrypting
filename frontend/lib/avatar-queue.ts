/**
 * 异步头像生成队列
 *
 * 功能：
 * - 后台生成头像，用户可以离开页面
 * - 使用 Service Worker 或 Request Background Sync API
 * - 生成完成后自动保存到 IndexedDB
 * - 显示通知
 */

import { indexedDBManager } from './indexed-db';
import { generateAvatarWithFeatures } from './avatar-generator';
import type { ZootopiaFeatures, AvatarStyle } from '@/types/user';

interface AvatarJob {
  id: string;
  userId: string;
  features: ZootopiaFeatures;
  style: AvatarStyle;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  createdAt: number;
  completedAt?: number;
  error?: string;
}

class AvatarQueue {
  private queue: Map<string, AvatarJob> = new Map();
  private isProcessing: boolean = false;
  private readonly STORAGE_KEY = 'avatar-generation-queue';

  constructor() {
    this.loadQueue();
  }

  /**
   * 从 localStorage 加载队列
   */
  private loadQueue(): void {
    if (typeof window === 'undefined') return;

    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) {
        const jobs = JSON.parse(data) as AvatarJob[];
        jobs.forEach(job => this.queue.set(job.id, job));
        console.log(`📋 Loaded ${jobs.length} avatar generation jobs`);
      }
    } catch (error) {
      console.error('❌ Failed to load queue:', error);
    }
  }

  /**
   * 保存队列到 localStorage
   */
  private saveQueue(): void {
    if (typeof window === 'undefined') return;

    try {
      const jobs = Array.from(this.queue.values());
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(jobs));
    } catch (error) {
      console.error('❌ Failed to save queue:', error);
    }
  }

  /**
   * 添加头像生成任务
   */
  async addJob(
    userId: string,
    features: ZootopiaFeatures,
    style: AvatarStyle
  ): Promise<string> {
    const jobId = `avatar_${userId}_${Date.now()}`;

    const job: AvatarJob = {
      id: jobId,
      userId,
      features,
      style,
      status: 'pending',
      createdAt: Date.now(),
    };

    this.queue.set(jobId, job);
    this.saveQueue();

    console.log(`📝 Avatar generation job added: ${jobId}`);

    // 开始处理队列
    this.processQueue();

    return jobId;
  }

  /**
   * 处理队列（在后台运行）
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      for (const [jobId, job] of this.queue) {
        if (job.status === 'pending') {
          await this.processJob(jobId, job);
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * 处理单个任务
   */
  private async processJob(jobId: string, job: AvatarJob): Promise<void> {
    console.log(`🎨 Processing avatar job: ${jobId}`);

    // 更新状态为生成中
    job.status = 'generating';
    this.saveQueue();

    try {
      // 生成头像（不阻塞用户操作）
      const result = await generateAvatarWithFeatures({ features: job.features, style: job.style });

      // 保存到 IndexedDB
      await indexedDBManager.saveAvatar(job.userId, result.avatar);

      // 更新状态为完成
      job.status = 'completed';
      job.completedAt = Date.now();
      this.saveQueue();

      console.log(`✅ Avatar generated successfully: ${jobId}`);

      // 显示通知
      this.showNotification(job.userId);

      // 从队列中移除已完成的任务（保留最近100个）
      this.cleanupCompletedJobs();

    } catch (error) {
      console.error(`❌ Avatar generation failed: ${jobId}`, error);

      job.status = 'failed';
      job.error = error instanceof Error ? error.message : 'Unknown error';
      this.saveQueue();
    }
  }

  /**
   * 显示通知
   */
  private showNotification(userId: string): void {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }

    // 请求通知权限
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    if (Notification.permission === 'granted') {
      new Notification('🎨 头像生成完成！', {
        body: '您的个性化头像已经准备好啦',
        icon: '/icon.png',
        tag: `avatar-${userId}`,
      });
    }
  }

  /**
   * 清理已完成的任务（保留最近100个）
   */
  private cleanupCompletedJobs(): void {
    const completedJobs = Array.from(this.queue.values())
      .filter(job => job.status === 'completed')
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

    // 保留最近的100个已完成任务
    const toKeep = completedJobs.slice(0, 100);
    const toRemove = completedJobs.slice(100);

    toRemove.forEach(job => {
      this.queue.delete(job.id);
    });

    if (toRemove.length > 0) {
      console.log(`🗑️ Cleaned up ${toRemove.length} completed jobs`);
      this.saveQueue();
    }
  }

  /**
   * 获取任务状态
   */
  getJobStatus(jobId: string): AvatarJob | undefined {
    return this.queue.get(jobId);
  }

  /**
   * 获取用户的所有任务
   */
  getUserJobs(userId: string): AvatarJob[] {
    return Array.from(this.queue.values()).filter(job => job.userId === userId);
  }

  /**
   * 取消任务
   */
  cancelJob(jobId: string): boolean {
    const job = this.queue.get(jobId);
    if (job && job.status === 'pending') {
      this.queue.delete(jobId);
      this.saveQueue();
      console.log(`❌ Avatar job cancelled: ${jobId}`);
      return true;
    }
    return false;
  }

  /**
   * 重试失败的任务
   */
  async retryJob(jobId: string): Promise<void> {
    const job = this.queue.get(jobId);
    if (job && job.status === 'failed') {
      job.status = 'pending';
      job.error = undefined;
      this.saveQueue();
      console.log(`🔄 Retrying avatar job: ${jobId}`);
      this.processQueue();
    }
  }
}

// 单例实例
export const avatarQueue = new AvatarQueue();
