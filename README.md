# mcp-iphone-callhistory

Model Context Protocol (MCP) server providing AI assistants access to macOS iPhone call history.

## Features

- **Recent Calls**: Get call history from the last N hours
- **Contact Search**: Search calls by contact name or phone number
- **Call Statistics**: Analyze call patterns (incoming/outgoing, answered/missed, duration)
- **Contact List**: Get most frequent contacts from call history

## How It Works

This MCP server queries the `CallHistory.storedata` SQLite database that macOS syncs from your iPhone. The database is located at:

```
~/Library/Application Support/CallHistoryDB/CallHistory.storedata
```

All queries are **read-only** and do not modify your call history.

## Installation

```bash
cd /Users/dshanklinbv/repos/mcp-iphone-callhistory
npm install
npm run build
```

## Configuration

Add to your Claude Code MCP settings (`~/.config/claude-code/mcp_settings.json`):

```json
{
  "mcpServers": {
    "callhistory": {
      "command": "node",
      "args": [
        "/Users/dshanklinbv/repos/mcp-iphone-callhistory/dist/index.js"
      ]
    }
  }
}
```

## Available Tools

### `get_recent_calls`

Get recent call history within specified hours.

**Parameters:**
- `hours` (number, optional): Number of hours to look back (default: 24)
- `contact` (string, optional): Filter by contact name or phone number

**Example:**
```typescript
// Get all calls from last 24 hours
get_recent_calls({ hours: 24 })

// Get Emily's calls from last week
get_recent_calls({ hours: 168, contact: "Emily" })
```

**Returns:**
```json
[
  {
    "id": 12345,
    "date": "2025-12-07T15:30:00.000Z",
    "duration": 180,
    "address": "+15551234567",
    "name": "Emily Rothrock",
    "answered": true,
    "outgoing": false,
    "read": true,
    "callType": 1,
    "uniqueId": "ABC123"
  }
]
```

### `search_calls_by_contact`

Search call history for a specific contact.

**Parameters:**
- `contact` (string, required): Contact name or phone number

**Example:**
```typescript
search_calls_by_contact({ contact: "Emily" })
```

**Returns:** Array of up to 100 most recent call records (same format as `get_recent_calls`)

### `get_call_stats`

Get call statistics for analysis.

**Parameters:**
- `contact` (string, optional): Filter by specific contact
- `days` (number, optional): Number of days to analyze (default: 30)

**Example:**
```typescript
// Overall stats for last 30 days
get_call_stats({ days: 30 })

// Emily's call stats
get_call_stats({ contact: "Emily", days: 30 })
```

**Returns:**
```json
{
  "totalCalls": 150,
  "incomingCalls": 75,
  "outgoingCalls": 75,
  "answeredCalls": 120,
  "missedCalls": 30,
  "totalDuration": 18000,
  "averageDuration": 120
}
```

### `get_contacts`

Get list of all contacts ordered by call frequency.

**Example:**
```typescript
get_contacts()
```

**Returns:**
```json
[
  {
    "address": "+15551234567",
    "name": "Emily Rothrock",
    "callCount": 45
  },
  {
    "address": "+15559876543",
    "name": "Heather",
    "callCount": 32
  }
]
```

## Call Record Fields

- `id`: Unique record ID
- `date`: ISO timestamp of call
- `duration`: Call duration in seconds
- `address`: Phone number
- `name`: Contact name (if available)
- `answered`: Whether call was answered
- `outgoing`: true = outgoing call, false = incoming
- `read`: Whether call notification was read
- `callType`: 1 = regular call, 16 = FaceTime
- `uniqueId`: Unique identifier for the call

## Privacy & Security

- **Read-only access**: Only queries the database, never modifies
- **Local data**: All data stays on your Mac
- **No network calls**: No data sent anywhere
- **macOS permissions**: Requires Full Disk Access if running from certain apps

## Troubleshooting

### "Database not found" error

The call history database should exist at:
```
~/Library/Application Support/CallHistoryDB/CallHistory.storedata
```

Verify it exists:
```bash
ls -la ~/Library/Application\ Support/CallHistoryDB/
```

### No data returned

- Check if iPhone is syncing with Mac (Settings → Phone → Calls on Other Devices)
- Verify call history isn't disabled on iPhone

### Permission errors

- Grant Full Disk Access to the application running the MCP server
- For Claude Code/iTerm2: System Settings → Privacy & Security → Full Disk Access

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Watch mode during development
npm run watch
```

## Technical Details

- **Database**: SQLite (better-sqlite3)
- **Timestamp conversion**: Apple Core Data epoch (2001-01-01) → ISO 8601
- **Query performance**: Indexed queries on ZDATE field
- **MCP SDK**: @modelcontextprotocol/sdk ^1.0.4

## License

MIT

## Author

Daniel Shanklin
