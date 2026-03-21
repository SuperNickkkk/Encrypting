'use client';

/**
 * IndexedDB 调试面板
 * 仅在开发模式下显示
 */

import { useState, useEffect } from 'react';
import { indexedDBManager } from '@/lib/indexed-db';

export function IndexedDBDebugPanel() {
  const [dbInfo, setDbInfo] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);

  const checkDB = async () => {
    try {
      const request = indexedDB.open('EngTypingDB', 2);
      request.onsuccess = () => {
        const db = request.result;
        const stores = Array.from(db.objectStoreNames);

        const transaction = db.transaction(['temp_avatars'], 'readonly');
        const store = transaction.objectStore('temp_avatars');
        const countReq = store.count();

        countReq.onsuccess = () => {
          const getAllReq = store.getAll();
          getAllReq.onsuccess = () => {
            setDbInfo({
              stores,
              tempAvatarCount: countReq.result,
              tempAvatars: getAllReq.result,
            });
          };
        };

        db.close();
      };

      request.onerror = () => {
        console.error('❌ 无法打开数据库:', request.error);
        setDbInfo({ error: request.error?.message });
      };
    } catch (error) {
      console.error('❌ 检查数据库失败:', error);
    }
  };

  const clearDB = async () => {
    try {
      await indexedDBManager.clearTempAvatars();
      alert('✅ temp_avatars 已清理');
      checkDB();
    } catch (error) {
      alert('❌ 清理失败: ' + error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkDB();
      const interval = setInterval(checkDB, 2000); // 每2秒刷新
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: 10,
      right: 10,
      zIndex: 9999,
      fontFamily: 'monospace',
      fontSize: '12px',
    }}>
      {isOpen ? (
        <div style={{
          background: 'rgba(0,0,0,0.9)',
          color: '#0f0',
          padding: '15px',
          borderRadius: '8px',
          minWidth: '400px',
          maxHeight: '400px',
          overflow: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <strong>IndexedDB 调试面板</strong>
            <button onClick={() => setIsOpen(false)}>✕</button>
          </div>

          {dbInfo ? (
            <>
              <div style={{ marginBottom: '10px' }}>
                <strong>Stores:</strong> {dbInfo.stores?.join(', ') || 'None'}
              </div>

              <div style={{ marginBottom: '10px' }}>
                <strong>temp_avatars 数量:</strong> {dbInfo.tempAvatarCount || 0}
              </div>

              {dbInfo.tempAvatars && dbInfo.tempAvatars.length > 0 && (
                <div style={{ marginBottom: '10px' }}>
                  <strong>头像列表:</strong>
                  <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
                    {dbInfo.tempAvatars.map((av: any) => (
                      <li key={av.key}>
                        #{av.index}: {(av.avatar.length / 1024).toFixed(1)} KB
                        ({new Date(av.timestamp).toLocaleTimeString()})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {dbInfo.error && (
                <div style={{ color: '#f00', marginBottom: '10px' }}>
                  <strong>错误:</strong> {dbInfo.error}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={checkDB} style={{ padding: '5px 10px' }}>
                  🔄 刷新
                </button>
                <button onClick={clearDB} style={{ padding: '5px 10px', background: '#f00', color: '#fff' }}>
                  🗑️ 清理
                </button>
              </div>
            </>
          ) : (
            <div>加载中...</div>
          )}
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            padding: '10px',
            background: 'rgba(0,0,0,0.7)',
            color: '#0f0',
            border: '1px solid #0f0',
            borderRadius: '5px',
            cursor: 'pointer',
          }}
        >
          🔍 IndexedDB
        </button>
      )}
    </div>
  );
}
