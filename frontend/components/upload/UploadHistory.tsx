'use client';

import { useEffect, useState } from 'react';
import type { UploadHistory } from '@/types/upload';

export default function UploadHistory() {
  const [history, setHistory] = useState<UploadHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);

      // 使用 basePath 支持 /english 路径
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english';
      const response = await fetch(`${basePath}/api/words/history?limit=10`);
      const data = await response.json();

      if (data.success) {
        setHistory(data.history);
      } else {
        setError(data.error || '加载失败');
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;

    return date.toLocaleDateString('zh-CN');
  };

  const getMethodLabel = (method: string) => {
    return method === 'template' ? '📝 模板' : '📋 JSON';
  };

  const getMethodColor = (method: string) => {
    return method === 'template' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>{error}</p>
        <button
          onClick={fetchHistory}
          className="mt-2 text-blue-500 hover:text-blue-700 text-sm"
        >
          重试
        </button>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p className="text-4xl mb-2">📭</p>
        <p className="text-sm">还没有上传记录</p>
        <p className="text-xs mt-1">上传第一个单词单元吧！</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {history.map((record) => (
        <div
          key={record.id}
          className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-start justify-between mb-2">
            <h4 className="font-medium text-gray-900 text-sm line-clamp-1">
              {record.unitName}
            </h4>
            <span className={`px-2 py-1 rounded text-xs font-medium ${getMethodColor(record.method)}`}>
              {getMethodLabel(record.method)}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{record.wordCount} 个单词</span>
            <span>{formatDate(record.timestamp)}</span>
          </div>
        </div>
      ))}

      {history.length >= 10 && (
        <button
          onClick={() => {/* TODO: 实现加载更多 */}}
          className="w-full py-2 text-center text-sm text-blue-500 hover:text-blue-700"
        >
          查看更多
        </button>
      )}
    </div>
  );
}
