'use client';

import { useState } from 'react';
import TemplateForm from '@/components/upload/TemplateForm';
import JsonImporter from '@/components/upload/JsonImporter';
import UploadHistory from '@/components/upload/UploadHistory';
import { UploadMethod } from '@/types/upload';

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState<UploadMethod>('template');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleUploadSuccess = () => {
    // 刷新历史记录
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900">
            单词上传中心
          </h1>
          <p className="mt-2 text-gray-600">
            添加新单词到学习库，支持模板填写和 JSON 批量导入
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('template')}
                className={`${
                  activeTab === 'template'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
              >
                📝 模板填写
              </button>
              <button
                onClick={() => setActiveTab('json')}
                className={`${
                  activeTab === 'json'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
              >
                📋 JSON 导入
              </button>
            </nav>
          </div>
        </div>

        {/* Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Upload Area */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              {activeTab === 'template' ? (
                <TemplateForm onSuccess={handleUploadSuccess} />
              ) : (
                <JsonImporter onSuccess={handleUploadSuccess} />
              )}
            </div>
          </div>

          {/* Sidebar - Upload History */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                📚 上传历史
              </h2>
              <UploadHistory key={refreshKey} />
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            💡 使用提示
          </h3>
          <div className="space-y-2 text-sm text-blue-800">
            <p>
              <strong>模板填写：</strong>适合添加少量单词，通过表单逐个填写详细信息。
            </p>
            <p>
              <strong>JSON 导入：</strong>适合批量导入，可从 Excel 等工具导出为 JSON 格式后粘贴。
            </p>
            <p>
              <strong>单元管理：</strong>每次上传会创建一个独立单元，方便按课程或章节管理单词。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
