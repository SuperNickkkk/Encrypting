/**
 * Upload History API
 * 获取上传历史记录
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/words/history
 * 获取上传历史
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId') || 'temp-user';
    const limit = parseInt(searchParams.get('limit') || '20');

    const { data: history, error } = await supabase
      .from('upload_history')
      .select('*')
      .eq('user_id', userId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Failed to fetch history:', error);
      return NextResponse.json(
        { success: false, error: '获取历史记录失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      history,
    });
  } catch (error) {
    console.error('Fetch history error:', error);
    return NextResponse.json(
      { success: false, error: '服务器错误' },
      { status: 500 }
    );
  }
}
