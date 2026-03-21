/**
 * IndexedDB 测试工具
 * 用于调试和验证临时头像存储
 */

import { indexedDBManager } from '@/lib/indexed-db';

export async function testIndexedDB() {
  console.log('========================================');
  console.log('🧪 IndexedDB 测试开始');
  console.log('========================================');

  try {
    // 1. 清理旧数据
    console.log('\n1️⃣ 清理旧数据...');
    await indexedDBManager.clearTempAvatars();

    // 2. 保存测试数据
    console.log('\n2️⃣ 保存测试头像...');
    const testAvatar1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await indexedDBManager.saveTempAvatar(0, testAvatar1, { gender: 'male', age: 6 }, 'zootopia-cute');
    console.log('✅ 头像 #0 保存成功');

    const testAvatar2 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await indexedDBManager.saveTempAvatar(1, testAvatar2, { gender: 'female', age: 8 }, 'zootopia-cool');
    console.log('✅ 头像 #1 保存成功');

    // 3. 读取测试数据
    console.log('\n3️⃣ 读取测试头像...');
    const avatars = await indexedDBManager.getAllTempAvatars();
    console.log(`✅ 读取到 ${avatars.length} 个头像:`, avatars);

    // 4. 验证数据
    console.log('\n4️⃣ 验证数据...');
    if (avatars.length === 2) {
      console.log('✅ 数据数量正确');
    } else {
      console.error('❌ 数据数量错误，预期 2，实际', avatars.length);
    }

    if (avatars[0].index === 0 && avatars[1].index === 1) {
      console.log('✅ 索引正确');
    } else {
      console.error('❌ 索引错误:', avatars.map(a => a.index));
    }

    console.log('\n========================================');
    console.log('✅ 测试完成');
    console.log('========================================');

    return true;
  } catch (error) {
    console.error('\n========================================');
    console.error('❌ 测试失败:', error);
    console.error('========================================');
    return false;
  }
}

/**
 * 在浏览器控制台中手动测试
 */
export async function manualTest() {
  console.log('🧪 手动测试模式');

  // 检查 IndexedDB 状态
  const request = indexedDB.open('EngTypingDB', 2);
  request.onsuccess = () => {
    const db = request.result;
    console.log('✅ 数据库打开成功');
    console.log('📋 Object Stores:', Array.from(db.objectStoreNames));

    // 检查 temp_avatars store
    if (db.objectStoreNames.contains('temp_avatars')) {
      console.log('✅ temp_avatars store 存在');

      const transaction = db.transaction(['temp_avatars'], 'readonly');
      const store = transaction.objectStore('temp_avatars');
      const countReq = store.count();

      countReq.onsuccess = () => {
        console.log(`📦 temp_avatars 中有 ${countReq.result} 条记录`);

        const getAllReq = store.getAll();
        getAllReq.onsuccess = () => {
          console.log('📋 所有记录:', getAllReq.result);
        };
      };
    } else {
      console.error('❌ temp_avatars store 不存在！');
    }

    db.close();
  };

  request.onerror = () => {
    console.error('❌ 数据库打开失败:', request.error);
  };

  request.onupgradeneeded = (event) => {
    console.log('🔄 数据库需要升级:', event);
  };
}

// 将测试函数暴露到全局作用域（用于浏览器控制台）
if (typeof window !== 'undefined') {
  (window as any).testIndexedDB = testIndexedDB;
  (window as any).manualTest = manualTest;
  console.log('💡 测试函数已加载：window.testIndexedDB(), window.manualTest()');
}
