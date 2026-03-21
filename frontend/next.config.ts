import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 启用 standalone 输出模式（Docker 部署）
  output: 'standalone',

  // 配置基础路径（用于子路径部署）
  basePath: '/english',

  // 禁用 X-Powered-By 头（安全）
  poweredByHeader: false,

  // 避免尾部斜杠重定向问题
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
