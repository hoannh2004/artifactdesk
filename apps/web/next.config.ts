import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async redirects() {
    return ['login', 'user', 'admin'].map((page) => ({
      source: '/' + page, destination: '/vi/' + page, permanent: false
    }));
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        // Keeps a previewed artifact from sending its frame to another site.
        { key: 'Content-Security-Policy', value: "frame-src 'self'" }
      ]
    }];
  }
};

export default config;
