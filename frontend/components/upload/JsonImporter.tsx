'use client';

import { useState } from 'react';
import type { WordInput, WordImportTemplate, UploadResponse } from '@/types/upload';

interface JsonImporterProps {
  onSuccess: () => void;
}

export default function JsonImporter({ onSuccess }: JsonImporterProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [preview, setPreview] = useState<WordImportTemplate | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 默认模板示例
  const defaultTemplate: WordImportTemplate = {
    unitName: '示例单元 - 水果单词',
    description: '这是一个示例模板，你可以修改后使用',
    words: [
      {
        word: 'apple',
        ipa: '/ˈæpl/',
        chinese: '苹果',
        example: 'I like to eat apples.',
        difficultyLevel: 1,
      },
      {
        word: 'banana',
        ipa: '/bəˈnɑːnə/',
        chinese: '香蕉',
        example: 'Monkeys love bananas.',
        difficultyLevel: 1,
      },
    ],
  };

  const loadTemplate = () => {
    setJsonInput(JSON.stringify(defaultTemplate, null, 2));
    setPreview(defaultTemplate);
    setValidationError(null);
  };

  const validateJson = (): boolean => {
    setValidationError(null);
    setPreview(null);

    if (!jsonInput.trim()) {
      setValidationError('请输入 JSON 数据');
      return false;
    }

    try {
      const parsed = JSON.parse(jsonInput);
      const template = parsed as WordImportTemplate;

      // 验证必需字段
      if (!template.unitName || typeof template.unitName !== 'string') {
        setValidationError('缺少或无效的 unitName 字段');
        return false;
      }

      if (!Array.isArray(template.words)) {
        setValidationError('words 必须是数组');
        return false;
      }

      if (template.words.length === 0) {
        setValidationError('words 数组不能为空');
        return false;
      }

      // 验证每个单词
      for (let i = 0; i < template.words.length; i++) {
        const word = template.words[i];
        if (!word.word || typeof word.word !== 'string') {
          setValidationError(`第 ${i + 1} 个单词缺少 word 字段`);
          return false;
        }
        if (!word.chinese || typeof word.chinese !== 'string') {
          setValidationError(`第 ${i + 1} 个单词缺少 chinese 字段`);
          return false;
        }
      }

      setPreview(template);
      return true;
    } catch (error) {
      setValidationError('JSON 格式错误：' + (error as Error).message);
      return false;
    }
  };

  const handleJsonChange = (value: string) => {
    setJsonInput(value);
    setValidationError(null);
    setPreview(null);
    setMessage(null);

    // 自动验证（延迟执行）
    if (value.trim()) {
      const timer = setTimeout(() => {
        try {
          const parsed = JSON.parse(value);
          if (parsed.unitName && Array.isArray(parsed.words)) {
            setPreview(parsed);
          }
        } catch {
          // 忽略解析错误，等待用户完成输入
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateJson()) {
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      // 使用 basePath 支持 /english 路径
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english';
      const response = await fetch(`${basePath}/api/words`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...preview,
          method: 'json',
        }),
      });

      const data: UploadResponse = await response.json();

      if (data.success) {
        setMessage({
          type: 'success',
          text: `成功上传 ${data.wordCount} 个单词到单元 "${preview?.unitName}"`,
        });

        // Clear input
        setJsonInput('');
        setPreview(null);

        // Notify parent to refresh history
        onSuccess();
      } else {
        setMessage({
          type: 'error',
          text: data.error || '上传失败，请重试',
        });
      }
    } catch (error) {
      console.error('Upload error:', error);
      setMessage({
        type: 'error',
        text: '网络错误，请检查连接后重试',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Template Helper */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-blue-900">📋 JSON 格式模板</h4>
            <p className="text-sm text-blue-700 mt-1">
              不确定格式？点击按钮加载示例模板
            </p>
          </div>
          <button
            type="button"
            onClick={loadTemplate}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
          >
            加载模板
          </button>
        </div>
      </div>

      {/* JSON Input */}
      <div>
        <label htmlFor="jsonInput" className="block text-sm font-medium text-gray-700 mb-2">
          JSON 数据 <span className="text-red-500">*</span>
        </label>
        <textarea
          id="jsonInput"
          value={jsonInput}
          onChange={(e) => handleJsonChange(e.target.value)}
          placeholder={`{
  "unitName": "第一课 - 动物单词",
  "description": "动物类词汇学习",
  "words": [
    {
      "word": "cat",
      "ipa": "/kæt/",
      "chinese": "猫",
      "example": "The cat is cute.",
      "difficultyLevel": 1
    }
  ]
}`}
          rows={12}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
          required
        />

        {/* Validation Error */}
        {validationError && (
          <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
            ⚠️ {validationError}
          </div>
        )}
      </div>

      {/* Preview */}
      {preview && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h4 className="font-medium text-green-900 mb-3">✅ 预览</h4>
          <div className="text-sm text-green-800 space-y-1">
            <p><strong>单元名称：</strong>{preview.unitName}</p>
            {preview.description && (
              <p><strong>描述：</strong>{preview.description}</p>
            )}
            <p><strong>单词数量：</strong>{preview.words.length}</p>
            <div className="mt-2">
              <strong>单词列表：</strong>
              <ul className="ml-4 mt-1 space-y-1">
                {preview.words.slice(0, 5).map((word, i) => (
                  <li key={i}>
                    {word.word} - {word.chinese}
                    {word.difficultyLevel && ` (${word.difficultyLevel}⭐)`}
                  </li>
                ))}
                {preview.words.length > 5 && (
                  <li className="text-gray-500">... 还有 {preview.words.length - 5} 个单词</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Message */}
      {message && (
        <div
          className={`p-4 rounded-md ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Submit Button */}
      <div className="flex justify-end space-x-3">
        <button
          type="submit"
          disabled={isSubmitting || !preview}
          className={`px-6 py-3 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors font-medium ${
            isSubmitting || !preview ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {isSubmitting ? '上传中...' : preview ? `上传 ${preview.words.length} 个单词` : '等待有效 JSON'}
        </button>
      </div>
    </form>
  );
}
