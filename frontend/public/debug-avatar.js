/**
 * Debug script to check avatar data
 */

async function debugAvatar() {
  console.log('🔍 开始调试头像数据...\n');

  // 1. 检查 localStorage 中的用户数据
  const localStorageData = localStorage.getItem('user-storage');
  if (localStorageData) {
    const parsed = JSON.parse(localStorageData);
    const currentUser = parsed.state?.currentUser;

    console.log('📦 localStorage 中的当前用户:');
    console.log('  - ID:', currentUser?.id);
    console.log('  - Username:', currentUser?.username);
    console.log('  - Avatar type:', typeof currentUser?.avatar);
    console.log('  - Avatar value:', currentUser?.avatar?.substring(0, 50) + '...');
    console.log('  - _avatarInIndexedDB:', currentUser?._avatarInIndexedDB);
    console.log('  - avatarOptions count:', currentUser?.avatarOptions?.length);
    console.log('');
  }

  // 2. 检查 IndexedDB 中的头像
  const DB_NAME = 'EngTypingDB';
  const DB_VERSION = 2;
  const STORE_NAME = 'avatars';

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('❌ 无法打开 IndexedDB:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const getAllRequest = store.getAll();

      getAllRequest.onsuccess = () => {
        const avatars = getAllRequest.result;
        console.log('📦 IndexedDB 中的头像:');
        console.log(`  - 总数: ${avatars.length}`);

        avatars.forEach((record, index) => {
          console.log(`\n  ${index + 1}. User ID: ${record.userId}`);
          console.log(`     - Avatar size: ${(record.avatar?.length / 1024).toFixed(1)} KB`);
          console.log(`     - Has original: ${!!record.originalAvatar}`);
          console.log(`     - Timestamp: ${new Date(record.timestamp).toLocaleString()}`);
        });

        console.log('\n✅ 调试完成!');
        resolve(avatars);
      };

      getAllRequest.onerror = () => {
        console.error('❌ 无法读取 IndexedDB 头像:', getAllRequest.error);
        reject(getAllRequest.error);
      };
    };
  });
}

// 使函数全局可用
window.debugAvatar = debugAvatar;

console.log('✅ 头像调试工具已加载!');
console.log('📝 运行: debugAvatar()');
