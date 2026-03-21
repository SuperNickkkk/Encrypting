/**
 * 用户选择API路由
 * 用于在账号选择器中切换用户
 */

import { NextRequest, NextResponse } from 'next/server';
import { useUserStore } from '@/stores/user-store';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('id');

    if (!userId) {
      const onboardingUrl = request.nextUrl.clone();
      onboardingUrl.pathname = '/onboarding';
      return NextResponse.redirect(onboardingUrl);
    }

    // 这里需要使用store的setState来切换用户
    // 但在服务器端无法直接使用Zustand store
    // 所以我们重定向到主页并设置cookie
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = '/';
    const response = NextResponse.redirect(homeUrl);

    // 设置cookie来标识选择的用户
    response.cookies.set('selectedUserId', userId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365, // 1年
    });

    return response;
  } catch (error) {
    console.error('用户选择失败:', error);
    const onboardingUrl = request.nextUrl.clone();
    onboardingUrl.pathname = '/onboarding';
    return NextResponse.redirect(onboardingUrl);
  }
}
