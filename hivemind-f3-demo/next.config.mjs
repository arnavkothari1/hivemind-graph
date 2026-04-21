/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow D3 and framer-motion as client-only packages
  transpilePackages: [],

  // Disable strict mode for D3 refs (avoids double-mount in dev)
  reactStrictMode: false,
};

export default nextConfig;
