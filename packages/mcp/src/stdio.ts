import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createRouterHouseMcp, NAME, VERSION, type RouterHouseMcpOptions } from './server.js';

/** Runs the RouterHouse MCP server on stdio (Claude Desktop, Claude Code, Cursor, VS Code). stdout carries the protocol. */
export async function serveStdio(o: RouterHouseMcpOptions = {}): Promise<void> {
  const server = createRouterHouseMcp(o);
  await server.connect(new StdioServerTransport());
  console.error(`${NAME} MCP ${VERSION} ready on stdio${o.apiKey ? ' (with your key)' : ' (no key: the small per-IP limit applies)'}`);
}
