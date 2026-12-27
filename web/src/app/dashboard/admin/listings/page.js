"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ConfirmDialog";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { authFetch, publicFetch } from "@/lib/api";
import { formatPrice } from "@/lib/constants";

const selectClass =
  "flex h-10 w-full rounded-md border border-orange-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-stone-700 dark:bg-stone-900";

export default function AdminListingsPage() {
  const [listings, setListings] = useState([]);
  const [status, setStatus] = useState("active");
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = useCallback(async () => {
    const params = new URLSearchParams({ limit: "100" });
    if (status !== "All") params.set("status", status);
    const data = await publicFetch(`/api/listings?${params.toString()}`);
    setListings(data.listings || []);
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await loadListings();
      } catch (err) {
        if (!cancelled) toast.error(err.message || "Could not load listings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadListings]);

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await authFetch(`/api/listings/${toDelete.id}`, { method: "DELETE" });
      setListings((current) => current.filter((l) => l.id !== toDelete.id));
      toast.success("Listing deleted.");
      setToDelete(null);
    } catch (err) {
      toast.error(err.message || "Could not delete the listing.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Listings</h1>
        <p className="mt-1 text-sm text-stone-500">
          Every listing on Bechedaw.com. Admins can remove any listing.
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
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="sold">Sold</option>
          <option value="archived">Archived</option>
          <option value="All">All statuses</option>
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading listings..." />
      ) : listings.length === 0 ? (
        <Card className="p-10 text-center text-sm text-stone-500">
          No listings with this status.
        </Card>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => (
            <Card key={listing.id} className="flex flex-wrap items-center gap-4 p-4">
              {listing.images?.[0] ? (
                <img
                  src={listing.images[0]}
                  alt={listing.title}
                  className="h-16 w-20 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-16 w-20 items-center justify-center rounded-lg bg-orange-100 dark:bg-stone-800">
                  <ShoppingBag className="h-6 w-6 text-orange-500" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{listing.title}</p>
                <p className="truncate text-sm text-stone-500">
                  {listing.sellerEmail || "Unknown seller"} · {formatPrice(listing.price)}
                </p>
              </div>
              <StatusBadge status={listing.status} />
              <div className="flex gap-2">
                <Link href={`/listings/${listing.id}`}>
                  <Button variant="outline" size="sm">View</Button>
                </Link>
                <Button variant="destructive" size="sm" onClick={() => setToDelete(listing)}>
                  <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this listing?"
        description={toDelete ? `"${toDelete.title}" will be removed from Bechedaw.com.` : ""}
        confirmLabel="Delete"
        isConfirming={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
