'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCurrentUser } from '@/stores/user-store'
import { formatLicenseCode, validateLicenseFormat, setLocalLicenseStatus } from '@/lib/license-check'

export default function ActivatePage() {
  const router = useRouter()
  const currentUser = useCurrentUser()
  const [code, setCode] = useState('DADLEARN-')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleActivate = async () => {
    // 清除之前的错误
    setError('')

    // 验证用户
    if (!currentUser) {
      setError('请先创建用户账号')
      return
    }

    // 验证激活码格式
    const formattedCode = formatLicenseCode(code)
    if (!validateLicenseFormat(formattedCode)) {
      setError('激活码格式不正确，应为: DADLEARN-XXXXXXXX')
      return
    }

    setLoading(true)

    try {
      // 调用激活API（使用 basePath）
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/english'
      const response = await fetch(`${basePath}/api/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: formattedCode,
          userId: currentUser.id,
        }),
      })

      const data = await response.json()

      if (!data.success) {
        setError(data.error || '激活失败')
        return
      }

      // 激活成功
      setSuccess(true)

      // 保存激活状态到本地
      setLocalLicenseStatus(currentUser.id, true)

      // 如果云端返回了用户数据，同步到本地
      if (data.data?.user) {
        console.log('📥 从云端同步用户数据...', {
          username: data.data.user.username,
          hasAvatar: !!data.data.user.avatar_url,
          avatarPreview: data.data.user.avatar_url?.substring(0, 50),
          isReactivation: data.data.isReactivation,
        })

        const { useUserStore } = await import('@/stores/user-store')
        const { indexedDBManager } = await import('@/lib/indexed-db')

        const cloudUser = data.data.user

        try {
          // 同步用户基本信息（无论是否有头像）
          const updateData: any = {
            username: cloudUser.username,
            gender: cloudUser.gender,
            age: cloudUser.age,
            preferences: cloudUser.preferences,
            avatarStyle: cloudUser.avatar_style,
            avatarFeatures: cloudUser.avatar_features,
          }

          // 处理头像
          if (cloudUser.avatar_url) {
            if (cloudUser.avatar_url.startsWith('http')) {
              // 云端是 URL - 下载并保存到本地 IndexedDB
              console.log('📥 从云端下载头像并保存到本地...')

              const response = await fetch(cloudUser.avatar_url)
              const blob = await response.blob()

              // 转换为 base64
              const base64 = await new Promise<string>((resolve) => {
                const reader = new FileReader()
                reader.onloadend = () => resolve(reader.result as string)
                reader.readAsDataURL(blob)
              })

              // 保存到 IndexedDB
              await indexedDBManager.saveAvatar(currentUser.id, base64)

              updateData.avatar = base64
              updateData._cloudAvatarUrl = cloudUser.avatar_url
              updateData._avatarInIndexedDB = true

              console.log('✅ AI 头像已下载并保存')
            } else {
              // 云端是 SVG 或其他格式 - 直接使用
              updateData.avatar = cloudUser.avatar_url
              console.log('✅ 使用云端 SVG 头像')
            }
          } else {
            console.log('ℹ️ 云端无头像，保持现有头像')
          }

          // 更新用户状态
          useUserStore.getState().updateUser(currentUser.id, updateData)
          console.log('✅ 用户数据已同步:', updateData)
        } catch (syncError) {
          console.warn('⚠️ 同步用户数据失败:', syncError)
        }
      } else {
        console.log('ℹ️ 云端未返回用户数据')
      }

      // 2秒后跳转到主页
      setTimeout(() => {
        router.push('/')
      }, 2000)
    } catch (err) {
      console.error('激活失败:', err)
      setError('激活失败，请检查网络连接')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase()
    // 确保始终保留 "DADLEARN-" 前缀
    if (!value.startsWith('DADLEARN-')) {
      setCode('DADLEARN-')
    } else {
      setCode(value)
    }
    setError('')
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4">
      <div className="w-full max-w-md">
        {/* 标题区域 */}
        <div className="mb-8 text-center">
          <div className="mb-4 text-6xl">🔑</div>
          <h1 className="mb-2 text-3xl font-bold text-gray-800">
            激活奶爸学习工具
          </h1>
          <p className="text-gray-600">
            输入激活码开始使用
          </p>
        </div>

        {/* 激活卡片 */}
        <div className="rounded-2xl bg-white p-8 shadow-xl">
          {success ? (
            // 成功状态
            <div className="text-center">
              <div className="mb-4 text-6xl">✅</div>
              <h2 className="mb-2 text-2xl font-bold text-green-600">
                激活成功！
              </h2>
              <p className="text-gray-600">
                正在跳转到主页...
              </p>
            </div>
          ) : (
            // 激活表单
            <>
              {/* 用户信息 */}
              {currentUser && (
                <div className="mb-6 flex items-center space-x-3 rounded-lg bg-blue-50 p-3">
                  <div className="text-2xl">
                    {currentUser.gender === 'male' ? '👦' : currentUser.gender === 'female' ? '👧' : '🧒'}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">
                      {currentUser.username}
                    </div>
                    <div className="text-sm text-gray-600">
                      {currentUser.age} 岁
                    </div>
                  </div>
                </div>
              )}

              {/* 激活码输入 */}
              <div className="mb-4">
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  激活码
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={handleInputChange}
                  placeholder="DADLEARN-XXXXXXXX"
                  maxLength={17}
                  className="w-full rounded-lg border-2 border-gray-300 px-4 py-3 text-center text-lg font-mono tracking-wider text-gray-800 transition-colors focus:border-blue-500 focus:outline-none placeholder:text-gray-700"
                  disabled={loading}
                />
                <div className="mt-2 text-xs text-gray-500">
                  格式: DADLEARN-XXXXXXXX (14位)
                </div>
              </div>

              {/* 错误提示 */}
              {error && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* 激活按钮 */}
              <button
                onClick={handleActivate}
                disabled={loading || !code}
                className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 font-semibold text-white transition-all hover:from-blue-600 hover:to-purple-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? '激活中...' : '激活'}
              </button>

              {/* 说明文字 */}
              <div className="mt-6 space-y-2 text-sm text-gray-600">
                <p className="font-semibold">💡 激活说明：</p>
                <ul className="list-inside list-disc space-y-1">
                  <li>一个激活码只能激活一个账号</li>
                  <li>激活后可使用所有功能</li>
                  <li>未来新功能免费更新</li>
                </ul>
              </div>
            </>
          )}
        </div>

        {/* 返回按钮 */}
        {!success && (
          <div className="mt-4 text-center">
            <button
              onClick={() => router.push('/')}
              className="text-gray-600 hover:text-gray-800"
            >
              ← 返回主页
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
