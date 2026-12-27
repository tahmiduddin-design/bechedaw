import { Badge } from "@/components/ui/badge";

const VARIANTS = {
  active: "success",
  approved: "success",
  paid: "success",
  completed: "success",
  pending: "warning",
  sold: "warning",
  draft: "muted",
  archived: "muted",
  rejected: "default",
  cancelled: "muted",
};

export default function StatusBadge({ status }) {
  const value = String(status || "pending").toLowerCase();
  return (
    <Badge variant={VARIANTS[value] || "muted"} className="capitalize">
      {value}
    </Badge>
  );
}
