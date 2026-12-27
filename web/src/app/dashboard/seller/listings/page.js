"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ConfirmDialog";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatPrice } from "@/lib/constants";

export default function SellerListingsPage() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await authFetch(
          `/api/listings?sellerId=${encodeURIComponent(userId)}&limit=100`,
        );
        if (!cancelled) setListings(data.listings || []);
      } catch (err) {
        if (!cancelled) toast.error(err.message || "Could not load your listings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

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

  if (loading) return <Spinner label="Loading your listings..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">My Listings</h1>
          <p className="mt-1 text-sm text-stone-500">
            {listings.length} listing{listings.length === 1 ? "" : "s"} on Bechedaw.com
          </p>
        </div>
        <Link href="/dashboard/seller/listings/add">
          <Button variant="warm">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Listing
          </Button>
        </Link>
      </div>

      {listings.length === 0 ? (
        <Card className="p-10 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-orange-500" />
          <p className="mt-3 text-sm text-stone-500">
            You have not published any listings yet.
          </p>
          <Link href="/dashboard/seller/listings/add" className="mt-4 inline-block">
            <Button variant="warm">Create Your First Listing</Button>
          </Link>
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
                <p className="text-sm text-stone-500">
                  {formatPrice(listing.price)}
                  {listing.location ? ` · ${listing.location}` : ""}
                </p>
              </div>
              <StatusBadge status={listing.status} />
              <div className="flex gap-2">
                <Link href={`/listings/${listing.id}`}>
                  <Button variant="outline" size="sm">View</Button>
                </Link>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setToDelete(listing)}
                >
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
