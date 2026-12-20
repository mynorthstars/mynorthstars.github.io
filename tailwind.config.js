// Build-time Tailwind config (used by the Tailwind standalone CLI).
// The brand theme stays in assets/js/tailwind-config.js as the single
// source of truth – it is evaluated here instead of being duplicated.
const fs = require('fs');
const vm = require('vm');

const code = fs.readFileSync('./assets/js/tailwind-config.js', 'utf8');
const sandbox = { tailwind: {} };
vm.runInNewContext(code, sandbox);

module.exports = {
  content: ['./*.html', './assets/js/**/*.js', './assets/i18n/*.js'],
  theme: sandbox.tailwind.config.theme
};
