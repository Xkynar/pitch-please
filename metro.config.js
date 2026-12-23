const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle migrations (.sql) are bundled as source, inlined by babel-plugin-inline-import.
config.resolver.sourceExts.push('sql');
// expo-sqlite on web ships a wa-sqlite WebAssembly build.
config.resolver.assetExts.push('wasm');

// expo-sqlite on web needs SharedArrayBuffer, which needs cross-origin isolation.
const enhanceMiddleware = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, metroServer) => {
  const enhanced = enhanceMiddleware ? enhanceMiddleware(middleware, metroServer) : middleware;
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    return enhanced(req, res, next);
  };
};

module.exports = config;
