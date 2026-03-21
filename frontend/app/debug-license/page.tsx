'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function DebugLicensePage() {
  const [code, setCode] = useState('DADLEARN-329JFLMG')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const checkLicense = async () => {
    setLoading(true)
    setResult(null)

    try {
      const { data, error } = await supabase
        .from('licenses')
        .select('*')
        .eq('code', code)
        .single()

      if (error) {
        setResult({
          success: false,
          error: error.message,
          code: error.code,
        })
      } else {
        setResult({
          success: true,
          data: data,
          status: {
            exists: true,
            isActive: data.is_active,
            isUsed: !!data.user_id,
            canActivate: data.is_active && !data.user_id,
          },
        })
      }
    } catch (err: any) {
      setResult({
        success: false,
        error: err.message,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-3xl font-bold">🔍 激活码调试工具</h1>

        <div className="rounded-lg bg-white p-6 shadow-lg">
          <div className="mb-4">
            <label className="mb-2 block font-semibold">激活码:</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full rounded border border-gray-300 p-2"
              placeholder="DADLEARN-XXXXXXXX"
            />
          </div>

          <button
            onClick={checkLicense}
            disabled={loading}
            className="w-full rounded bg-blue-500 px-4 py-2 font-semibold text-white hover:bg-blue-600 disabled:bg-gray-400"
          >
            {loading ? '检查中...' : '检查激活码'}
          </button>

          {result && (
            <div className="mt-6">
              <h2 className="mb-3 text-xl font-semibold">检查结果:</h2>
              <pre className="overflow-auto rounded bg-gray-800 p-4 text-sm text-green-400">
                {JSON.stringify(result, null, 2)}
              </pre>

              {result.success && result.status && (
                <div className="mt-4 space-y-2">
                  <div className={`rounded p-3 ${result.status.exists ? 'bg-green-100' : 'bg-red-100'}`}>
                    {result.status.exists ? '✅ 激活码存在' : '❌ 激活码不存在'}
                  </div>
                  <div className={`rounded p-3 ${result.status.isActive ? 'bg-green-100' : 'bg-red-100'}`}>
                    {result.status.isActive ? '✅ 激活码有效' : '❌ 激活码已失效'}
                  </div>
                  <div className={`rounded p-3 ${!result.status.isUsed ? 'bg-green-100' : 'bg-yellow-100'}`}>
                    {!result.status.isUsed ? '✅ 激活码未使用' : '⚠️ 激活码已被使用'}
                  </div>
                  <div className={`rounded p-3 ${result.status.canActivate ? 'bg-green-100' : 'bg-red-100'}`}>
                    {result.status.canActivate ? '✅ 可以激活' : '❌ 不能激活'}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 rounded-lg bg-blue-50 p-4">
          <h3 className="mb-2 font-semibold">测试激活码列表:</h3>
          <ul className="space-y-1 text-sm">
            <li>DADLEARN-329JFLMG</li>
            <li>DADLEARN-AM6Z3GF7</li>
            <li>DADLEARN-EK624C6H</li>
            <li>DADLEARN-KM3VMC2P</li>
            <li>DADLEARN-O91TTDKS</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
