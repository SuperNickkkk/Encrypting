'use client';

import { useWords, useCategories } from '@/stores/progress-store';

export default function DebugPage() {
  const words = useWords();
  const categories = useCategories();

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-4xl font-bold mb-8">🔍 数据加载调试页面</h1>

      <div className="grid gap-6 md:grid-cols-2">
        {/* 分类数据 */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="text-2xl font-bold mb-4">📁 分类数据</h2>
          <div className="space-y-2">
            <p className="text-xl">总分类数: <span className="font-bold text-blue-600">{categories.length}</span></p>
            {categories.length > 0 ? (
              <div className="mt-4 space-y-2">
                {categories.slice(0, 5).map((cat) => (
                  <div key={cat.id} className="p-3 bg-gray-100 rounded-lg">
                    <div className="font-semibold">{cat.icon} {cat.name}</div>
                    <div className="text-sm text-gray-600">ID: {cat.id} | 单词数: {cat.wordCount}</div>
                  </div>
                ))}
                {categories.length > 5 && (
                  <p className="text-sm text-gray-500">... 还有 {categories.length - 5} 个分类</p>
                )}
              </div>
            ) : (
              <p className="text-red-500 font-semibold">❌ 分类数据未加载</p>
            )}
          </div>
        </div>

        {/* 单词数据 */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="text-2xl font-bold mb-4">📚 单词数据</h2>
          <div className="space-y-2">
            <p className="text-xl">总单词数: <span className="font-bold text-green-600">{words.length}</span></p>
            {words.length > 0 ? (
              <div className="mt-4 space-y-2">
                {words.slice(0, 5).map((word) => (
                  <div key={word.id} className="p-3 bg-gray-100 rounded-lg">
                    <div className="font-semibold">{word.word} <span className="text-gray-500">{word.ipa}</span></div>
                    <div className="text-sm text-gray-600">{word.chinese} - {word.example}</div>
                    <div className="text-xs text-blue-500">
                      练习: {word.mastery.attempts}次 | 正确: {word.mastery.correctCount}次 |
                      等级: {word.mastery.difficultyLevel}
                    </div>
                  </div>
                ))}
                {words.length > 5 && (
                  <p className="text-sm text-gray-500">... 还有 {words.length - 5} 个单词</p>
                )}
              </div>
            ) : (
              <p className="text-red-500 font-semibold">❌ 单词数据未加载</p>
            )}
          </div>
        </div>

        {/* 统计信息 */}
        <div className="bg-white rounded-2xl p-6 shadow-lg md:col-span-2">
          <h2 className="text-2xl font-bold mb-4">📊 详细统计</h2>

          {words.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-xl">
                <div className="text-3xl font-bold text-blue-600">{words.length}</div>
                <div className="text-sm text-gray-600">总单词数</div>
              </div>

              <div className="p-4 bg-green-50 rounded-xl">
                <div className="text-3xl font-bold text-green-600">
                  {words.filter(w => w.mastery.attempts > 0).length}
                </div>
                <div className="text-sm text-gray-600">已练习</div>
              </div>

              <div className="p-4 bg-yellow-50 rounded-xl">
                <div className="text-3xl font-bold text-yellow-600">
                  {words.filter(w => w.mastery.difficultyLevel === 3 && w.mastery.correctCount >= 5).length}
                </div>
                <div className="text-sm text-gray-600">已掌握</div>
              </div>

              <div className="p-4 bg-purple-50 rounded-xl">
                <div className="text-3xl font-bold text-purple-600">
                  {categories.length}
                </div>
                <div className="text-sm text-gray-600">分类数</div>
              </div>
            </div>
          ) : (
            <p className="text-red-500">⚠️ 数据未加载，无法显示统计</p>
          )}
        </div>

        {/* 验证关键单词 */}
        {words.length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-lg md:col-span-2">
            <h2 className="text-2xl font-bold mb-4">🔑 关键单词验证</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {['gold', 'silver', 'dinosaur', 'butterfly'].map((testWord) => {
                const found = words.find(w => w.word.toLowerCase() === testWord.toLowerCase());
                return (
                  <div key={testWord} className={`p-4 rounded-xl ${found ? 'bg-green-50' : 'bg-red-50'}`}>
                    <div className="font-semibold">{testWord}</div>
                    <div className={found ? 'text-green-600' : 'text-red-600'}>
                      {found ? '✅ 存在' : '❌ 缺失'}
                    </div>
                    {found && (
                      <div className="text-xs text-gray-500 mt-1">
                        {found.chinese}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 操作按钮 */}
      <div className="mt-8 flex gap-4">
        <button
          onClick={() => window.location.href = '/'}
          className="px-6 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600"
        >
          返回首页
        </button>
        <button
          onClick={() => {
            localStorage.clear();
            window.location.reload();
          }}
          className="px-6 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600"
        >
          清除数据并刷新
        </button>
      </div>

      {/* 控制台日志提示 */}
      <div className="mt-8 p-4 bg-yellow-50 rounded-xl border-2 border-yellow-200">
        <p className="text-lg font-semibold text-yellow-800">💡 提示</p>
        <p className="text-yellow-700">打开浏览器控制台（按 F12）查看数据加载日志</p>
        <p className="text-sm text-yellow-600 mt-2">
          应该能看到: ✅ 已加载 243 个单词，14 个分类
        </p>
      </div>
    </div>
  );
}
