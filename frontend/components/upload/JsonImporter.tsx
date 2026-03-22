'use client';

import { useState, useEffect, useMemo } from 'react';
import { Combobox } from '@/components/ui/Combobox';
import { useUnits } from '@/hooks/useUnits';
import { useCategories } from '@/hooks/useCategories';
import type { WordInput, WordImportTemplate, UploadResponse } from '@/types/upload';

interface JsonImporterProps {
  onSuccess: () => void;
}

// 支持数组格式的 JSON
type JsonData = WordImportTemplate | WordImportTemplate[];

// 从单元名称生成分类ID
function generateCategoryIdFromUnitName(unitName: string): string {
  // 提取英文名称（去掉中文部分）
  const englishName = unitName.split('(')[0].trim();

  // 生成 ID（使用 slug 格式）
  return englishName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export default function JsonImporter({ onSuccess }: JsonImporterProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parsedData, setParsedData] = useState<WordImportTemplate[] | null>(null);
  // 多选状态：使用 Set 存储选中的单元索引
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const { units, isLoading: isLoadingUnits, refresh: refreshUnits } = useUnits();
  const { categories, isLoading: isLoadingCategories, refresh: refreshCategories } = useCategories();

  // 单元选择状态
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [unitName, setUnitName] = useState('');
  const [useJsonUnit, setUseJsonUnit] = useState(true);

  // 分类选择状态 - 直接使用单元名称作为分类
  const [selectedCategoryId, setSelectedCategoryId] = useState('custom');
  const [useJsonCategory, setUseJsonCategory] = useState(true);

  // 当前预览的单元（显示第一个选中的单元，或如果没有选中则显示第一个）
  const firstSelectedIndex = selectedIndices.size > 0 ? Array.from(selectedIndices).sort((a, b) => a - b)[0] : 0;
  const preview = parsedData?.[firstSelectedIndex] || null;

  // 自动生成分类ID（基于第一个选中的单元）
  const generatedCategoryId = useMemo(() => {
    if (preview?.unitName) {
      return generateCategoryIdFromUnitName(preview.unitName);
    }
    return 'custom';
  }, [preview?.unitName]);

  // 当选中单元改变时，自动更新分类ID
  useEffect(() => {
    if (preview && useJsonCategory) {
      setSelectedCategoryId(generatedCategoryId);
    }
    if (preview && useJsonUnit) {
      setUnitName(preview.unitName);
    }
  }, [preview, useJsonCategory, useJsonUnit, generatedCategoryId]);

  // 默认模板示例
  const defaultTemplate: WordImportTemplate = {
    unitName: '示例单元 - 水果单词',
    description: '这是一个示例模板，你可以修改后使用',
    categoryId: 'food',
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
    setParsedData([defaultTemplate]);
    setSelectedIndices(new Set([0]));
    setValidationError(null);
    setUseJsonUnit(true);
    setUseJsonCategory(true);
  };

  const validateJson = (): boolean => {
    setValidationError(null);
    setParsedData(null);

    if (!jsonInput.trim()) {
      setValidationError('请输入 JSON 数据');
      return false;
    }

    try {
      const parsed = JSON.parse(jsonInput) as JsonData;

      // 处理数组格式
      if (Array.isArray(parsed)) {
        if (parsed.length === 0) {
          setValidationError('JSON 数组不能为空');
          return false;
        }

        // 验证每个单元
        for (let i = 0; i < parsed.length; i++) {
          const unit = parsed[i];
          if (!unit.unitName || typeof unit.unitName !== 'string') {
            setValidationError(`第 ${i + 1} 个单元缺少或无效的 unitName 字段`);
            return false;
          }
          if (!Array.isArray(unit.words)) {
            setValidationError(`第 ${i + 1} 个单元的 words 必须是数组`);
            return false;
          }
          if (unit.words.length === 0) {
            setValidationError(`第 ${i + 1} 个单元的 words 数组不能为空`);
            return false;
          }
          // 验证单词
          for (let j = 0; j < unit.words.length; j++) {
            const word = unit.words[j];
            if (!word.word || typeof word.word !== 'string') {
              setValidationError(`第 ${i + 1} 个单元的第 ${j + 1} 个单词缺少 word 字段`);
              return false;
            }
            if (!word.chinese || typeof word.chinese !== 'string') {
              setValidationError(`第 ${i + 1} 个单元的第 ${j + 1} 个单词缺少 chinese 字段`);
              return false;
            }
          }
        }

        setParsedData(parsed);
        // 默认不选中任何单元
        setSelectedIndices(new Set());
        return true;
      }

      // 处理单个对象格式
      const template = parsed as WordImportTemplate;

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

      setParsedData([template]);
      setSelectedIndices(new Set([0]));
      return true;
    } catch (error) {
      setValidationError('JSON 格式错误：' + (error as Error).message);
      return false;
    }
  };

  const handleJsonChange = (value: string) => {
    setJsonInput(value);
    setValidationError(null);
    setParsedData(null);
    setSelectedIndices(new Set());
    setMessage(null);

    // 自动验证（延迟执行）
    if (value.trim()) {
      const timer = setTimeout(() => {
        try {
          const parsed = JSON.parse(value) as JsonData;

          if (Array.isArray(parsed)) {
            if (parsed.length > 0 && parsed[0].unitName && Array.isArray(parsed[0].words)) {
              setParsedData(parsed);
              setSelectedIndices(new Set());
            }
          } else if (parsed.unitName && Array.isArray(parsed.words)) {
            setParsedData([parsed]);
            setSelectedIndices(new Set([0]));
          }
        } catch {
          // 忽略解析错误
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  };

  // 切换单元选择状态
  const toggleUnitSelection = (index: number) => {
    setSelectedIndices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index); // 取消选中
      } else {
        newSet.add(index); // 添加选中
      }
      return newSet;
    });
    setValidationError(null);
    setMessage(null);
  };

  // 全选所有单元
  const selectAllUnits = () => {
    if (parsedData) {
      const allIndices = new Set(parsedData.map((_, i) => i));
      setSelectedIndices(allIndices);
    }
  };

  // 取消全选
  const deselectAllUnits = () => {
    setSelectedIndices(new Set());
  };

  // 提前创建分类（只创建被选中单元的分类）
  const ensureCategoriesExist = async () => {
    if (!parsedData || selectedIndices.size === 0) return;

    const basePath = getBasePath();
    const categoriesToCreate: string[] = [];

    // 只为选中的单元创建分类
    for (const index of selectedIndices) {
      const unit = parsedData[index];
      const catId = generateCategoryIdFromUnitName(unit.unitName);
      const exists = categories.some(c => c.value === catId);
      if (!exists) {
        categoriesToCreate.push(unit.unitName);
      }
    }

    // 批量创建分类
    for (const unitName of categoriesToCreate) {
      try {
        await fetch(`${basePath}/api/categories`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ unitName }),
        });
      } catch (error) {
        console.error('Failed to create category for unit:', unitName, error);
      }
    }

    // 刷新分类列表
    if (categoriesToCreate.length > 0) {
      await refreshCategories();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!parsedData || selectedIndices.size === 0) {
      setMessage({ type: 'error', text: '请至少选择一个单元进行上传' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      // 先确保分类存在（只为选中的单元）
      await ensureCategoriesExist();

      const basePath = getBasePath();
      const selectedUnits = Array.from(selectedIndices).sort((a, b) => a - b).map(i => parsedData![i]);

      // 批量上传所有选中的单元
      let uploadedCount = 0;
      let totalWordCount = 0;
      let failedUnits: string[] = [];
      const results: string[] = [];

      for (const unit of selectedUnits) {
        try {
          const response = await fetch(`${basePath}/api/words`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              unitName: unit.unitName.trim(),
              unitDescription: unit.description,
              method: 'json',
              categoryId: generateCategoryIdFromUnitName(unit.unitName),
              words: unit.words,
            }),
          });

          const data: UploadResponse = await response.json();

          if (data.success) {
            uploadedCount++;
            totalWordCount += data.wordCount || 0;
            results.push(`✅ ${unit.unitName}: ${data.wordCount} 个单词`);
          } else {
            failedUnits.push(unit.unitName);
            results.push(`❌ ${unit.unitName}: ${data.error}`);
          }
        } catch (error) {
          failedUnits.push(unit.unitName);
          results.push(`❌ ${unit.unitName}: 网络错误`);
        }
      }

      // 刷新单元列表
      await refreshUnits();

      // 清空选择
      setSelectedIndices(new Set());

      if (uploadedCount > 0) {
        setMessage({
          type: 'success',
          text: `✅ 批量上传完成！\n\n成功：${uploadedCount} 个单元\n总计：${totalWordCount} 个单词${failedUnits.length > 0 ? `\n\n失败：\n${failedUnits.join('\n')}` : ''}`,
        });

        setTimeout(() => {
          setJsonInput('');
          setParsedData(null);
          setSelectedIndices(new Set());
          setSelectedUnitId('');
          setUnitName('');
          setSelectedCategoryId('custom');
          setUseJsonUnit(true);
          setUseJsonCategory(true);
          onSuccess();
        }, 3000);
      } else {
        setMessage({
          type: 'error',
          text: `上传失败：\n${failedUnits.join('\n')}`,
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
    const matchedUnit = units.find(u => u.value === value);
    if (matchedUnit) {
      setSelectedUnitId(value);
      setUnitName('');
      setUseJsonUnit(false);
    } else {
      setUnitName(value);
      setSelectedUnitId('');
      setUseJsonUnit(false);
    }
  };

  const handleUseJsonUnit = () => {
    setUseJsonUnit(true);
    setSelectedUnitId('');
    if (preview) {
      setUnitName(preview.unitName);
    }
  };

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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Template Helper */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-blue-900">📋 JSON 格式模板</h4>
            <p className="text-sm text-blue-700 mt-1">
              多选单元批量上传，仅选中的单元会创建分类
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
          placeholder={`单个单元格式：
{
  "unitName": "第一课 - 动物单词",
  "description": "动物类词汇学习",
  "words": [...]
}

多个单元格式（推荐）：
[
  { "unitName": "第一课", "words": [...] },
  { "unitName": "第二课", "words": [...] }
]`}
          rows={12}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
          required
        />

        {validationError && (
          <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
            ⚠️ {validationError}
          </div>
        )}
      </div>

      {/* 数组格式：多选单元选择器 */}
      {parsedData && parsedData.length > 1 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="font-medium text-amber-900">📚 检测到 {parsedData.length} 个单元</h4>
              <p className="text-sm text-amber-700 mt-1">
                点击选择要上传的单元（可多选）
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={selectAllUnits}
                className="px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                全选
              </button>
              <button
                type="button"
                onClick={deselectAllUnits}
                className="px-3 py-1 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
              >
                清空
              </button>
            </div>
          </div>

          {/* 选择统计 */}
          <div className="mb-3 text-sm text-amber-700">
            已选择 <strong>{selectedIndices.size}</strong> / {parsedData.length} 个单元
          </div>

          {/* 单元网格 - 可点击切换 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {parsedData.map((unit, index) => {
              const isSelected = selectedIndices.has(index);
              const catId = generateCategoryIdFromUnitName(unit.unitName);
              const exists = categories.some(c => c.value === catId);

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => toggleUnitSelection(index)}
                  className={`p-4 rounded-lg text-left transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-white shadow-lg scale-105'
                      : 'bg-white text-gray-700 hover:bg-amber-100 hover:scale-102'
                  }`}
                >
                  <div className="font-medium text-sm truncate">{unit.unitName}</div>
                  <div className={`text-xs flex items-center space-x-2 mt-1 ${isSelected ? 'text-amber-100' : 'text-gray-500'}`}>
                    <span>{unit.words.length} 个单词</span>
                    {exists && !isSelected && <span className="text-green-600">✓ 分类已存在</span>}
                    {isSelected && <span>✓ 已选择</span>}
                  </div>
                  {isSelected && (
                    <div className="text-xs mt-1 text-amber-100">
                      分类ID: {catId}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 预览当前选中 */}
      {preview && selectedIndices.size > 0 && (
        <div className="space-y-4">
          {/* 选中列表 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-3">📦 准备上传的单元</h4>
            <div className="flex flex-wrap gap-2">
              {Array.from(selectedIndices)
                .sort((a, b) => a - b)
                .map(index => {
                  const unit = parsedData![index];
                  const catId = generateCategoryIdFromUnitName(unit.unitName);
                  return (
                    <span
                      key={index}
                      className="inline-flex items-center space-x-1 px-3 py-1 bg-white rounded-full text-sm text-gray-700 border border-blue-200"
                    >
                      <span>{unit.unitName}</span>
                      <span className="text-blue-600">({unit.words.length})</span>
                    </span>
                  );
                })}
            </div>
          </div>

          {/* 预览第一个选中单元 */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-medium text-green-900 mb-3">✅ 预览（第一个选中单元）</h4>
            <div className="text-sm text-green-800 space-y-1">
              <p><strong>单元名称：</strong>{preview.unitName}</p>
              {preview.description && (
                <p><strong>描述：</strong>{preview.description}</p>
              )}
              <p><strong>单词数量：</strong>{preview.words.length}</p>
              <div className="mt-2">
                <strong>单词预览：</strong>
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

          {/* Category Selection */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">单词分类</h4>

            <div className="flex items-center space-x-6">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="categoryMode"
                  checked={useJsonCategory}
                  onChange={() => setUseJsonCategory(true)}
                  className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700">使用单元名称作为分类</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="categoryMode"
                  checked={!useJsonCategory}
                  onChange={() => setUseJsonCategory(false)}
                  className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-700">手动选择其他分类</span>
              </label>
            </div>

            {useJsonCategory ? (
              <div className="bg-purple-50 border border-purple-200 rounded-md p-3">
                <p className="text-sm text-purple-800">
                  📁 将创建 <strong>{selectedIndices.size}</strong> 个分类，每个分类对应一个单元
                </p>
                <p className="text-xs text-purple-600 mt-1">
                  单词将归类到对应单元的分类中，可在"按分类学习"中练习
                </p>
              </div>
            ) : (
              <Combobox
                options={categories}
                value={selectedCategoryId}
                onChange={setSelectedCategoryId}
                placeholder={isLoadingCategories ? '加载中...' : '选择分类...'}
                allowCustomValue={false}
                disabled={isLoadingCategories}
              />
            )}
          </div>

          {/* Unit Selection */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">目标单元</h4>

            <div className="flex items-center space-x-6">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="unitMode"
                  checked={useJsonUnit}
                  onChange={handleUseJsonUnit}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">创建新单元（推荐）</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="unitMode"
                  checked={!useJsonUnit}
                  onChange={() => setUseJsonUnit(false)}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">追加到现有单元</span>
              </label>
            </div>

            {useJsonUnit ? (
              <div className="bg-green-50 border border-green-200 rounded-md p-3">
                <p className="text-sm text-green-800">
                  ✨ 将创建 <strong>{selectedIndices.size}</strong> 个新单元
                </p>
              </div>
            ) : (
              <Combobox
                options={units}
                value={selectedUnitId || unitName}
                onChange={handleUnitChange}
                placeholder={isLoadingUnits ? '加载中...' : '选择或输入单元名称...'}
                allowCustomValue={true}
                disabled={isLoadingUnits}
              />
            )}

            {!useJsonUnit && selectedUnitId && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                <p className="text-sm text-blue-800">
                  📌 <strong>追加模式：</strong>所有选中的单词将被添加到现有单元中
                </p>
              </div>
            )}
          </div>
        </div>
      )}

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
          disabled={isSubmitting || !parsedData || selectedIndices.size === 0}
          className={`px-6 py-3 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors font-medium ${
            isSubmitting || !parsedData || selectedIndices.size === 0 ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {isSubmitting
            ? '批量上传中...'
            : !parsedData
            ? '等待有效 JSON'
            : selectedIndices.size === 0
            ? '请选择要上传的单元'
            : `批量上传 ${selectedIndices.size} 个单元 (${Array.from(selectedIndices).reduce((sum, i) => sum + parsedData![i].words.length, 0)} 个单词)`
          }
        </button>
      </div>
    </form>
  );
}
