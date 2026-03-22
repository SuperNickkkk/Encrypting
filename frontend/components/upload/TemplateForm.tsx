'use client';

import { useState } from 'react';
import type { WordInput, UploadResponse } from '@/types/upload';

interface TemplateFormProps {
  onSuccess: () => void;
}

export default function TemplateForm({ onSuccess }: TemplateFormProps) {
  const [unitName, setUnitName] = useState('');
  const [unitDescription, setUnitDescription] = useState('');
  const [words, setWords] = useState<WordInput[]>([createEmptyWord()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  function createEmptyWord(): WordInput {
    return {
      word: '',
      ipa: '',
      chinese: '',
      example: '',
      difficultyLevel: 1,
    };
  }

  const addWord = () => {
    setWords([...words, createEmptyWord()]);
  };

  const removeWord = (index: number) => {
    if (words.length > 1) {
      setWords(words.filter((_, i) => i !== index));
    }
  };

  const updateWord = (index: number, field: keyof WordInput, value: string | number) => {
    const newWords = [...words];
    newWords[index] = { ...newWords[index], [field]: value };
    setWords(newWords);
  };

  const validateForm = (): boolean => {
    if (!unitName.trim()) {
      setMessage({ type: 'error', text: '请输入单元名称' });
      return false;
    }

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!word.word.trim()) {
        setMessage({ type: 'error', text: `请填写第 ${i + 1} 个单词` });
        return false;
      }
      if (!word.chinese.trim()) {
        setMessage({ type: 'error', text: `请填写第 ${i + 1} 个单词的中文释义` });
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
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
          unitName: unitName.trim(),
          unitDescription: unitDescription.trim() || undefined,
          method: 'template',
          words: words.map(w => ({
            ...w,
            word: w.word.trim(),
            ipa: w.ipa.trim(),
            chinese: w.chinese.trim(),
            example: w.example.trim(),
          })),
        }),
      });

      const data: UploadResponse = await response.json();

      if (data.success) {
        setMessage({
          type: 'success',
          text: `成功上传 ${data.wordCount} 个单词到单元 "${unitName}"`,
        });

        // Reset form
        setUnitName('');
        setUnitDescription('');
        setWords([createEmptyWord()]);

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
      {/* Unit Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">单元信息</h3>

        <div>
          <label htmlFor="unitName" className="block text-sm font-medium text-gray-700">
            单元名称 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="unitName"
            value={unitName}
            onChange={(e) => setUnitName(e.target.value)}
            placeholder="例如：第一课 - 动物单词"
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        <div>
          <label htmlFor="unitDescription" className="block text-sm font-medium text-gray-700">
            单元描述（可选）
          </label>
          <textarea
            id="unitDescription"
            value={unitDescription}
            onChange={(e) => setUnitDescription(e.target.value)}
            placeholder="简要描述这个单元的内容..."
            rows={2}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Words List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">单词列表</h3>
          <button
            type="button"
            onClick={addWord}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
          >
            + 添加单词
          </button>
        </div>

        <div className="space-y-4">
          {words.map((word, index) => (
            <div key={index} className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">单词 #{index + 1}</span>
                {words.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeWord(index)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    删除
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    单词 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={word.word}
                    onChange={(e) => updateWord(index, 'word', e.target.value)}
                    placeholder="gold"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    音标
                  </label>
                  <input
                    type="text"
                    value={word.ipa}
                    onChange={(e) => updateWord(index, 'ipa', e.target.value)}
                    placeholder="/ɡəʊld/"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    中文释义 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={word.chinese}
                    onChange={(e) => updateWord(index, 'chinese', e.target.value)}
                    placeholder="金子"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    难度等级
                  </label>
                  <select
                    value={word.difficultyLevel}
                    onChange={(e) => updateWord(index, 'difficultyLevel', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value={1}>简单 (⭐)</option>
                    <option value={2}>中等 (⭐⭐)</option>
                    <option value={3}>困难 (⭐⭐⭐)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    例句
                  </label>
                  <input
                    type="text"
                    value={word.example}
                    onChange={(e) => updateWord(index, 'example', e.target.value)}
                    placeholder="I like gold."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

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
          disabled={isSubmitting}
          className={`px-6 py-3 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors font-medium ${
            isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {isSubmitting ? '上传中...' : `上传 ${words.length} 个单词`}
        </button>
      </div>
    </form>
  );
}
