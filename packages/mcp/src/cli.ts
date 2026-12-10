#!/usr/bin/env node
import { runMcpCli } from './cli-main.js';

runMcpCli(process.argv.slice(2)).catch((e) => {
  console.error('routerhouse mcp failed to start:', (e as Error).message);
  process.exit(1);
});
