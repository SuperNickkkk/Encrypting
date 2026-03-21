/**
 * 数据库修复工具
 *
 * 用于修复 IndexedDB 数据库问题
 * 在浏览器控制台中运行这些函数
 */

/**
 * 删除并重建数据库
 * 运行此函数后刷新页面
 */
export async function rebuildDatabase() {
  const DB_NAME = 'EngTypingDB';

  console.log('🗑️ 正在删除数据库:', DB_NAME);

  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);

    request.onsuccess = () => {
      console.log('✅ 数据库已删除');
      console.log('🔄 请刷新页面以重建数据库');
      console.log('💡 或者等待 3 秒自动刷新...');
      setTimeout(() => {
        location.reload();
      }, 3000);
      resolve(true);
    };

    request.onerror = () => {
      console.error('❌ 删除数据库失败:', request.error);
      reject(request.error);
    };

    request.onblocked = () => {
      console.warn('⚠️ 删除被阻塞，请关闭其他标签页后重试');
    };
  });
}

/**
 * 检查数据库状态
 */
export async function checkDatabaseStatus() {
  const DB_NAME = 'EngTypingDB';
  const TEMP_STORE_NAME = 'temp_avatars';

  console.log('🔍 检查数据库状态...');

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onsuccess = () => {
      const db = request.result;
      console.log('✅ 数据库存在');
      console.log(`📊 版本: ${db.version}`);
      console.log(`📋 Stores: ${Array.from(db.objectStoreNames).join(', ') || '(无)'}`);

      const hasTempStore = db.objectStoreNames.contains(TEMP_STORE_NAME);
      console.log(`❓ ${TEMP_STORE_NAME} 存在: ${hasTempStore ? '✅ 是' : '❌ 否'}`);

      if (!hasTempStore) {
        console.warn('⚠️ temp_avatars store 不存在！');
        console.warn('💡 请运行 rebuildDatabase() 重建数据库');
      } else {
        // 检查 temp_avatars 中的数据
        try {
          const transaction = db.transaction([TEMP_STORE_NAME], 'readonly');
          const store = transaction.objectStore(TEMP_STORE_NAME);
          const countRequest = store.count();

          countRequest.onsuccess = () => {
            console.log(`📦 temp_avatars 中的记录数: ${countRequest.result}`);
            db.close();
            resolve({ ok: true, count: countRequest.result });
          };
        } catch (error) {
          console.error('❌ 读取 temp_avatars 失败:', error);
          db.close();
          reject(error);
        }
      }

      db.close();
      resolve({ ok: true });
    };

    request.onerror = () => {
      console.error('❌ 数据库不存在或无法访问');
      reject(request.error);
    };
  });
}

/**
 * 清空 temp_avatars store
 */
export async function clearTempAvatars() {
  const DB_NAME = 'EngTypingDB';
  const TEMP_STORE_NAME = 'temp_avatars';

  console.log('🧹 清空 temp_avatars...');

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);

    request.onsuccess = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(TEMP_STORE_NAME)) {
        console.error('❌ temp_avatars store 不存在');
        db.close();
        reject(new Error('temp_avatars store does not exist'));
        return;
      }

      const transaction = db.transaction([TEMP_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const clearRequest = store.clear();

      clearRequest.onsuccess = () => {
        console.log('✅ temp_avatars 已清空');
        db.close();
        resolve(true);
      };

      clearRequest.onerror = () => {
        console.error('❌ 清空失败:', clearRequest.error);
        db.close();
        reject(clearRequest.error);
      };
    };

    request.onerror = () => {
      console.error('❌ 打开数据库失败:', request.error);
      reject(request.error);
    };
  });
}

// 将函数暴露到全局（用于浏览器控制台）
if (typeof window !== 'undefined') {
  (window as any).fixDB = {
    rebuild: rebuildDatabase,
    check: checkDatabaseStatus,
    clear: clearTempAvatars,
  };

  console.log('💡 数据库修复工具已加载！');
  console.log('🔧 可用命令:');
  console.log('  - fixDB.rebuild()  删除并重建数据库');
  console.log('  - fixDB.check()    检查数据库状态');
  console.log('  - fixDB.clear()    清空 temp_avatars');
}

export default {
  rebuildDatabase,
  checkDatabaseStatus,
  clearTempAvatars,
};
