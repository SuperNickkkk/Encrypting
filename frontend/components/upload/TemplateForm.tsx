'use client';

import { useState } from 'react';
import { Combobox } from '@/components/ui/Combobox';
import { useUnits } from '@/hooks/useUnits';
import { useCategories } from '@/hooks/useCategories';
import type { WordInput, UploadResponse } from '@/types/upload';

interface TemplateFormProps {
  onSuccess: () => void;
}

export default function TemplateForm({ onSuccess }: TemplateFormProps) {
  const [unitName, setUnitName] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [unitDescription, setUnitDescription] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('custom');
  const [words, setWords] = useState<WordInput[]>([createEmptyWord()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { units, isLoading: isLoadingUnits } = useUnits();
  const { categories, isLoading: isLoadingCategories } = useCategories();

  // 与 data-loader.tsx 保持一致的 basePath 检测
  function getBasePath(): string {
    const envBasePath = process.env.NEXT_PUBLIC_BASE_PATH;
    if (envBasePath) return envBasePath;

    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      const path = window.location.pathname;

      if (hostname === '43.129.207.178' && path.startsWith('/english/')) {
        return '/english';
      }
      if (path.startsWith('/english')) {
        return '/english';
      }
    }
    return '';
  }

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
    if (!selectedUnitId && !unitName.trim()) {
      setMessage({ type: 'error', text: '请选择现有单元或输入新单元名称' });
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
      const basePath = getBasePath();
      const response = await fetch(`${basePath}/api/words`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...(selectedUnitId
            ? { unitId: selectedUnitId }  // 追加到现有单元
            : { unitName: unitName.trim(), unitDescription: unitDescription.trim() || undefined }),  // 创建新单元
          method: 'template',
          categoryId: selectedCategoryId,  // 添加分类ID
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
        const isAppend = data.mode === 'append';
        const totalWords = data.totalWords || data.wordCount;

        let successText = '';
        if (data.rejectedWords && data.rejectedWords.length > 0) {
          const rejectedList = data.rejectedWords.map(w => w.word).join(', ');
          successText = `⚠️ 上传完成，但 ${data.rejectedWords.length} 个单词因重复被跳过\n${isAppend
            ? `成功追加 ${data.wordCount} 个单词到单元`
            : `成功创建单元并上传 ${data.wordCount} 个单词`
          }${isAppend ? `，该单元现在共有 ${totalWords} 个单词` : ''
          }\n被跳过：${rejectedList}`;
        } else {
          successText = isAppend
            ? `✅ 成功追加 ${data.wordCount} 个单词到单元\n该单元现在共有 ${totalWords} 个单词`
            : `✅ 成功创建单元并上传 ${data.wordCount} 个单词`;
        }

        setMessage({
          type: 'success',
          text: successText,
        });

        // Reset form
        setSelectedUnitId('');
        setUnitName('');
        setUnitDescription('');
        setSelectedCategoryId('custom');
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

  const handleUnitChange = (value: string) => {
    // Check if the value matches an existing unit ID
    const matchedUnit = units.find(u => u.value === value);
    if (matchedUnit) {
      setSelectedUnitId(value);
      setUnitName(''); // Clear unit name when selecting existing unit
    } else {
      setUnitName(value);
      setSelectedUnitId(''); // Clear unit ID when entering new name
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 分类选择 */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">单词分类</h3>

        <div>
          <label htmlFor="categorySelect" className="block text-sm font-medium text-gray-700">
            选择分类 <span className="text-red-500">*</span>
          </label>
          <p className="text-xs text-gray-500 mt-1 mb-2">
            选择单词所属的分类，用于后续按分类学习
          </p>
          <Combobox
            id="categorySelect"
            options={categories}
            value={selectedCategoryId}
            onChange={setSelectedCategoryId}
            placeholder={isLoadingCategories ? '加载中...' : '选择分类...'}
            allowCustomValue={false}
            disabled={isLoadingCategories}
          />
        </div>

        {/* 显示选中的分类信息 */}
        {selectedCategoryId && (
          <div className="bg-purple-50 border border-purple-200 rounded-md p-3">
            <p className="text-sm text-purple-800">
              📚 单词将归类到：<strong>{categories.find(c => c.value === selectedCategoryId)?.label || '自定义'}</strong>
            </p>
          </div>
        )}
      </div>

      {/* Unit Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">单元信息</h3>

        <div>
          <label htmlFor="unitSelect" className="block text-sm font-medium text-gray-700">
            选择单元 <span className="text-red-500">*</span>
          </label>
          <p className="text-xs text-gray-500 mt-1 mb-2">
            从列表中选择现有单元（追加模式）或输入新单元名称（创建模式）
          </p>
          <Combobox
            id="unitSelect"
            options={units}
            value={selectedUnitId || unitName}
            onChange={handleUnitChange}
            placeholder={isLoadingUnits ? '加载中...' : '选择或输入单元名称...'}
            allowCustomValue={true}
            disabled={isLoadingUnits}
          />
        </div>

        {/* 只在创建新单元时显示描述字段 */}
        {!selectedUnitId && (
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
        )}

        {/* 显示当前模式指示 */}
        {selectedUnitId && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <p className="text-sm text-blue-800">
              📌 <strong>追加模式：</strong>单词将被添加到现有单元中
            </p>
          </div>
        )}
        {unitName && !selectedUnitId && (
          <div className="bg-green-50 border border-green-200 rounded-md p-3">
            <p className="text-sm text-green-800">
              ✨ <strong>创建模式：</strong>将创建新单元
            </p>
          </div>
        )}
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
          className={`p-4 rounded-md whitespace-pre-line ${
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
          {isSubmitting
            ? '上传中...'
            : selectedUnitId
            ? `追加 ${words.length} 个单词`
            : `创建单元并上传 ${words.length} 个单词`
          }
        </button>
      </div>
    </form>
  );
}
