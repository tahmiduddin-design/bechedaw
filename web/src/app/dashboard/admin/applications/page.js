"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ConfirmDialog";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { authFetch } from "@/lib/api";
import { formatDate } from "@/lib/constants";

const selectClass =
  "flex h-10 w-full rounded-md border border-orange-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-stone-700 dark:bg-stone-900";

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [toApprove, setToApprove] = useState(null);
  const [reviewing, setReviewing] = useState(false);

  const loadApplications = useCallback(async () => {
    const query = status === "All" ? "" : `?status=${status}`;
    const data = await authFetch(`/api/seller-applications${query}`);
    setApplications(data.applications || []);
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await loadApplications();
      } catch (err) {
        if (!cancelled) toast.error(err.message || "Could not load applications");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadApplications]);

  async function handleApprove() {
    if (!toApprove) return;
    setReviewing(true);
    try {
      const data = await authFetch(`/api/seller-applications/${toApprove.id}/approve`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      setApplications((current) =>
        current.map((a) => (a.id === toApprove.id ? data.application : a)),
      );
      toast.success("Seller application approved.");
      setToApprove(null);
    } catch (err) {
      toast.error(err.message || "Could not approve the application.");
    } finally {
      setReviewing(false);
    }
  }

  async function handleReject(application) {
    const reason = window.prompt("Rejection reason (optional):");
    if (reason === null) return;
    try {
      const data = await authFetch(`/api/seller-applications/${application.id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ reason: reason.trim() || undefined }),
      });
      setApplications((current) =>
        current.map((a) => (a.id === application.id ? data.application : a)),
      );
      toast.success("Seller application rejected.");
    } catch (err) {
      toast.error(err.message || "Could not reject the application.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Seller Applications
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Approve an application to turn the applicant into a Bechedaw.com seller.
        </p>
      </div>

      <div className="max-w-xs space-y-2">
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          className={selectClass}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="All">All statuses</option>
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading applications..." />
      ) : applications.length === 0 ? (
        <Card className="p-10 text-center text-sm text-stone-500">
          No {status === "All" ? "" : `${status} `}applications found.
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((application) => (
            <Card key={application.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">
                    {application.shopName}
                  </p>
                  <p className="text-sm text-stone-500">
                    {application.name} · {application.userEmail}
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Submitted {formatDate(application.createdAt)}
                    {application.phone ? ` · ${application.phone}` : ""}
                    {application.address ? ` · ${application.address}` : ""}
                  </p>
                </div>
                <StatusBadge status={application.status} />
              </div>
              {application.description ? (
                <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
                  {application.description}
                </p>
              ) : null}
              {application.rejectionReason ? (
                <p className="mt-3 text-sm text-red-600">
                  Reason: {application.rejectionReason}
                </p>
              ) : null}
              {application.status === "pending" ? (
                <div className="mt-4 flex gap-2">
                  <Button variant="warm" size="sm" onClick={() => setToApprove(application)}>
                    <Check className="mr-1 h-4 w-4" /> Approve Seller
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleReject(application)}
                  >
                    <X className="mr-1 h-4 w-4" /> Reject
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toApprove)}
        title="Approve this seller?"
        description={
          toApprove
            ? `${toApprove.shopName} (${toApprove.userEmail}) will become a seller on Bechedaw.com.`
            : ""
        }
        confirmLabel="Approve Seller"
        isConfirming={reviewing}
        onConfirm={handleApprove}
        onCancel={() => setToApprove(null)}
      />
    </div>
  );
}
