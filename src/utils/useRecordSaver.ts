import { useState } from "react";
import { addRecord } from "./records";
import type { NewRecord } from "./records";

export type SaveStatus = { ok: boolean; message: string };

export function useRecordSaver() {
  const [status, setStatus] = useState<SaveStatus | null>(null);
  function save(record: NewRecord) {
    try {
      addRecord(record);
      setStatus({ ok: true, message: "Saved to My Records." });
      return true;
    } catch (error) {
      setStatus({ ok: false, message: error instanceof Error ? error.message : "Unable to save this record." });
      return false;
    }
  }
  function clearStatus() { setStatus(null); }
  return { save, status, clearStatus };
}
