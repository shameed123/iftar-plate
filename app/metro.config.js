const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const buildOutputs = [path.join(__dirname, 'dist'), path.resolve(__dirname, '../api/dist')].map((folder) => {
  const segments = folder.split(/[\\/]/).map((segment) => segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp('^' + segments.join('[\\\\/]') + '(?:[\\\\/]|$)');
});

const existing = config.resolver.blockList;
config.resolver.blockList = [...(Array.isArray(existing) ? existing : existing ? [existing] : []), ...buildOutputs];

module.exports = config;
