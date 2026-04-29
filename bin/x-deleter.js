#!/usr/bin/env node
import('../dist/cli.js').catch((err) => {
  console.error('x-deleter failed to start.');
  console.error(err);
  process.exit(1);
});
