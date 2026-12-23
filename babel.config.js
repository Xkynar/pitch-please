module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Drizzle migrations are .sql files, inlined as strings at build time.
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
