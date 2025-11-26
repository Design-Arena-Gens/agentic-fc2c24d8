/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    typedRoutes: true,
    optimizePackageImports: ["three", "@react-three/fiber", "@react-three/drei"]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "threejs.org",
        pathname: "/examples/models/**"
      }
    ]
  }
};

export default nextConfig;

