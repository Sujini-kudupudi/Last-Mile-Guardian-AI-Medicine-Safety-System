/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["better-sqlite3", "pg", "tesseract.js"],
  images: {
    unoptimized: true,
  },
}

export default nextConfig
