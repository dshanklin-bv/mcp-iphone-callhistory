/**
 * iPhone Call History Query Module
 * Queries macOS CallHistory.storedata database (synced from iPhone)
 */

import Database from 'better-sqlite3';
import * as os from 'os';
import * as path from 'path';

// Apple Core Data reference date: 2001-01-01 00:00:00 UTC
const CORE_DATA_EPOCH = new Date('2001-01-01T00:00:00Z').getTime() / 1000;

export interface CallRecord {
  id: number;
  date: string; // ISO timestamp
  duration: number; // seconds
  address: string; // phone number
  name?: string; // contact name
  answered: boolean;
  outgoing: boolean; // true = outgoing, false = incoming
  read: boolean;
  callType: number; // 1 = regular call, 16 = FaceTime
  uniqueId: string;
}

export interface CallStats {
  totalCalls: number;
  incomingCalls: number;
  outgoingCalls: number;
  answeredCalls: number;
  missedCalls: number;
  totalDuration: number; // seconds
  averageDuration: number; // seconds
}

export class CallHistory {
  private db: Database.Database;
  private dbPath: string;

  constructor() {
    const homeDir = os.homedir();
    this.dbPath = path.join(
      homeDir,
      'Library',
      'Application Support',
      'CallHistoryDB',
      'CallHistory.storedata'
    );

    this.db = new Database(this.dbPath, { readonly: true });
  }

  /**
   * Convert Apple Core Data timestamp to ISO string
   */
  private convertTimestamp(coreDataTimestamp: number): string {
    const unixTimestamp = (coreDataTimestamp + CORE_DATA_EPOCH) * 1000;
    return new Date(unixTimestamp).toISOString();
  }

  /**
   * Get recent calls within specified hours
   */
  getRecentCalls(hours: number = 24, contact?: string): CallRecord[] {
    const hoursAgo = Date.now() / 1000 - CORE_DATA_EPOCH - hours * 3600;

    let query = `
      SELECT
        Z_PK as id,
        ZDATE as date,
        ZDURATION as duration,
        ZADDRESS as address,
        ZNAME as name,
        ZANSWERED as answered,
        ZORIGINATED as outgoing,
        ZREAD as read,
        ZCALLTYPE as callType,
        ZUNIQUE_ID as uniqueId
      FROM ZCALLRECORD
      WHERE ZDATE > ?
    `;

    const params: any[] = [hoursAgo];

    if (contact) {
      query += ' AND (ZADDRESS LIKE ? OR ZNAME LIKE ?)';
      params.push(`%${contact}%`, `%${contact}%`);
    }

    query += ' ORDER BY ZDATE DESC';

    const rows = this.db.prepare(query).all(...params) as any[];

    return rows.map((row) => ({
      id: row.id,
      date: this.convertTimestamp(row.date),
      duration: row.duration,
      address: row.address || '',
      name: row.name || undefined,
      answered: row.answered === 1,
      outgoing: row.outgoing === 1,
      read: row.read === 1,
      callType: row.callType,
      uniqueId: row.uniqueId,
    }));
  }

  /**
   * Search calls by contact (phone number or name)
   */
  searchCallsByContact(contact: string): CallRecord[] {
    const query = `
      SELECT
        Z_PK as id,
        ZDATE as date,
        ZDURATION as duration,
        ZADDRESS as address,
        ZNAME as name,
        ZANSWERED as answered,
        ZORIGINATED as outgoing,
        ZREAD as read,
        ZCALLTYPE as callType,
        ZUNIQUE_ID as uniqueId
      FROM ZCALLRECORD
      WHERE ZADDRESS LIKE ? OR ZNAME LIKE ?
      ORDER BY ZDATE DESC
      LIMIT 100
    `;

    const rows = this.db.prepare(query).all(`%${contact}%`, `%${contact}%`) as any[];

    return rows.map((row) => ({
      id: row.id,
      date: this.convertTimestamp(row.date),
      duration: row.duration,
      address: row.address || '',
      name: row.name || undefined,
      answered: row.answered === 1,
      outgoing: row.outgoing === 1,
      read: row.read === 1,
      callType: row.callType,
      uniqueId: row.uniqueId,
    }));
  }

  /**
   * Get call statistics
   */
  getCallStats(contact?: string, days: number = 30): CallStats {
    const daysAgo = Date.now() / 1000 - CORE_DATA_EPOCH - days * 86400;

    let query = `
      SELECT
        COUNT(*) as totalCalls,
        SUM(CASE WHEN ZORIGINATED = 0 THEN 1 ELSE 0 END) as incomingCalls,
        SUM(CASE WHEN ZORIGINATED = 1 THEN 1 ELSE 0 END) as outgoingCalls,
        SUM(CASE WHEN ZANSWERED = 1 THEN 1 ELSE 0 END) as answeredCalls,
        SUM(CASE WHEN ZANSWERED = 0 AND ZORIGINATED = 0 THEN 1 ELSE 0 END) as missedCalls,
        SUM(ZDURATION) as totalDuration
      FROM ZCALLRECORD
      WHERE ZDATE > ?
    `;

    const params: any[] = [daysAgo];

    if (contact) {
      query += ' AND (ZADDRESS LIKE ? OR ZNAME LIKE ?)';
      params.push(`%${contact}%`, `%${contact}%`);
    }

    const row = this.db.prepare(query).get(...params) as any;

    const totalCalls = row.totalCalls || 0;
    const totalDuration = row.totalDuration || 0;

    return {
      totalCalls,
      incomingCalls: row.incomingCalls || 0,
      outgoingCalls: row.outgoingCalls || 0,
      answeredCalls: row.answeredCalls || 0,
      missedCalls: row.missedCalls || 0,
      totalDuration,
      averageDuration: totalCalls > 0 ? totalDuration / totalCalls : 0,
    };
  }

  /**
   * Get all unique contacts from call history
   */
  getContacts(): Array<{ address: string; name?: string; callCount: number }> {
    const query = `
      SELECT
        ZADDRESS as address,
        ZNAME as name,
        COUNT(*) as callCount
      FROM ZCALLRECORD
      WHERE ZADDRESS IS NOT NULL
      GROUP BY ZADDRESS, ZNAME
      ORDER BY callCount DESC
      LIMIT 100
    `;

    const rows = this.db.prepare(query).all() as any[];

    return rows.map((row) => ({
      address: row.address,
      name: row.name || undefined,
      callCount: row.callCount,
    }));
  }

  close(): void {
    this.db.close();
  }
}
