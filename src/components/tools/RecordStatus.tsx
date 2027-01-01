import { Link } from "react-router-dom";
import type { SaveStatus } from "../../utils/useRecordSaver";

export default function RecordStatus({ status }: { status: SaveStatus | null }) {
  if (!status) return null;
  return <p role="status" className={"mt-3 text-sm " + (status.ok ? "text-emerald-700" : "text-red-700")}>
    {status.message} {status.ok && <Link to="/records" className="font-semibold underline underline-offset-2">View records</Link>}
  </p>;
}
