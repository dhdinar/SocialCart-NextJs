/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    proxyClientMaxBodySize: "25mb",
  },
  async rewrites() {
    return [
      {
        source: "/ehome",
        destination: "/eHome",
      },
      {
        source: "/shopAuth",
        destination: "/authentication/shopAuth",
      },
      {
        source: "/backend/:path*",
        destination: "http://localhost:8080/:path*",
      },
    ];
  },
};

export default nextConfig;
