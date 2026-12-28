/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Our own loader: Vercel's optimizer (/_next/image) is out of quota (402)
    loader: "custom",
    loaderFile: "./lib/imageLoader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
};

module.exports = nextConfig;
