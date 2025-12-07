#!/usr/bin/env node

/**
 * MCP Server for iPhone Call History
 * Provides AI assistants access to macOS synced call history
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { CallHistory } from './callhistory.js';

const callHistory = new CallHistory();

const server = new Server(
  {
    name: 'mcp-iphone-callhistory',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * List available MCP tools
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_recent_calls',
        description:
          'Get recent call history within specified hours. Returns call records with timestamps, duration, contact info, and call type (regular/FaceTime). Useful for understanding recent communication patterns.',
        inputSchema: {
          type: 'object',
          properties: {
            hours: {
              type: 'number',
              description: 'Number of hours to look back (default: 24)',
              default: 24,
            },
            contact: {
              type: 'string',
              description:
                'Optional filter by contact name or phone number (partial match)',
            },
          },
        },
      },
      {
        name: 'search_calls_by_contact',
        description:
          'Search call history for a specific contact by name or phone number. Returns up to 100 most recent calls. Useful for reviewing communication history with a specific person.',
        inputSchema: {
          type: 'object',
          properties: {
            contact: {
              type: 'string',
              description: 'Contact name or phone number to search for',
            },
          },
          required: ['contact'],
        },
      },
      {
        name: 'get_call_stats',
        description:
          'Get call statistics (total calls, incoming/outgoing, answered/missed, duration). Optionally filtered by contact. Useful for understanding communication patterns and volume.',
        inputSchema: {
          type: 'object',
          properties: {
            contact: {
              type: 'string',
              description:
                'Optional filter by contact name or phone number',
            },
            days: {
              type: 'number',
              description: 'Number of days to analyze (default: 30)',
              default: 30,
            },
          },
        },
      },
      {
        name: 'get_contacts',
        description:
          'Get list of all contacts from call history, ordered by call frequency. Returns up to 100 most frequent contacts with their call counts. Useful for identifying key contacts.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

/**
 * Handle tool calls
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'get_recent_calls': {
        const hours = (args?.hours as number) || 24;
        const contact = args?.contact as string | undefined;
        const calls = callHistory.getRecentCalls(hours, contact);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(calls, null, 2),
            },
          ],
        };
      }

      case 'search_calls_by_contact': {
        const contact = args?.contact as string;
        if (!contact) {
          throw new Error('Contact parameter is required');
        }
        const calls = callHistory.searchCallsByContact(contact);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(calls, null, 2),
            },
          ],
        };
      }

      case 'get_call_stats': {
        const contact = args?.contact as string | undefined;
        const days = (args?.days as number) || 30;
        const stats = callHistory.getCallStats(contact, days);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(stats, null, 2),
            },
          ],
        };
      }

      case 'get_contacts': {
        const contacts = callHistory.getContacts();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(contacts, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

/**
 * Start the server
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('iPhone Call History MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
