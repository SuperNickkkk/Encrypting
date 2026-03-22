/**
 * Categories API
 * 管理学习分类（CRUD操作）
 * 数据存储在 public/data/categories.json
 * 删除分类时会同时删除该分类下的所有单词（级联删除）
 */

import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const CATEGORIES_FILE = path.join(process.cwd(), 'public', 'data', 'categories.json');
const WORDS_FILE = path.join(process.cwd(), 'public', 'data', 'words.json');
const UNITS_FILE = path.join(process.cwd(), 'public', 'data', 'units.json');

// 分类数据类型
interface Category {
  icon: string;
  color: string;
  id: string;
  name: string;
  wordCount: number;
}

// 单词数据类型
interface Word {
  id: string;
  word: string;
  categoryId: string;
  unitId: string;
  [key: string]: any;
}

// 单元数据类型
interface WordUnitData {
  id: string;
  name: string;
  wordIds: string[];
  wordCount: number;
  [key: string]: any;
}

// 确保目录存在
async function ensureDirectoryExists(filePath: string) {
  const dir = path.dirname(filePath);
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch {
    // 目录可能已存在，忽略错误
  }
}

// 读取分类数据
async function readCategories(): Promise<Category[]> {
  try {
    const data = await fs.readFile(CATEGORIES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read categories.json:', error);
    return [];
  }
}

// 写入分类数据
async function writeCategories(categories: Category[]): Promise<void> {
  await ensureDirectoryExists(CATEGORIES_FILE);
  await fs.writeFile(CATEGORIES_FILE, JSON.stringify(categories, null, 2), 'utf-8');
}

// 读取单词数据
async function readWords(): Promise<Word[]> {
  try {
    const data = await fs.readFile(WORDS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read words.json:', error);
    return [];
  }
}

// 写入单词数据
async function writeWords(words: Word[]): Promise<void> {
  await ensureDirectoryExists(WORDS_FILE);
  await fs.writeFile(WORDS_FILE, JSON.stringify(words, null, 2), 'utf-8');
}

// 读取单元数据
async function readUnits(): Promise<WordUnitData[]> {
  try {
    const data = await fs.readFile(UNITS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read units.json:', error);
    return [];
  }
}

// 写入单元数据
async function writeUnits(units: WordUnitData[]): Promise<void> {
  await ensureDirectoryExists(UNITS_FILE);
  await fs.writeFile(UNITS_FILE, JSON.stringify(units, null, 2), 'utf-8');
}

// 从单元名称生成分类
function generateCategoryFromUnitName(unitName: string): Category {
  // 提取英文名称（去掉中文部分）
  const englishName = unitName.split('(')[0].trim();
  const chinesePart = unitName.match(/\(([^)]+)\)/)?.[1] || '';

  // 生成图标（基于关键词）
  const icon = getCategoryIcon(englishName);

  // 生成颜色
  const color = getCategoryColor(englishName);

  // 生成 ID（使用 slug 格式）
  const id = englishName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return {
    icon,
    color,
    id: id || `custom_${Date.now()}`,
    name: chinesePart ? `${englishName} (${chinesePart})` : englishName,
    wordCount: 0,
  };
}

// 根据关键词返回图标
function getCategoryIcon(name: string): string {
  const lower = name.toLowerCase();

  if (lower.includes('food') || lower.includes('drink') || lower.includes('fruit')) return '🍎';
  if (lower.includes('animal') || lower.includes('pet')) return '🐾';
  if (lower.includes('sport') || lower.includes('exercise') || lower.includes('game')) return '⚽';
  if (lower.includes('education') || lower.includes('school') || lower.includes('lesson') || lower.includes('learn')) return '📚';
  if (lower.includes('house') || lower.includes('home') || lower.includes('applianc')) return '🏠';
  if (lower.includes('cloth') || lower.includes('dress')) return '👕';
  if (lower.includes('weather')) return '🌤️';
  if (lower.includes('transport') || lower.includes('travel') || lower.includes('car')) return '🚗';
  if (lower.includes('family') || lower.includes('friend')) return '👨‍👩‍👧‍👦';
  if (lower.includes('health') || lower.includes('body') || lower.includes('medicine')) return '🏥';
  if (lower.includes('color') || lower.includes('colour')) return '🎨';
  if (lower.includes('number')) return '🔢';
  if (lower.includes('place') || lower.includes('building') || lower.includes('city')) return '🏙️';
  if (lower.includes('time') || lower.includes('date') || lower.includes('month')) return '🕐';
  if (lower.includes('hobby') || lower.includes('leisure') || lower.includes('entertainment')) return '🎮';

  return '📝'; // 默认图标
}

// 根据关键词返回颜色
function getCategoryColor(name: string): string {
  const lower = name.toLowerCase();

  if (lower.includes('food') || lower.includes('drink')) return 'bg-red-500';
  if (lower.includes('animal')) return 'bg-green-500';
  if (lower.includes('sport')) return 'bg-orange-500';
  if (lower.includes('education')) return 'bg-blue-500';
  if (lower.includes('house') || lower.includes('home')) return 'bg-purple-500';
  if (lower.includes('weather')) return 'bg-cyan-500';
  if (lower.includes('transport')) return 'bg-yellow-500';
  if (lower.includes('health')) return 'bg-pink-500';
  if (lower.includes('time')) return 'bg-indigo-500';
  if (lower.includes('place')) return 'bg-teal-500';

  return 'bg-gray-500'; // 默认颜色
}

/**
 * GET /api/categories
 * 获取所有分类
 */
export async function GET(request: NextRequest) {
  try {
    const categories = await readCategories();
    return NextResponse.json({
      success: true,
      categories,
    });
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    return NextResponse.json(
      { success: false, error: '获取分类列表失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/categories
 * 创建新分类
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { unitName } = body;

    if (!unitName) {
      return NextResponse.json(
        { success: false, error: '单元名称不能为空' },
        { status: 400 }
      );
    }

    const categories = await readCategories();

    // 生成新分类
    const newCategory = generateCategoryFromUnitName(unitName);

    // 检查是否已存在
    const exists = categories.some(c => c.id === newCategory.id);
    if (exists) {
      return NextResponse.json({
        success: true,
        category: categories.find(c => c.id === newCategory.id),
        message: '分类已存在',
      });
    }

    // 添加新分类
    categories.push(newCategory);
    await writeCategories(categories);

    return NextResponse.json({
      success: true,
      category: newCategory,
    });
  } catch (error) {
    console.error('Failed to create category:', error);
    return NextResponse.json(
      { success: false, error: '创建分类失败' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/categories
 * 删除分类（级联删除：同时删除该分类下的所有单词）
 * 支持参数：
 *   - id: 删除单个分类
 *   - deleteAll=true: 删除所有分类
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('id');
    const deleteAll = searchParams.get('deleteAll') === 'true';

    // 全部删除模式
    if (deleteAll) {
      const categories = await readCategories();
      const words = await readWords();

      if (categories.length === 0) {
        return NextResponse.json({
          success: true,
          message: '没有可删除的分类',
          categoriesDeleted: 0,
          wordsDeleted: 0,
        });
      }

      // 获取所有分类的单词
      const allCategoryIds = new Set(categories.map(c => c.id));
      const wordsToDelete = words.filter(w => allCategoryIds.has(w.categoryId));

      // 删除所有单词
      const emptyWords: Word[] = [];

      // 清空 units.json
      const emptyUnits: WordUnitData[] = [];

      // 清空 categories.json
      const emptyCategories: Category[] = [];

      // 保存所有更改
      await writeWords(emptyWords);
      await writeUnits(emptyUnits);
      await writeCategories(emptyCategories);

      return NextResponse.json({
        success: true,
        message: `已删除所有数据：${categories.length} 个分类和 ${wordsToDelete.length} 个单词`,
        categoriesDeleted: categories.length,
        wordsDeleted: wordsToDelete.length,
      });
    }

    // 单个分类删除模式
    if (!categoryId) {
      return NextResponse.json(
        { success: false, error: '分类ID不能为空' },
        { status: 400 }
      );
    }

    const categories = await readCategories();
    const words = await readWords();
    const units = await readUnits();

    // 检查分类是否存在
    const categoryToDelete = categories.find(c => c.id === categoryId);
    if (!categoryToDelete) {
      return NextResponse.json(
        { success: false, error: '分类不存在' },
        { status: 404 }
      );
    }

    // 找出该分类下的所有单词
    const wordsToDelete = words.filter(w => w.categoryId === categoryId);

    if (wordsToDelete.length === 0) {
      // 没有单词，直接删除分类
      const updatedCategories = categories.filter(c => c.id !== categoryId);
      await writeCategories(updatedCategories);

      return NextResponse.json({
        success: true,
        message: '分类已删除（无关联单词）',
        wordsDeleted: 0,
      });
    }

    // 级联删除：同时删除单词和更新单元
    const wordIdsToDelete = new Set(wordsToDelete.map(w => w.id));

    // 从单元中移除被删除的单词ID
    const updatedUnits = units.map(unit => {
      const filteredWordIds = unit.wordIds.filter(id => !wordIdsToDelete.has(id));
      return {
        ...unit,
        wordIds: filteredWordIds,
        wordCount: filteredWordIds.length,
      };
    }).filter(unit => unit.wordCount > 0); // 移除空单元

    // 删除单词
    const updatedWords = words.filter(w => w.categoryId !== categoryId);

    // 删除分类
    const updatedCategories = categories.filter(c => c.id !== categoryId);

    // 保存所有更改
    await writeWords(updatedWords);
    await writeUnits(updatedUnits);
    await writeCategories(updatedCategories);

    return NextResponse.json({
      success: true,
      message: `分类 "${categoryToDelete.name}" 已删除`,
      wordsDeleted: wordsToDelete.length,
      unitsUpdated: units.length - updatedUnits.length,
    });
  } catch (error) {
    console.error('Failed to delete category:', error);
    return NextResponse.json(
      { success: false, error: '删除分类失败' },
      { status: 500 }
    );
  }
}
