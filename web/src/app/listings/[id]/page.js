"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import Spinner from "@/components/Spinner";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { authFetch, publicFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { dashboardPathForRole, formatPrice } from "@/lib/constants";
import { cn } from "@/lib/utils";

export default function ListingDetailsPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [listing, setListing] = useState(null);
  const [categoryName, setCategoryName] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await publicFetch(`/api/listings/${id}`);
        if (!cancelled) setListing(data.listing);
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!listing?.categoryId) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await publicFetch("/api/categories");
        const match = (data.categories || []).find(
          (c) => c.id === listing.categoryId,
        );
        if (!cancelled && match) setCategoryName(match.name);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [listing?.categoryId]);

  if (loading) return <Spinner label="Loading listing..." />;

  if (notFound || !listing) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <ShoppingBag className="h-12 w-12 text-orange-500" />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
          Listing not found
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          This listing may have been removed from Bechedaw.com.
        </p>
        <Link href="/browse" className="mt-6">
          <Button variant="warm">Browse Listings</Button>
        </Link>
      </div>
    );
  }

  const isOwnListing = Boolean(user && String(listing.sellerId) === String(user.id));
  const isActive = listing.status === "active";
  const images = listing.images || [];

  async function handleBuy() {
    if (!user) {
      router.push(`/sign-in?redirect=${encodeURIComponent(`/listings/${id}`)}`);
      return;
    }
    setCheckingOut(true);
    try {
      const data = await authFetch("/api/payments/checkout-session", {
        method: "POST",
        body: JSON.stringify({ listingId: listing.id }),
      });
      if (!data.url) throw new Error("Stripe did not return a checkout URL.");
      window.location.href = data.url;
    } catch (err) {
      toast.error(err.message || "Could not start checkout.");
      setCheckingOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/browse" className="text-sm font-semibold text-red-600 hover:underline">
        ← Back to listings
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="overflow-hidden rounded-2xl border border-orange-100 bg-orange-100 dark:border-stone-800 dark:bg-stone-900">
            {images.length > 0 ? (
              <img
                src={images[selectedImage]}
                alt={listing.title}
                className="h-96 w-full object-cover"
              />
            ) : (
              <div className="flex h-96 items-center justify-center">
                <ShoppingBag className="h-24 w-24 text-orange-400" />
              </div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-3">
              {images.map((image, index) => (
                <button
                  key={image + index}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  className={cn(
                    "h-16 w-20 overflow-hidden rounded-lg border-2",
                    index === selectedImage
                      ? "border-red-600"
                      : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <img src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {categoryName ? <Badge variant="warm">{categoryName}</Badge> : null}
            <StatusBadge status={listing.status} />
            {listing.condition ? (
              <Badge variant="outline">
                <Tag className="mr-1 h-3 w-3" /> {listing.condition}
              </Badge>
            ) : null}
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">
            {listing.title}
          </h1>
          <p className="mt-2 text-3xl font-extrabold text-red-600">
            {formatPrice(listing.price)}
          </p>
          <p className="mt-4 whitespace-pre-line text-stone-600 dark:text-stone-300">
            {listing.description || "No description provided by the seller."}
          </p>

          <Card className="mt-6 p-4">
            <p className="flex items-center gap-2 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              {listing.sellerEmail || "Bechedaw seller"}
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm text-stone-500">
              <MapPin className="h-4 w-4 text-red-600" />
              {listing.location || "Location not specified"}
            </p>
          </Card>

          <div className="mt-6">
            {isOwnListing ? (
              <div className="space-y-3">
                <p className="text-sm text-stone-500">
                  This is your listing on Bechedaw.com.
                </p>
                <Link href={`${dashboardPathForRole(user.role)}/listings`}>
                  <Button variant="warm">Manage My Listings</Button>
                </Link>
              </div>
            ) : !isPending && !user ? (
              <div className="space-y-3">
                <p className="text-sm text-stone-500">
                  Sign in to buy this listing securely through Stripe Checkout.
                </p>
                <Button variant="warm" size="lg" onClick={handleBuy}>
                  <CreditCard className="mr-2 h-4 w-4" /> Sign In to Buy
                </Button>
              </div>
            ) : (
              <Button
                variant="warm"
                size="lg"
                disabled={checkingOut || !isActive}
                onClick={handleBuy}
              >
                {checkingOut ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Redirecting to Stripe…
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-4 w-4" />
                    {isActive ? "Buy Now" : "Not Available"}
                  </>
                )}
              </Button>
            )}
            {isActive ? (
              <p className="mt-3 text-xs text-stone-400">
                Secure checkout by Stripe. Payment is confirmed on
                Bechedaw.com when you return from checkout.
              </p>
            ) : null}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
