/**
 * Utility script to manually clear temp avatars from IndexedDB
 *
 * Usage:
 * 1. Open browser console
 * 2. Run: clearAllTempAvatars()
 */

async function clearAllTempAvatars() {
  const DB_NAME = 'EngTypingDB';
  const DB_VERSION = 2;
  const TEMP_STORE_NAME = 'temp_avatars';

  console.log('🧹 Starting to clear temp avatars...');

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('❌ Failed to open IndexedDB:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction([TEMP_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const cursorRequest = store.openCursor();

      let deleted = 0;
      let scanned = 0;

      cursorRequest.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          scanned++;
          const key = cursor.key;
          console.log(`🔍 Scanning: ${key}`);

          if (key.startsWith('onboarding_temp_')) {
            console.log(`   🗑️  Deleting: ${key}`);
            cursor.delete();
            deleted++;
          }
          cursor.continue();
        } else {
          console.log(`\n✅ Scanned ${scanned} records, deleted ${deleted} temp avatars`);
          resolve({ scanned, deleted });
        }
      };

      cursorRequest.onerror = () => {
        console.error('❌ Failed to clear temp avatars:', cursorRequest.error);
        reject(cursorRequest.error);
      };
    };
  });
}

async function listAllTempAvatars() {
  const DB_NAME = 'EngTypingDB';
  const DB_VERSION = 2;
  const TEMP_STORE_NAME = 'temp_avatars';

  console.log('📋 Listing all temp avatars...');

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('❌ Failed to open IndexedDB:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction([TEMP_STORE_NAME], 'readonly');
      const store = transaction.objectStore(TEMP_STORE_NAME);
      const cursorRequest = store.openCursor();

      const avatars = [];

      cursorRequest.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          avatars.push({
            key: cursor.key,
            timestamp: cursor.value.timestamp,
            index: cursor.value.index,
          });
          cursor.continue();
        } else {
          console.log(`\n✅ Total: ${avatars.length} avatars`);
          console.table(avatars);
          resolve(avatars);
        }
      };

      cursorRequest.onerror = () => {
        console.error('❌ Failed to list temp avatars:', cursorRequest.error);
        reject(cursorRequest.error);
      };
    };
  });
}

// Make functions available globally
window.clearAllTempAvatars = clearAllTempAvatars;
window.listAllTempAvatars = listAllTempAvatars;

console.log('✅ Temp avatar utilities loaded!');
console.log('📝 Available commands:');
console.log('  - clearAllTempAvatars() - Clear all onboarding temp avatars');
console.log('  - listAllTempAvatars() - List all temp avatars');
