/** @type {import('next').NextConfig} */
const nextConfig = {
  // Plain static files: there is no server.
  output: "export",
  // GitHub Pages serves the site from /<repository name>.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
};

module.exports = nextConfig;
