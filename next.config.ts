import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Next.js would otherwise write its own AGENTS.md into the repo.
  agentRules: false,
}

export default nextConfig
