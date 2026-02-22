/**
 * 快速修复脚本
 * 在浏览器控制台粘贴并运行此脚本
 */

(async function fixAvatarDatabase() {
  const DB_NAME = 'EngTypingDB';
  const DB_VERSION = 2;
  const TEMP_STORE_NAME = 'temp_avatars';

  console.log('🔧 开始修复头像数据库...');

  // 步骤 1：删除旧数据库
  console.log('🗑️ 步骤 1/3: 删除旧数据库...');
  await new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => {
      console.log('✅ 旧数据库已删除');
      resolve(true);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => {
      console.warn('⚠️ 删除被阻塞，请关闭其他标签页');
      reject(new Error('Blocked'));
    };
  });

  // 步骤 2：创建新数据库
  console.log('📝 步骤 2/3: 创建新数据库...');
  await new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      console.log(`🔄 升级数据库: ${event.oldVersion} → ${DB_VERSION}`);

      // 创建 avatars store
      if (!db.objectStoreNames.contains('avatars')) {
        db.createObjectStore('avatars', { keyPath: 'userId' });
        console.log('✅ 创建 avatars store');
      }

      // 创建 temp_avatars store
      if (!db.objectStoreNames.contains(TEMP_STORE_NAME)) {
        const tempStore = db.createObjectStore(TEMP_STORE_NAME, { keyPath: 'key' });
        tempStore.createIndex('timestamp', 'timestamp', { unique: false });
        tempStore.createIndex('index', 'index', { unique: false });
        console.log('✅ 创建 temp_avatars store');
      }

      console.log('📋 可用 stores:', Array.from(db.objectStoreNames));
    };

    req.onsuccess = () => {
      const db = req.result;
      console.log(`✅ 数据库创建成功 (版本: ${db.version})`);
      console.log('📋 Stores:', Array.from(db.objectStoreNames));
      db.close();
      resolve(true);
    };

    req.onerror = () => reject(req.error);
  });

  // 步骤 3：验证
  console.log('🔍 步骤 3/3: 验证数据库...');
  await new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onsuccess = () => {
      const db = req.result;
      const hasTempStore = db.objectStoreNames.contains(TEMP_STORE_NAME);
      console.log(`✅ temp_avatars store ${hasTempStore ? '存在 ✅' : '不存在 ❌'}`);
      console.log('📊 最终状态:');
      console.log(`   - 版本: ${db.version}`);
      console.log(`   - Stores: ${Array.from(db.objectStoreNames).join(', ')}`);
      db.close();

      if (hasTempStore) {
        console.log('');
        console.log('🎉 修复成功！请刷新页面测试。');
        console.log('💡 提示：生成头像后刷新页面，头像应该会自动恢复');
      } else {
        console.error('❌ 修复失败：temp_avatars store 仍未创建');
      }

      resolve(true);
    };
    req.onerror = () => reject(req.error);
  });

  console.log('');
  console.log('🔄 3秒后自动刷新页面...');
  setTimeout(() => location.reload(), 3000);
})();
