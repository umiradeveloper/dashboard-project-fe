/** @type {import('next').NextConfig} */
const API_URL = process.env.API_URL || 'http://localhost:4000';
const nextConfig = {
  reactStrictMode: true,
  // Semua panggilan /api/* diteruskan ke backend NestJS (tanpa masalah CORS)
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
};
export default nextConfig;
