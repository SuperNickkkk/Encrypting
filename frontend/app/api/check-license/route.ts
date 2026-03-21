/**
 * License Check API
 * 用于检查用户激活状态的API端点
 */

import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')

    // 验证参数
    if (!userId) {
      return NextResponse.json(
        { success: false, error: '缺少用户ID' },
        { status: 400 }
      )
    }

    // 查询用户的激活记录
    const { data: license, error } = await supabase
      .from('licenses')
      .select('code, used_at, is_active')
      .eq('user_id', userId)
      .eq('is_active', true)
      .single()

    if (error) {
      // 如果没有找到记录，返回未激活
      if (error.code === 'PGRST116') {
        return NextResponse.json({
          success: true,
          hasLicense: false,
        })
      }
      throw error
    }

    // 返回激活信息
    return NextResponse.json({
      success: true,
      hasLicense: true,
      licenseCode: license.code,
      activatedAt: license.used_at,
    })
  } catch (error) {
    console.error('检查激活状态失败:', error)
    return NextResponse.json(
      {
        success: false,
        error: '检查失败，请稍后重试',
      },
      { status: 500 }
    )
  }
}
