"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, ShoppingBag, Tags } from "lucide-react";
import { toast } from "sonner";
import StatCard from "@/components/StatCard";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authFetch, publicFetch } from "@/lib/api";
import { formatDate } from "@/lib/constants";

export default function AdminOverviewPage() {
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [categoryData, listingData, applicationData] = await Promise.all([
          publicFetch("/api/categories"),
          publicFetch("/api/listings?limit=100"),
          authFetch("/api/seller-applications?status=pending"),
        ]);
        setCategories(categoryData.categories || []);
        setListings(listingData.listings || []);
        setPending(applicationData.applications || []);
      } catch (err) {
        toast.error(err.message || "Could not load the admin overview");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner label="Loading admin overview..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Admin Overview</h1>
        <p className="mt-1 text-sm text-stone-500">
          Manage categories, listings and seller applications on Bechedaw.com.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Tags} label="Categories" value={categories.length} index={0} />
        <StatCard icon={ShoppingBag} label="Listings Loaded" value={listings.length} index={1} />
        <StatCard icon={ClipboardList} label="Pending Applications" value={pending.length} index={2} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/dashboard/admin/categories">
          <Button variant="warm" className="w-full">Manage Categories</Button>
        </Link>
        <Link href="/dashboard/admin/listings">
          <Button variant="outline" className="w-full">Manage Listings</Button>
        </Link>
        <Link href="/dashboard/admin/applications">
          <Button variant="outline" className="w-full">
            Review Applications ({pending.length})
          </Button>
        </Link>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Pending Seller Applications</h2>
          <Link
            href="/dashboard/admin/applications"
            className="text-sm font-medium text-red-600 hover:underline"
          >
            Review all
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">
            No pending applications.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-orange-50 dark:divide-stone-800">
            {pending.slice(0, 5).map((application) => (
              <li
                key={application.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{application.shopName}</p>
                  <p className="text-xs text-stone-500">
                    {application.userEmail} · {formatDate(application.createdAt)}
                  </p>
                </div>
                <StatusBadge status={application.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
