import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { DownloadRecord } from "./types";

const DB_NAME = "imd";
const DB_VERSION = 2;

export const STORE = "downloads";
export const BY_CREATED_AT = "by-createdAt";
export const BY_SOURCE = "by-source";
export const BY_SOURCE_URL = "by-sourceUrl";

interface ImdSchema extends DBSchema {
  [STORE]: {
    key: string;
    value: DownloadRecord;
    indexes: {
      [BY_CREATED_AT]: number;
      [BY_SOURCE]: string;
      [BY_SOURCE_URL]: string;
    };
  };
}

export type ImdDB = IDBPDatabase<ImdSchema>;

let dbPromise: Promise<ImdDB> | undefined;

export function getDB(): Promise<ImdDB> {
  if (!dbPromise) {
    dbPromise = openDB<ImdSchema>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, tx) {
        if (oldVersion < 1) {
          const store = db.createObjectStore(STORE, { keyPath: "id" });
          store.createIndex(BY_CREATED_AT, "createdAt");
          store.createIndex(BY_SOURCE, "source");
        }
        if (oldVersion < 2) {
          // Existing users: add the new index on the existing store.
          const store = tx.objectStore(STORE);
          store.createIndex(BY_SOURCE_URL, "sourceUrl");
        }
      },
      terminated() {
        dbPromise = undefined;
      },
    });
  }
  return dbPromise;
}
