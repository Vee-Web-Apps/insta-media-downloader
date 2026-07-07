import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { DownloadRecord } from "./types";

const DB_NAME = "imd";
const DB_VERSION = 1;

export const STORE = "downloads";
export const BY_CREATED_AT = "by-createdAt";
export const BY_SOURCE = "by-source";

interface ImdSchema extends DBSchema {
  [STORE]: {
    key: string;
    value: DownloadRecord;
    indexes: {
      [BY_CREATED_AT]: number;
      [BY_SOURCE]: string;
    };
  };
}

export type ImdDB = IDBPDatabase<ImdSchema>;

let dbPromise: Promise<ImdDB> | undefined;

export function getDB(): Promise<ImdDB> {
  if (!dbPromise) {
    dbPromise = openDB<ImdSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex(BY_CREATED_AT, "createdAt");
        store.createIndex(BY_SOURCE, "source"); // ← add this
      },
      terminated() {
        dbPromise = undefined;
      },
    });
  }
  return dbPromise;
}
