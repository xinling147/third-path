/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['konva', 'react-konva'],
  },
  webpack: (config, { isServer }) => {
    // Stub out canvas for server-side - konva tries to load it in Node env
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push('canvas');
    }
    // Don't resolve canvas for client bundle either
    config.resolve.fallback = {
      ...config.resolve.fallback,
      canvas: false,
    };
    return config;
  },
};

module.exports = nextConfig;
