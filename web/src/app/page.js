"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CreditCard,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
} from "lucide-react";
import { toast } from "sonner";
import ListingCard from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, Skeleton } from "@/components/ui/card";
import { publicFetch } from "@/lib/api";

const STEPS = [
  {
    icon: ShoppingBag,
    title: "Browse Listings",
    text: "Search approved listings by category, keyword and price, then open a listing to see the seller's details.",
  },
  {
    icon: CreditCard,
    title: "Pay Securely",
    text: "Buy through Stripe Checkout on Bechedaw.com. Your payment is verified with the seller before it counts as paid.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Sellers",
    text: "Sellers apply first and an admin approves them, so listings on Bechedaw.com come from reviewed accounts.",
  },
];

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [categoryData, listingData] = await Promise.all([
          publicFetch("/api/categories"),
          publicFetch("/api/listings?status=active&limit=6"),
        ]);
        if (!cancelled) {
          setCategories(categoryData.categories || []);
          setListings(listingData.listings || []);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err.message || "Could not load listings. Is the server running?");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-red-700 via-red-600 to-orange-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Buy and Sell on Bechedaw.com
            </h1>
            <p className="mt-5 max-w-xl text-lg text-orange-50/90">
              Bechedaw.com connects buyers with approved local sellers.
              Browse listings by category, pay securely at checkout, and
              sell your own items after a quick application.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/browse">
                <Button
                  size="lg"
                  className="bg-white text-red-700 shadow-lg hover:bg-orange-50"
                >
                  Browse Listings <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/seller/apply">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/60 bg-transparent text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10"
                >
                  Become a Seller
                </Button>
              </Link>
            </div>
            <dl className="mt-10 flex gap-8 text-sm">
              <div>
                <dt className="text-orange-100/80">Categories</dt>
                <dd className="text-xl font-bold">
                  {loading ? "…" : categories.length}
                </dd>
              </div>
              <div>
                <dt className="text-orange-100/80">Active listings</dt>
                <dd className="text-xl font-bold">
                  {loading ? "…" : `${listings.length} shown`}
                </dd>
              </div>
            </dl>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-orange-600">
              Fresh on Bechedaw.com
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Latest Listings
            </h2>
          </div>
          <Link
            href="/browse"
            className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:underline"
          >
            View all listings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-48 w-full rounded-xl" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <p className="mt-8 rounded-lg bg-orange-50 px-4 py-6 text-center text-sm text-stone-600 dark:bg-stone-900 dark:text-stone-300">
            No active listings yet. Approved sellers will add items here —
            or apply to become the first seller on Bechedaw.com.
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                categoryName={categoryNames.get(listing.categoryId)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="bg-white py-16 dark:bg-stone-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-semibold uppercase tracking-wide text-orange-600">
            Looking for something specific?
          </p>
          <h2 className="mt-2 text-center text-3xl font-extrabold tracking-tight">
            Browse by Category
          </h2>
          {categories.length === 0 ? (
            <p className="mt-8 text-center text-sm text-stone-500">
              Categories will appear here once an admin adds them.
            </p>
          ) : (
            <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {categories.map((category, index) => (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06, duration: 0.35 }}
                >
                  <Link
                    href={`/browse?categoryId=${encodeURIComponent(category.id)}`}
                    className="flex h-full flex-col items-center gap-3 rounded-2xl border border-orange-100 bg-[#fff7ec] px-4 py-6 text-center shadow-sm transition hover:-translate-y-1 hover:border-red-200 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white">
                      <Tags className="h-7 w-7" />
                    </span>
                    <span className="text-sm font-semibold leading-snug">
                      {category.name}
                    </span>
                    {category.description ? (
                      <span className="line-clamp-2 text-xs text-stone-500 dark:text-stone-400">
                        {category.description}
                      </span>
                    ) : null}
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">
          How Bechedaw.com Works
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08, duration: 0.35 }}
            >
              <Card className="h-full">
                <CardContent className="pt-6">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-red-600 dark:bg-stone-800">
                    <step.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                    {step.text}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
        <div className="mt-12 rounded-2xl bg-gradient-to-br from-red-700 to-orange-700 px-6 py-10 text-center text-white">
          <Store className="mx-auto h-8 w-8" />
          <h3 className="mt-3 text-2xl font-extrabold">Sell on Bechedaw.com</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-orange-50/90">
            Create an account, submit a seller application, and once an
            admin approves you, start publishing listings.
          </p>
          <Link href="/seller/apply" className="mt-6 inline-block">
            <Button size="lg" className="bg-white text-red-700 hover:bg-orange-50">
              Apply to Sell
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
