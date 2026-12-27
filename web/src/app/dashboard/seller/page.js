"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, PlusCircle, ShieldCheck, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import StatCard from "@/components/StatCard";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatPrice } from "@/lib/constants";

export default function SellerOverviewPage() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [listings, setListings] = useState([]);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const [listingData, applicationData] = await Promise.all([
          authFetch(`/api/listings?sellerId=${encodeURIComponent(userId)}&limit=100`),
          authFetch("/api/seller-applications/mine"),
        ]);
        if (!cancelled) {
          setListings(listingData.listings || []);
          setApplication(applicationData.application || null);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err.message || "Could not load your seller overview");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) return <Spinner label="Loading your seller overview..." />;

  const approved =
    application?.status === "approved" ||
    session?.user?.role === "seller" ||
    session?.user?.role === "vendor";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Seller Overview</h1>
        <p className="mt-1 text-sm text-stone-500">
          Manage your Bechedaw.com listings and seller application.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={ShoppingBag} label="My Listings" value={listings.length} index={0} />
        <StatCard
          icon={ShieldCheck}
          label="Seller Status"
          value={application?.status || (approved ? "approved" : "none")}
          index={1}
        />
        <StatCard
          icon={ClipboardList}
          label="Application"
          value={application ? application.status : "Not submitted"}
          index={2}
        />
      </div>

      {!approved ? (
        <Card className="p-6">
          <h2 className="text-lg font-semibold">Become an approved seller</h2>
          <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
            {application?.status === "pending"
              ? "Your seller application is under review by a Bechedaw.com admin."
              : application?.status === "rejected"
                ? `Your application was rejected${application.rejectionReason ? `: ${application.rejectionReason}` : "."}`
                : "Submit a seller application to start publishing listings on Bechedaw.com."}
          </p>
          <Link href="/seller/apply" className="mt-4 inline-block">
            <Button variant="warm">
              <ClipboardList className="mr-2 h-4 w-4" /> View Seller Application
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="flex gap-3">
          <Link href="/dashboard/seller/listings/add">
            <Button variant="warm">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Listing
            </Button>
          </Link>
          <Link href="/dashboard/seller/listings">
            <Button variant="outline">Manage Listings</Button>
          </Link>
        </div>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent Listings</h2>
          <Link
            href="/dashboard/seller/listings"
            className="text-sm font-medium text-red-600 hover:underline"
          >
            View all
          </Link>
        </div>
        {listings.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">
            You have no listings yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-orange-50 dark:divide-stone-800">
            {listings.slice(0, 5).map((listing) => (
              <li
                key={listing.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{listing.title}</p>
                  <p className="text-xs text-stone-500">{formatPrice(listing.price)}</p>
                </div>
                <StatusBadge status={listing.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
