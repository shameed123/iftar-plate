module.exports = (api) => {
  api.cache(true);

  return {
    overrides: [{
      // MapLibre copies bundled functions into a Web Worker by stringifying them.
      // The Expo DOM preset adds helpers outside those functions, which the worker cannot access.
      exclude: (filename) => filename != null && /[\\/]node_modules[\\/]maplibre-gl[\\/]dist[\\/]maplibre-gl\.js$/.test(filename),
      presets: ['babel-preset-expo'],
    }],
  };
};
