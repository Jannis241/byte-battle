/** Exporting and importing all progress as one JSON file. */

import fs from 'node:fs';
import type { BackupSummary } from '../shared/api';
import { Store } from './db';

export const BACKUP_FORMAT = 'byte-battle-backup';
export const BACKUP_VERSION = 1;

function summary(tables: Record<string, unknown[]>): BackupSummary {
  const n = (t: string) => (Array.isArray(tables[t]) ? tables[t]!.length : 0);
  return {
    submissions: n('submissions'),
    drafts: n('drafts'),
    battles: n('battles'),
    lists: n('lists'),
    notes: n('notes'),
    mocks: n('mocks'),
  };
}

export function writeBackup(store: Store, file: string, appVersion: string): BackupSummary {
  const tables = store.dumpTables();
  const doc = { format: BACKUP_FORMAT, version: BACKUP_VERSION, app: appVersion, exportedAt: new Date().toISOString(), tables };
  fs.writeFileSync(file, JSON.stringify(doc, null, 1));
  return summary(tables);
}

export function readBackup(store: Store, file: string): BackupSummary {
  let doc: { format?: unknown; version?: unknown; tables?: unknown };
  try {
    doc = JSON.parse(fs.readFileSync(file, 'utf8')) as typeof doc;
  } catch {
    throw new Error('This file is not a Byte Battle backup (it is not valid JSON).');
  }
  if (doc.format !== BACKUP_FORMAT) throw new Error('This file is not a Byte Battle backup.');
  if (typeof doc.version !== 'number' || doc.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer Byte Battle. Update the app first.');
  }
  if (typeof doc.tables !== 'object' || doc.tables === null) throw new Error('The backup is damaged.');
  const tables = doc.tables as Record<string, unknown[]>;
  store.restoreTables(tables);
  return summary(tables);
}
