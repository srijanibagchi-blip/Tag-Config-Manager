import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  status: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case "DRAFT":
      return <Badge variant="secondary" className="bg-slate-100 text-slate-600 border-slate-200">Draft</Badge>;
    case "PENDING_APPROVAL":
      return <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">Pending</Badge>;
    case "APPROVED":
      return <Badge variant="default" className="bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 shadow-none">Approved</Badge>;
    case "REJECTED":
      return <Badge variant="destructive" className="bg-red-50 text-red-600 border-red-200 shadow-none">Rejected</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
