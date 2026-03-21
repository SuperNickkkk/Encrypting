/**
 * Words Upload API
 * 处理单词和单元的上传创建
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { UploadRequest, UploadResponse, WordInput } from '@/types/upload';
import type { Word } from '@/types/word';

/**
 * POST /api/words
 * 创建新的单词单元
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

    // 获取用户ID（从请求头或使用临时用户）
    const userId = request.headers.get('x-user-id') || 'temp-user';

    // 生成单元ID
    const unitId = `unit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // 创建单元记录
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
      console.error('Failed to create unit:', unitError);
      return NextResponse.json<UploadResponse>(
        { success: false, error: '创建单元失败' },
        { status: 500 }
      );
    }

    // 创建单词记录
    const wordRecords: Word[] = body.words.map((wordInput: WordInput, index: number) => ({
      id: `${unitId}_${index}`,
      category: body.categoryId || 'custom',
      categoryId: body.categoryId || 'custom',
      order: index + 1,
      word: wordInput.word.trim(),
      ipa: wordInput.ipa?.trim() || '',
      chinese: wordInput.chinese.trim(),
      example: wordInput.example?.trim() || '',
      difficultyLevel: wordInput.difficultyLevel || 1,
      unit_id: unitId, // 关联到单元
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
    }));

    const { error: wordsError } = await supabase
      .from('words')
      .insert(wordRecords);

    if (wordsError) {
      console.error('Failed to create words:', wordsError);
      // 回滚单元创建
      await supabase.from('word_units').delete().eq('id', unitId);

      return NextResponse.json<UploadResponse>(
        { success: false, error: '创建单词失败' },
        { status: 500 }
      );
    }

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
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId') || 'temp-user';
    const status = searchParams.get('status');

    let query = supabase
      .from('word_units')
      .select('*')
      .eq('uploaded_by', userId);

    if (status) {
      query = query.eq('status', status);
    }

    const { data: units, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to fetch units:', error);
      return NextResponse.json(
        { success: false, error: '获取单元失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      units,
    });
  } catch (error) {
    console.error('Fetch error:', error);
    return NextResponse.json(
      { success: false, error: '服务器错误' },
      { status: 500 }
    );
  }
}
