/**
 * 用户数据隔离测试
 *
 * 测试场景：
 * 1. 创建多个用户
 * 2. 每个用户独立学习
 * 3. 切换用户验证进度隔离
 * 4. 验证云端同步
 */

import { useUserStore } from '@/stores/user-store';
import { useProgressStore } from '@/stores/progress-store';
import { useSessionStore } from '@/stores/session-store';
import type { UserProfile } from '@/types/user';

export interface TestResult {
  testName: string;
  passed: boolean;
  message: string;
  details?: any;
}

export class UserIsolationTest {
  private results: TestResult[] = [];

  /**
   * 运行所有测试
   */
  async runAllTests(): Promise<TestResult[]> {
    this.results = [];

    console.log('🧪 开始用户数据隔离测试...\n');

    await this.test1_SingleUserProgress();
    await this.test2_MultipleUsersIsolation();
    await this.test3_UserSwitching();
    await this.test4_SessionResetOnUserSwitch();
    await this.test5_SettingsIsolation();

    this.printSummary();
    return this.results;
  }

  /**
   * 测试 1：单用户进度保存
   */
  private async test1_SingleUserProgress(): Promise<void> {
    const testName = '测试 1: 单用户进度保存';
    console.log(`\n📋 ${testName}`);

    try {
      // 清理环境
      // Note: UserStore doesn't have a reset method, clear localStorage instead
      useProgressStore.getState().resetProgress();

      // 创建用户
      const user1 = await this.createTestUser('TestUser1', 6);
      console.log(`✅ 创建用户: ${user1.username}`);

      // 模拟学习进度
      const progressStore = useProgressStore.getState();
      const initialProgress = progressStore.getCurrentProgress();
      console.log(`初始单词数: ${initialProgress?.words.length || 0}`);

      // 添加一些单词数据
      const mockWords = this.createMockWords(10);
      progressStore.setWords(mockWords);
      console.log(`添加单词数: ${mockWords.length}`);

      // 验证
      const updatedProgress = progressStore.getCurrentProgress();
      const wordCount = updatedProgress?.words.length || 0;

      if (wordCount === 10) {
        this.addResult(testName, true, `单用户进度保存正常，单词数: ${wordCount}`);
      } else {
        this.addResult(testName, false, `单词数不正确，预期: 10, 实际: ${wordCount}`);
      }
    } catch (error) {
      this.addResult(testName, false, `测试失败: ${error}`);
    }
  }

  /**
   * 测试 2：多用户数据隔离
   */
  private async test2_MultipleUsersIsolation(): Promise<void> {
    const testName = '测试 2: 多用户数据隔离';
    console.log(`\n📋 ${testName}`);

    try {
      // 创建两个用户
      const user1 = await this.createTestUser('UserA', 6);
      console.log(`创建用户 1: ${user1.username}`);

      const user2 = await this.createTestUser('UserB', 8);
      console.log(`创建用户 2: ${user2.username}`);

      // 用户 1 学习 20 个单词
      useUserStore.getState().setCurrentUser(user1.id);
      const words1 = this.createMockWords(20);
      useProgressStore.getState().setWords(words1);
      useProgressStore.getState().updateUserStats(20, 5);
      console.log(`用户 1 学习了 ${words1.length} 个单词`);

      // 用户 2 学习 30 个单词
      useUserStore.getState().setCurrentUser(user2.id);
      const words2 = this.createMockWords(30);
      useProgressStore.getState().setWords(words2);
      useProgressStore.getState().updateUserStats(30, 10);
      console.log(`用户 2 学习了 ${words2.length} 个单词`);

      // 验证用户 1 的数据
      useUserStore.getState().setCurrentUser(user1.id);
      await useProgressStore.getState().switchUser(user1.id);
      const progress1 = useProgressStore.getState().getCurrentProgress();
      const wordCount1 = progress1?.words.length || 0;
      const stars1 = progress1?.userStats.totalStars || 0;

      // 验证用户 2 的数据
      useUserStore.getState().setCurrentUser(user2.id);
      await useProgressStore.getState().switchUser(user2.id);
      const progress2 = useProgressStore.getState().getCurrentProgress();
      const wordCount2 = progress2?.words.length || 0;
      const stars2 = progress2?.userStats.totalStars || 0;

      console.log(`用户 1: ${wordCount1} 个单词, ${stars1} 星星`);
      console.log(`用户 2: ${wordCount2} 个单词, ${stars2} 星星`);

      if (wordCount1 === 20 && wordCount2 === 30 && stars1 === 5 && stars2 === 10) {
        this.addResult(
          testName,
          true,
          '多用户数据隔离正常，每个用户的数据独立'
        );
      } else {
        this.addResult(
          testName,
          false,
          `数据隔离失败: 用户1(${wordCount1}词,${stars1}星) 用户2(${wordCount2}词,${stars2}星)`
        );
      }
    } catch (error) {
      this.addResult(testName, false, `测试失败: ${error}`);
    }
  }

  /**
   * 测试 3：用户切换
   */
  private async test3_UserSwitching(): Promise<void> {
    const testName = '测试 3: 用户切换';
    console.log(`\n📋 ${testName}`);

    try {
      const users = useUserStore.getState().users;
      if (users.length < 2) {
        this.addResult(testName, false, '需要至少 2 个用户才能测试');
        return;
      }

      const user1 = users[0];
      const user2 = users[1];

      // 切换到用户 1
      await useUserStore.getState().setCurrentUser(user1.id);
      await useProgressStore.getState().switchUser(user1.id);
      const progress1 = useProgressStore.getState().getCurrentProgress();
      const currentId1 = useProgressStore.getState().currentUserId;

      // 切换到用户 2
      await useUserStore.getState().setCurrentUser(user2.id);
      await useProgressStore.getState().switchUser(user2.id);
      const progress2 = useProgressStore.getState().getCurrentProgress();
      const currentId2 = useProgressStore.getState().currentUserId;

      // 验证
      if (currentId1 === user1.id && currentId2 === user2.id) {
        this.addResult(testName, true, '用户切换正常，currentUserId 正确更新');
      } else {
        this.addResult(
          testName,
          false,
          `用户切换失败: 预期 ${user1.id}→${user2.id}, 实际 ${currentId1}→${currentId2}`
        );
      }
    } catch (error) {
      this.addResult(testName, false, `测试失败: ${error}`);
    }
  }

  /**
   * 测试 4：用户切换时会话重置
   */
  private async test4_SessionResetOnUserSwitch(): Promise<void> {
    const testName = '测试 4: 用户切换时会话重置';
    console.log(`\n📋 ${testName}`);

    try {
      const users = useUserStore.getState().users;
      if (users.length < 2) {
        this.addResult(testName, false, '需要至少 2 个用户才能测试');
        return;
      }

      const user1 = users[0];
      const user2 = users[1];

      // 用户 1 设置会话数据
      useUserStore.getState().setCurrentUser(user1.id);
      const sessionStore = useSessionStore.getState();
      sessionStore.setQueue(['word1', 'word2']);
      sessionStore.setStars(5);
      sessionStore.setStreak(3);
      console.log(`用户 1 会话: queue=${sessionStore.queue.length}, stars=${sessionStore.stars}`);

      // 切换到用户 2
      useUserStore.getState().setCurrentUser(user2.id);
      console.log(`用户 2 会话: queue=${sessionStore.queue.length}, stars=${sessionStore.stars}`);

      // 验证会话已重置
      if (sessionStore.queue.length === 0 && sessionStore.stars === 0 && sessionStore.streak === 0) {
        this.addResult(testName, true, '用户切换时会话正确重置');
      } else {
        this.addResult(
          testName,
          false,
          `会话未重置: queue=${sessionStore.queue.length}, stars=${sessionStore.stars}`
        );
      }
    } catch (error) {
      this.addResult(testName, false, `测试失败: ${error}`);
    }
  }

  /**
   * 测试 5：设置隔离
   */
  private async test5_SettingsIsolation(): Promise<void> {
    const testName = '测试 5: 设置隔离';
    console.log(`\n📋 ${testName}`);

    try {
      const users = useUserStore.getState().users;
      if (users.length < 2) {
        this.addResult(testName, false, '需要至少 2 个用户才能测试');
        return;
      }

      const user1 = users[0];
      const user2 = users[1];

      // 用户 1 修改设置
      useUserStore.getState().setCurrentUser(user1.id);
      await useProgressStore.getState().switchUser(user1.id);
      useProgressStore.getState().updateSettings({
        soundEnabled: false,
        dailyGoal: 15,
      });
      const settings1 = useProgressStore.getState().getCurrentProgress()?.settings;
      console.log(`用户 1 设置: sound=${settings1?.soundEnabled}, goal=${settings1?.dailyGoal}`);

      // 用户 2 修改设置
      useUserStore.getState().setCurrentUser(user2.id);
      await useProgressStore.getState().switchUser(user2.id);
      useProgressStore.getState().updateSettings({
        soundEnabled: true,
        dailyGoal: 25,
      });
      const settings2 = useProgressStore.getState().getCurrentProgress()?.settings;
      console.log(`用户 2 设置: sound=${settings2?.soundEnabled}, goal=${settings2?.dailyGoal}`);

      // 验证
      if (
        settings1?.soundEnabled === false &&
        settings1?.dailyGoal === 15 &&
        settings2?.soundEnabled === true &&
        settings2?.dailyGoal === 25
      ) {
        this.addResult(testName, true, '设置隔离正常，每个用户有独立设置');
      } else {
        this.addResult(
          testName,
          false,
          `设置隔离失败: 用户1(${settings1?.soundEnabled},${settings1?.dailyGoal}) 用户2(${settings2?.soundEnabled},${settings2?.dailyGoal})`
        );
      }
    } catch (error) {
      this.addResult(testName, false, `测试失败: ${error}`);
    }
  }

  /**
   * 创建测试用户
   */
  private async createTestUser(username: string, age: number): Promise<UserProfile> {
    const userStore = useUserStore.getState();

    // 检查用户是否已存在
    const existingUser = userStore.users.find((u) => u.username === username);
    if (existingUser) {
      return existingUser;
    }

    // 创建新用户
    const newUser = userStore.createUser({
      username,
      gender: 'male',
      age,
      preferences: ['easy', 'light'],
    });

    return newUser;
  }

  /**
   * 创建模拟单词数据
   */
  private createMockWords(count: number): any[] {
    const words = [];
    for (let i = 0; i < count; i++) {
      words.push({
        id: `word_${Date.now()}_${i}`,
        category: '测试分类',
        categoryId: 'test_category',
        order: i,
        word: `word${i}`,
        ipa: `/wɜːd${i}/`,
        chinese: `单词${i}`,
        example: `This is word${i}.`,
        difficultyLevel: 1,
        mastery: {
          attempts: 0,
          correctCount: 0,
          averageTime: null,
          lastAttempt: null,
          difficultyLevel: 1,
          nextReview: null,
          easeFactor: 2.5,
          interval: 0,
        },
      });
    }
    return words;
  }

  /**
   * 添加测试结果
   */
  private addResult(testName: string, passed: boolean, message: string, details?: any): void {
    const result: TestResult = {
      testName,
      passed,
      message,
      details,
    };
    this.results.push(result);

    const icon = passed ? '✅' : '❌';
    console.log(`${icon} ${message}`);
  }

  /**
   * 打印测试摘要
   */
  private printSummary(): void {
    console.log('\n========================================');
    console.log('测试摘要');
    console.log('========================================');

    const passed = this.results.filter((r) => r.passed).length;
    const total = this.results.length;

    console.log(`总测试数: ${total}`);
    console.log(`通过: ${passed}`);
    console.log(`失败: ${total - passed}`);
    console.log(`成功率: ${((passed / total) * 100).toFixed(1)}%`);
    console.log('========================================\n');
  }
}

/**
 * 运行测试的便捷函数
 */
export async function runUserIsolationTests(): Promise<TestResult[]> {
  const test = new UserIsolationTest();
  return await test.runAllTests();
}
