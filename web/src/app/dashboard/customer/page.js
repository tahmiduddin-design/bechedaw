"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, ShieldCheck, ShoppingBag, Store, User } from "lucide-react";
import { toast } from "sonner";
import StatCard from "@/components/StatCard";
import Spinner from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatDate, roleLabel } from "@/lib/constants";

export default function CustomerOverviewPage() {
  const { data: session } = useSession();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await authFetch("/api/users/me");
        setProfile(data.user || null);
      } catch (err) {
        toast.error(err.message || "Could not load your profile");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner label="Loading your overview..." />;

  const sellerStatus = profile?.sellerStatus || "none";
  const approved = sellerStatus === "approved";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Welcome{session?.user?.name ? `, ${session.user.name.split(" ")[0]}` : ""}!
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Your Bechedaw.com account at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={User} label="Account Role" value={roleLabel(profile?.role)} index={0} />
        <StatCard icon={ShieldCheck} label="Seller Status" value={sellerStatus} index={1} />
        <StatCard
          icon={BadgeCheck}
          label="Email Verified"
          value={session?.user?.emailVerified ? "Yes" : "No"}
          sub={formatDate(session?.user?.createdAt)}
          index={2}
        />
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Your Account</h2>
        <dl className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-300">
          <div className="flex justify-between gap-4">
            <dt className="text-stone-400">Name</dt>
            <dd>{profile?.name || session?.user?.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-400">Email</dt>
            <dd>{profile?.email || session?.user?.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-stone-400">Phone</dt>
            <dd>{profile?.phone || "—"}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/browse">
            <Button variant="warm">
              <ShoppingBag className="mr-2 h-4 w-4" /> Browse Listings
            </Button>
          </Link>
          {approved ? (
            <Link href="/dashboard/seller">
              <Button variant="outline">
                <Store className="mr-2 h-4 w-4" /> Seller Dashboard
              </Button>
            </Link>
          ) : (
            <Link href="/seller/apply">
              <Button variant="outline">
                <Store className="mr-2 h-4 w-4" /> Become a Seller
              </Button>
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}
