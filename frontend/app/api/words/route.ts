/**
 * Words Upload API (JSON文件版本)
 * 处理单词和单元的上传创建，单词数据存储在JSON文件中
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { UploadRequest, UploadResponse, WordInput } from '@/types/upload';
import type { Word } from '@/types/word';
import fs from 'fs';
import path from 'path';

// JSON文件路径
const WORDS_FILE = path.join(process.cwd(), 'public', 'data', 'words.json');
const UNITS_FILE = path.join(process.cwd(), 'public', 'data', 'units.json');

// 确保目录存在
function ensureDirectoryExists(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 读取单词数据
function readWords(): Word[] {
  try {
    const data = fs.readFileSync(WORDS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read words.json:', error);
    return [];
  }
}

// 写入单词数据
function writeWords(words: Word[]): void {
  ensureDirectoryExists(WORDS_FILE);
  fs.writeFileSync(WORDS_FILE, JSON.stringify(words, null, 2), 'utf-8');
}

// 读取单元数据
interface WordUnitData {
  id: string;
  name: string;
  description?: string;
  uploadMethod: 'template' | 'json';
  uploadedBy: string;
  wordCount: number;
  categoryId?: string;
  status: 'active' | 'archived';
  createdAt: string;
  wordIds: string[];
}

function readUnits(): WordUnitData[] {
  try {
    if (!fs.existsSync(UNITS_FILE)) {
      return [];
    }
    const data = fs.readFileSync(UNITS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to read units.json:', error);
    return [];
  }
}

// 写入单元数据
function writeUnits(units: WordUnitData[]): void {
  ensureDirectoryExists(UNITS_FILE);
  fs.writeFileSync(UNITS_FILE, JSON.stringify(units, null, 2), 'utf-8');
}

/**
 * POST /api/words
 * 创建新的单词单元（JSON文件版本）
 */
export async function POST(request: NextRequest) {
  try {
    const body: UploadRequest = await request.json();

    // 验证必需字段
    if (!body.unitName?.trim()) {
      return NextResponse.json<UploadResponse>(
        { success: false, error: '单元名称不能为空' },
        { status: 400 }
      );
    }

    if (!body.words || !Array.isArray(body.words) || body.words.length === 0) {
      return NextResponse.json<UploadResponse>(
        { success: false, error: '单词列表不能为空' },
        { status: 400 }
      );
    }

    // 验证每个单词
    for (let i = 0; i < body.words.length; i++) {
      const word = body.words[i];
      if (!word.word?.trim() || !word.chinese?.trim()) {
        return NextResponse.json<UploadResponse>(
          { success: false, error: `第 ${i + 1} 个单词缺少必需字段` },
          { status: 400 }
        );
      }
    }

    // 获取用户ID
    const userId = request.headers.get('x-user-id') || 'temp-user';

    // 生成单元ID
    const unitId = `unit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

    // 读取现有单词数据
    const existingWords = readWords();

    // 计算新单词的起始 order
    const maxOrder = existingWords.reduce((max, word) => Math.max(max, word.order || 0), 0);

    // 创建单词记录
    const wordRecords: Word[] = body.words.map((wordInput: WordInput, index: number) => {
      const wordId = `${unitId}_${index}`;
      return {
        id: wordId,
        category: body.categoryId || 'custom',
        categoryId: body.categoryId || 'custom',
        order: maxOrder + index + 1,
        word: wordInput.word.trim(),
        ipa: wordInput.ipa?.trim() || '',
        chinese: wordInput.chinese.trim(),
        example: wordInput.example?.trim() || '',
        difficultyLevel: wordInput.difficultyLevel || 1,
        unitId: unitId, // 关联到单元
        mastery: {
          attempts: 0,
          correctCount: 0,
          averageTime: null,
          lastAttempt: null,
          difficultyLevel: wordInput.difficultyLevel || 1,
          nextReview: null,
          easeFactor: 2.5,
          interval: 0,
        },
      };
    });

    // 将新单词追加到现有数据
    const updatedWords = [...existingWords, ...wordRecords];
    writeWords(updatedWords);

    // 保存单元信息到数据库
    const { error: unitError } = await supabase
      .from('word_units')
      .insert({
        id: unitId,
        name: body.unitName.trim(),
        description: body.unitDescription?.trim() || null,
        upload_method: body.method,
        uploaded_by: userId,
        word_count: body.words.length,
        category_id: body.categoryId || null,
        status: 'active',
      });

    if (unitError) {
      console.error('Failed to create unit in database:', unitError);
      // 即使数据库失败，文件已经保存，继续执行
    }

    // 保存单元信息到JSON文件
    const existingUnits = readUnits();
    const newUnit: WordUnitData = {
      id: unitId,
      name: body.unitName.trim(),
      description: body.unitDescription?.trim(),
      uploadMethod: body.method,
      uploadedBy: userId,
      wordCount: body.words.length,
      categoryId: body.categoryId,
      status: 'active',
      createdAt,
      wordIds: wordRecords.map(w => w.id),
    };
    existingUnits.push(newUnit);
    writeUnits(existingUnits);

    // 记录上传历史
    await supabase.from('upload_history').insert({
      unit_id: unitId,
      unit_name: body.unitName.trim(),
      upload_method: body.method,
      word_count: body.words.length,
      user_id: userId,
    });

    return NextResponse.json<UploadResponse>({
      success: true,
      unitId,
      wordCount: body.words.length,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json<UploadResponse>(
      { success: false, error: '服务器错误，请稍后重试' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/words
 * 获取所有单词单元
 */
export async function GET(request: NextRequest) {
  try {
    const units = readUnits();

    // 按创建时间倒序排列
    const sortedUnits = units.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({
      success: true,
      units: sortedUnits,
    });
  } catch (error) {
    console.error('Fetch error:', error);
    return NextResponse.json(
      { success: false, error: '服务器错误' },
      { status: 500 }
    );
  }
}
