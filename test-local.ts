/**
 * Quick local test of CallHistory module
 * Run with: npx tsx test-local.ts
 */

import { CallHistory } from './src/callhistory.js';

async function main() {
  console.log('Testing CallHistory module...\n');

  const callHistory = new CallHistory();

  try {
    // Test 1: Get recent calls (last 24 hours)
    console.log('=== Test 1: Recent calls (24 hours) ===');
    const recentCalls = callHistory.getRecentCalls(24);
    console.log(`Found ${recentCalls.length} calls in last 24 hours`);
    if (recentCalls.length > 0) {
      console.log('Sample call:', JSON.stringify(recentCalls[0], null, 2));
    }
    console.log();

    // Test 2: Get call stats (last 7 days)
    console.log('=== Test 2: Call stats (7 days) ===');
    const stats = callHistory.getCallStats(undefined, 7);
    console.log(JSON.stringify(stats, null, 2));
    console.log();

    // Test 3: Get top contacts
    console.log('=== Test 3: Top contacts ===');
    const contacts = callHistory.getContacts();
    console.log(`Found ${contacts.length} unique contacts`);
    console.log('Top 5:');
    contacts.slice(0, 5).forEach((contact, i) => {
      console.log(`${i + 1}. ${contact.name || contact.address} (${contact.callCount} calls)`);
    });
    console.log();

    console.log('✅ All tests passed!');
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    callHistory.close();
  }
}

main();
