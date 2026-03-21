/**
 * 用户数据隔离实施验证脚本
 *
 * 验证点：
 * 1. Progress Store 架构验证
 * 2. User Store 集成验证
 * 3. 数据迁移逻辑验证
 * 4. 组件导入验证
 */

import { useProgressStore, useWords } from '@/stores/progress-store';
import { useUserStore } from '@/stores/user-store';
import { useSessionStore } from '@/stores/session-store';

export interface VerificationResult {
  category: string;
  check: string;
  passed: boolean;
  message: string;
  details?: any;
}

export class IsolationImplementationVerifier {
  private results: VerificationResult[] = [];

  /**
   * 运行所有验证
   */
  async runAllVerifications(): Promise<VerificationResult[]> {
    this.results = [];

    console.log('🔍 开始用户数据隔离实施验证...\n');

    await this.verifyProgressStoreStructure();
    await this.verifyUserStoreIntegration();
    await this.verifyDataMigration();
    await this.verifyComponentImports();

    this.printSummary();
    return this.results;
  }

  /**
   * 验证 Progress Store 结构
   */
  private async verifyProgressStoreStructure(): Promise<void> {
    console.log('\n📦 验证 Progress Store 结构');

    const store = useProgressStore.getState();

    // 1. 检查新字段存在
    this.addResult({
      category: 'Progress Store',
      check: 'currentUserId 字段存在',
      passed: store.currentUserId !== undefined,
      message: store.currentUserId !== undefined ? '✅ currentUserId 字段存在' : '❌ currentUserId 字段缺失',
    });

    this.addResult({
      category: 'Progress Store',
      check: 'progressByUser 字段存在',
      passed: store.progressByUser !== undefined,
      message: store.progressByUser !== undefined ? '✅ progressByUser 字段存在' : '❌ progressByUser 字段缺失',
    });

    // 2. 检查旧字段已移除
    this.addResult({
      category: 'Progress Store',
      check: '旧字段 words 已移除（顶层）',
      passed: (store as any).words === undefined,
      message: (store as any).words === undefined ? '✅ 旧字段 words 已移除' : '❌ 旧字段 words 仍然存在',
    });

    this.addResult({
      category: 'Progress Store',
      check: '旧字段 userStats 已移除（顶层）',
      passed: (store as any).userStats === undefined,
      message: (store as any).userStats === undefined ? '✅ 旧字段 userStats 已移除' : '❌ 旧字段 userStats 仍然存在',
    });

    this.addResult({
      category: 'Progress Store',
      check: '旧字段 settings 已移除（顶层）',
      passed: (store as any).settings === undefined,
      message: (store as any).settings === undefined ? '✅ 旧字段 settings 已移除' : '❌ 旧字段 settings 仍然存在',
    });

    // 3. 检查新方法存在
    this.addResult({
      category: 'Progress Store',
      check: 'switchUser 方法存在',
      passed: typeof store.switchUser === 'function',
      message: typeof store.switchUser === 'function' ? '✅ switchUser 方法存在' : '❌ switchUser 方法缺失',
    });

    this.addResult({
      category: 'Progress Store',
      check: 'getCurrentProgress 方法存在',
      passed: typeof store.getCurrentProgress === 'function',
      message: typeof store.getCurrentProgress === 'function' ? '✅ getCurrentProgress 方法存在' : '❌ getCurrentProgress 方法缺失',
    });

    // 4. 检查 selector hooks
    this.addResult({
      category: 'Progress Store',
      check: 'useWords selector hook 存在',
      passed: typeof useWords === 'function',
      message: '✅ useWords selector hook 可用',
    });
  }

  /**
   * 验证 User Store 集成
   */
  private async verifyUserStoreIntegration(): Promise<void> {
    console.log('\n👤 验证 User Store 集成');

    const userStore = useUserStore.getState();
    const progressStore = useProgressStore.getState();

    // 1. 检查 setCurrentUser 方法是否更新 Progress Store
    const users = userStore.users;
    if (users.length > 0) {
      const testUser = users[0];
      userStore.setCurrentUser(testUser.id);

      this.addResult({
        category: 'User Store',
        check: 'setCurrentUser 更新 Progress Store.currentUserId',
        passed: progressStore.currentUserId === testUser.id,
        message: progressStore.currentUserId === testUser.id
          ? `✅ setCurrentUser 正确更新 currentUserId 为 ${testUser.id}`
          : `❌ currentUserId 未正确更新（预期: ${testUser.id}, 实际: ${progressStore.currentUserId}）`,
      });
    } else {
      this.addResult({
        category: 'User Store',
        check: 'setCurrentUser 更新 Progress Store.currentUserId',
        passed: false,
        message: '⚠️ 跳过：没有可用的测试用户',
      });
    }

    // 2. 检查 Session Store 是否在用户切换时重置
    const sessionStore = useSessionStore.getState();
    this.addResult({
      category: 'User Store',
      check: 'Session Store 在用户切换时重置',
      passed: sessionStore.queue.length === 0 && sessionStore.stars === 0,
      message: sessionStore.queue.length === 0 && sessionStore.stars === 0
        ? '✅ Session Store 已重置'
        : '❌ Session Store 未重置',
    });
  }

  /**
   * 验证数据迁移逻辑
   */
  private async verifyDataMigration(): Promise<void> {
    console.log('\n🔄 验证数据迁移逻辑');

    // 1. 检查是否有迁移函数
    const hasMigrateFunction = typeof (useProgressStore.getState() as any).persist?.migrate === 'function';

    this.addResult({
      category: 'Data Migration',
      check: 'Progress Store 持久化配置包含迁移函数',
      passed: hasMigrateFunction,
      message: hasMigrateFunction ? '✅ 迁移函数存在' : '❌ 迁移函数缺失',
    });

    // 2. 检查版本号
    const store = useProgressStore.getState();
    const hasVersion = (store as any).persist?.version !== undefined;

    this.addResult({
      category: 'Data Migration',
      check: 'Progress Store 版本号已设置',
      passed: hasVersion,
      message: hasVersion ? '✅ 版本号已设置' : '❌ 版本号未设置',
      details: { version: (store as any).persist?.version },
    });
  }

  /**
   * 验证组件导入
   */
  private async verifyComponentImports(): Promise<void> {
    console.log('\n🔧 验证组件导入');

    // 注意：这个检查在运行时无法完全验证，需要编译时检查
    // 这里只做基本的可用性检查

    const store = useProgressStore.getState();

    // 1. 检查 selector hooks 是否返回正确的默认值
    const getCurrentProgress = store.getCurrentProgress;
    const defaultProgress = getCurrentProgress();

    this.addResult({
      category: 'Component Imports',
      check: 'getCurrentProgress 返回有效的默认值',
      passed: defaultProgress === null || typeof defaultProgress === 'object',
      message: defaultProgress === null
        ? '✅ getCurrentProgress 返回 null（无当前用户）'
        : '✅ getCurrentProgress 返回对象',
    });

    // 2. 检查 Progress Store 方法是否可用
    const methods = [
      'setWords',
      'updateWordMastery',
      'updateUserStats',
      'setCurrentCategory',
      'updateSettings',
      'resetProgress',
      'switchUser',
      'getCurrentProgress',
      'loadFromCloud',
      'mergeCloudData',
      'syncToCloud',
    ];

    const missingMethods = methods.filter(m => typeof (store as any)[m] !== 'function');

    this.addResult({
      category: 'Component Imports',
      check: '所有 Progress Store 方法可用',
      passed: missingMethods.length === 0,
      message: missingMethods.length === 0
        ? `✅ 所有 ${methods.length} 个方法可用`
        : `❌ 缺失 ${missingMethods.length} 个方法: ${missingMethods.join(', ')}`,
      details: { missingMethods },
    });
  }

  /**
   * 添加验证结果
   */
  private addResult(result: VerificationResult): void {
    this.results.push(result);
    console.log(result.message);
  }

  /**
   * 打印验证摘要
   */
  private printSummary(): void {
    console.log('\n========================================');
    console.log('验证摘要');
    console.log('========================================');

    const passed = this.results.filter((r) => r.passed).length;
    const total = this.results.length;

    console.log(`总验证数: ${total}`);
    console.log(`通过: ${passed}`);
    console.log(`失败: ${total - passed}`);
    console.log(`通过率: ${((passed / total) * 100).toFixed(1)}%`);

    // 按类别分组
    const byCategory: Record<string, VerificationResult[]> = {};
    this.results.forEach((r) => {
      if (!byCategory[r.category]) {
        byCategory[r.category] = [];
      }
      byCategory[r.category].push(r);
    });

    console.log('\n按类别统计:');
    Object.entries(byCategory).forEach(([category, results]) => {
      const passed = results.filter((r) => r.passed).length;
      console.log(`  ${category}: ${passed}/${results.length} 通过`);
    });

    console.log('========================================\n');
  }

  /**
   * 生成详细报告
   */
  generateReport(): string {
    const lines: string[] = [];

    lines.push('========================================');
    lines.push('用户数据隔离实施验证报告');
    lines.push('========================================');
    lines.push('');

    const passed = this.results.filter((r) => r.passed).length;
    const total = this.results.length;

    lines.push(`总验证数: ${total}`);
    lines.push(`通过: ${passed}`);
    lines.push(`失败: ${total - passed}`);
    lines.push(`通过率: ${((passed / total) * 100).toFixed(1)}%`);
    lines.push('');

    lines.push('详细结果:');
    lines.push('');

    // 按类别分组
    const byCategory: Record<string, VerificationResult[]> = {};
    this.results.forEach((r) => {
      if (!byCategory[r.category]) {
        byCategory[r.category] = [];
      }
      byCategory[r.category].push(r);
    });

    Object.entries(byCategory).forEach(([category, results]) => {
      lines.push(`【${category}】`);
      results.forEach((r) => {
        const icon = r.passed ? '✅' : '❌';
        lines.push(`  ${icon} ${r.check}`);
        if (!r.passed && r.details) {
          lines.push(`     详情: ${JSON.stringify(r.details)}`);
        }
      });
      lines.push('');
    });

    lines.push('========================================');

    return lines.join('\n');
  }
}

/**
 * 运行验证的便捷函数
 */
export async function runIsolationVerification(): Promise<VerificationResult[]> {
  const verifier = new IsolationImplementationVerifier();
  return await verifier.runAllVerifications();
}

/**
 * 生成验证报告的便捷函数
 */
export async function generateVerificationReport(): Promise<string> {
  const verifier = new IsolationImplementationVerifier();
  await verifier.runAllVerifications();
  return verifier.generateReport();
}
