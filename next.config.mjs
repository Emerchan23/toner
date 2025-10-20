/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['bcryptjs', 'sqlite3'],
  env: {
    TZ: 'America/Sao_Paulo'
  },
  output: 'standalone'
}

export default nextConfig
