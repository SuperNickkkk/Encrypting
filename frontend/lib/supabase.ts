/**
 * Supabase 客户端配置
 * 用于在整个应用中访问 Supabase 服务
 */

import { createClient } from '@supabase/supabase-js'

// 从环境变量读取配置
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('缺少 Supabase 环境变量配置')
}

// 创建 Supabase 客户端
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // 自动刷新 token
    autoRefreshToken: true,
    // 持久化会话
    persistSession: true,
    // 检测会话变化
    detectSessionInUrl: true,
  },
  db: {
    schema: 'public',
  },
  global: {
    headers: {
      'Accept': 'application/json',
      // ⚠️ 不要设置全局 Content-Type!
      // FormData upload 会自动设置 'multipart/form-data'
      // JSON requests 会自动设置 'application/json'
      // 设置全局 Content-Type 会覆盖 FormData 的正确 header，导致上传失败
    },
  },
})

// 数据库类型定义（可选，用于 TypeScript 类型检查）
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          username: string
          gender: 'male' | 'female' | 'other' | null
          age: number | null
          preferences: string[] | null
          avatar_url: string | null
          avatar_style: string | null
          avatar_features: any | null
          parent_pin: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          username: string
          gender?: 'male' | 'female' | 'other' | null
          age?: number | null
          preferences?: string[] | null
          avatar_url?: string | null
          avatar_style?: string | null
          avatar_features?: any | null
          parent_pin?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          gender?: 'male' | 'female' | 'other' | null
          age?: number | null
          preferences?: string[] | null
          avatar_url?: string | null
          avatar_style?: string | null
          avatar_features?: any | null
          parent_pin?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      word_progress: {
        Row: {
          id: string
          user_id: string
          word_id: string
          attempts: number
          correct_count: number
          average_time: number | null
          last_attempt: string | null
          difficulty_level: 1 | 2 | 3
          next_review: string | null
          ease_factor: number
          interval: number
          last_detailed_metrics: any | null
          consistency_history: number[] | null
          first_key_latency_history: number[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          word_id: string
          attempts?: number
          correct_count?: number
          average_time?: number | null
          last_attempt?: string | null
          difficulty_level?: 1 | 2 | 3
          next_review?: string | null
          ease_factor?: number
          interval?: number
          last_detailed_metrics?: any | null
          consistency_history?: number[] | null
          first_key_latency_history?: number[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          word_id?: string
          attempts?: number
          correct_count?: number
          average_time?: number | null
          last_attempt?: string | null
          difficulty_level?: 1 | 2 | 3
          next_review?: string | null
          ease_factor?: number
          interval?: number
          last_detailed_metrics?: any | null
          consistency_history?: number[] | null
          first_key_latency_history?: number[] | null
          created_at?: string
          updated_at?: string
        }
      }
      user_stats: {
        Row: {
          id: string
          user_id: string
          total_words: number
          mastered_words: number
          practiced_today: number
          streak_days: number
          total_stars: number
          last_study_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          total_words?: number
          mastered_words?: number
          practiced_today?: number
          streak_days?: number
          total_stars?: number
          last_study_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          total_words?: number
          mastered_words?: number
          practiced_today?: number
          streak_days?: number
          total_stars?: number
          last_study_date?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      app_settings: {
        Row: {
          id: string
          user_id: string
          sound_enabled: boolean
          auto_play_audio: boolean
          daily_goal: number
          language: 'zh' | 'en'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          sound_enabled?: boolean
          auto_play_audio?: boolean
          daily_goal?: number
          language?: 'zh' | 'en'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          sound_enabled?: boolean
          auto_play_audio?: boolean
          daily_goal?: number
          language?: 'zh' | 'en'
          created_at?: string
          updated_at?: string
        }
      }
      licenses: {
        Row: {
          id: string
          code: string
          user_id: string | null
          is_active: boolean
          created_at: string
          used_at: string | null
          metadata: any
        }
        Insert: {
          id?: string
          code: string
          user_id?: string | null
          is_active?: boolean
          created_at?: string
          used_at?: string | null
          metadata?: any
        }
        Update: {
          id?: string
          code?: string
          user_id?: string | null
          is_active?: boolean
          created_at?: string
          used_at?: string | null
          metadata?: any
        }
      }
    }
  }
}
