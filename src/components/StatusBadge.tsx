import type { StatusKlaim } from "@/lib/data/types";
import { STATUS_LABEL } from "@/lib/workflow";

const GAYA: Record<StatusKlaim, string> = {
  diajukan: "bg-sky-100 text-sky-800",
  disetujui_atasan: "bg-emerald-100 text-emerald-800",
  dibayar: "bg-teal-100 text-teal-800",
  perlu_perbaikan: "bg-amber-100 text-amber-800",
  ditolak: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: StatusKlaim }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${GAYA[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
