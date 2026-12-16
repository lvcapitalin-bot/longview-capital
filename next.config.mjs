/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  eslint: {
    // Prevent build failures on CI when ESLint is not configured
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async rewrites() {
    return [
      {
        source: "/properties",
        destination: "/properties/index.html",
      },
      {
        source: "/properties/",
        destination: "/properties/index.html",
      },
      {
        source: "/properties/admin",
        destination: "/properties/admin.html",
      },
    ];
  },
};

export default nextConfig;
