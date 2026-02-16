import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@wiki-chatbot/backend'],
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
}

export default nextConfig
