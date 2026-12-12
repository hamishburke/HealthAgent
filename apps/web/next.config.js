/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // The tsconfig paths point @health-agent/shared at its TypeScript source,
    // which imports siblings as "./x.js" (NodeNext style). Let webpack find the
    // .ts file behind each .js import, or the build fails with "Module not found".
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      ".js": [".ts", ".tsx", ".js"]
    };
    return config;
  }
};

module.exports = nextConfig;
