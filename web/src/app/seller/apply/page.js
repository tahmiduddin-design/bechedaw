"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Send, Store } from "lucide-react";
import { toast } from "sonner";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { authFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatDate } from "@/lib/constants";

const fieldClass =
  "flex w-full rounded-md border border-orange-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-stone-700 dark:bg-stone-900";

export default function SellerApplyPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/sign-in?redirect=/seller/apply");
    }
  }, [isPending, user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await authFetch("/api/seller-applications/mine");
        if (!cancelled) setApplication(data.application || null);
      } catch (err) {
        if (!cancelled) toast.error(err.message || "Could not load your application");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (isPending || loading || !user) {
    return <Spinner label="Loading your seller application..." />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const data = await authFetch("/api/seller-applications", {
        method: "POST",
        body: JSON.stringify({
          shopName: shopName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          description: description.trim(),
        }),
      });
      setApplication(data.application);
      toast.success("Seller application submitted!");
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Could not submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white">
          <Store className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Become a Seller
          </h1>
          <p className="text-sm text-stone-500">
            Apply on Bechedaw.com and an admin will review your shop.
          </p>
        </div>
      </div>

      {application ? (
        <Card className="mt-8 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{application.shopName}</h2>
            <StatusBadge status={application.status} />
          </div>
          <dl className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-300">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-400">Email</dt>
              <dd>{application.userEmail}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-400">Phone</dt>
              <dd>{application.phone || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-400">Submitted</dt>
              <dd>{formatDate(application.createdAt)}</dd>
            </div>
          </dl>
          {application.description ? (
            <p className="mt-4 text-sm text-stone-500 dark:text-stone-400">
              {application.description}
            </p>
          ) : null}
          {application.status === "pending" ? (
            <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              Your application is under review by the Bechedaw.com team.
            </p>
          ) : null}
          {application.status === "approved" ? (
            <div className="mt-4 space-y-3">
              <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                You are an approved seller. You can now publish listings.
              </p>
              <Link href="/dashboard/seller/listings/add">
                <Button variant="warm">Add a Listing</Button>
              </Link>
            </div>
          ) : null}
          {application.status === "rejected" ? (
            <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              Application rejected.
              {application.rejectionReason
                ? ` Reason: ${application.rejectionReason}`
                : ""}
            </p>
          ) : null}
        </Card>
      ) : (
        <Card className="mt-8 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shopName">Shop / Business Name</Label>
              <Input
                id="shopName"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Your shop name"
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="City or full address"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">What will you sell?</Label>
              <textarea
                id="description"
                className={fieldClass}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell Bechedaw.com buyers about your products or services"
              />
            </div>
            <Button type="submit" variant="warm" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting…
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" /> Submit Application
                </>
              )}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
