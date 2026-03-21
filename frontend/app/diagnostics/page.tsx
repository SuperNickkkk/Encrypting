/**
 * 诊断工具 - 检查环境和配置
 */

'use client';

import { useEffect, useState } from 'react';

export default function DiagnosticsPage() {
  const [diagnostics, setDiagnostics] = useState<any>({});

  useEffect(() => {
    const runDiagnostics = async () => {
      const results: any = {
        environment: {},
        paths: {},
        tests: {},
      };

      // 1. 环境检查
      results.environment.basePathConfig = process.env.NEXT_PUBLIC_BASE_PATH || '(none)';
      results.environment.nodeEnv = process.env.NODE_ENV;
      results.environment.currentUrl = window.location.href;
      results.environment.pathname = window.location.pathname;

      // 2. 路径检测
      const hasEnglishPath = window.location.pathname.startsWith('/english/');
      results.paths.needsBasePath = hasEnglishPath;
      results.paths.detectedBasePath = hasEnglishPath ? '/english' : '';

      // 3. 测试不同的数据路径
      const pathsToTest = [
        '/data/categories.json',
        '/english/data/categories.json',
        './data/categories.json',
      ];

      for (const path of pathsToTest) {
        try {
          const res = await fetch(path);
          results.tests[path] = {
            status: res.status,
            ok: res.ok,
          };
        } catch (error) {
          results.tests[path] = {
            error: (error as Error).message,
          };
        }
      }

      // 4. Window 对象检查
      results.environment.hasWindow = typeof window !== 'undefined';
      results.environment.hasDocument = typeof document !== 'undefined';

      // 5. 公共文件检查
      try {
        const res = await fetch('/categories.json');
        results.tests['/categories.json'] = {
          status: res.status,
          ok: res.ok,
        };
      } catch (e) {
        results.tests['/categories.json'] = {
          error: (e as Error).message,
        };
      }

      setDiagnostics(results);
    };

    runDiagnostics();
  }, []);

  if (Object.keys(diagnostics).length === 0) {
    return <div className="p-8">正在诊断...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">🔍 系统诊断</h1>

        {/* 环境信息 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">环境信息</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(diagnostics.environment, null, 2)}
          </pre>
        </div>

        {/* 路径检测 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">路径检测</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(diagnostics.paths, null, 2)}
          </pre>
        </div>

        {/* 测试结果 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">路径测试结果</h2>
          <pre className="bg-gray-100 p-4 rounded overflow-auto">
            {JSON.stringify(diagnostics.tests, null, 2)}
          </pre>
        </div>

        {/* 建议 */}
        <div className="bg-blue-50 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">💡 建议</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>
              {diagnostics.paths.detectedBasePath ? (
                <span>检测到 basePath: <code>{diagnostics.paths.detectedBasePath}</code></span>
              ) : (
                <span>未检测到 basePath，使用根路径</span>
              )}
            </li>
            <li>
              访问地址应该是: <code>http://localhost:3000{diagnostics.paths.detectedBasePath}/</code>
            </li>
            <li>
              {diagnostics.tests['/data/categories.json']?.ok ? (
                <span className="text-green-600">✅ /data/categories.json 可访问</span>
              ) : (
                <span className="text-red-600">❌ /data/categories.json 不可访问</span>
              )}
            </li>
            <li>
              {diagnostics.tests['/english/data/categories.json']?.ok ? (
                <span className="text-green-600">✅ /english/data/categories.json 可访问</span>
              ) : (
                <span className="text-red-600">❌ /english/data/categories.json 不可访问</span>
              )}
            </li>
          </ul>
        </div>

        {/* 返回按钮 */}
        <div className="mt-6">
          <button
            onClick={() => window.location.href = diagnostics.paths.detectedBasePath || '/'}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            返回首页
          </button>
        </div>
      </div>
    </div>
  );
}
