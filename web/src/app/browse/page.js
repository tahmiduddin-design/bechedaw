"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SearchX } from "lucide-react";
import { toast } from "sonner";
import ListingCard from "@/components/ListingCard";
import Spinner from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, Skeleton } from "@/components/ui/card";
import { publicFetch } from "@/lib/api";

const selectClass =
  "flex h-10 w-full rounded-md border border-orange-200 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-stone-700 dark:bg-stone-900";

function BrowseContent() {
  const searchParams = useSearchParams();
  const initialCategory =
    searchParams.get("categoryId") || searchParams.get("category") || "All";

  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    (async () => {
      try {
        const data = await publicFetch("/api/categories");
        setCategories(data.categories || []);
      } catch {
        setCategories([]);
      }
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ status: "active", sort });
        if (search.trim()) params.set("search", search.trim());
        if (categoryId !== "All") params.set("categoryId", categoryId);
        const data = await publicFetch(`/api/listings?${params.toString()}`);
        if (!cancelled) setListings(data.listings || []);
      } catch (err) {
        if (!cancelled) {
          setListings([]);
          toast.error(err.message || "Could not load listings");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, categoryId, sort]);

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));

  function clearFilters() {
    setSearch("");
    setCategoryId("All");
    setSort("newest");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Browse Listings</h1>
      <p className="mt-2 text-stone-500 dark:text-stone-400">
        Active listings from approved sellers on Bechedaw.com.
      </p>

      <Card className="mt-8 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <Input
                id="search"
                placeholder="Search listings"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              className={selectClass}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="All">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sort">Sort by</Label>
            <select
              id="sort"
              className={selectClass}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
        </div>
      </Card>

      <p className="mt-6 text-sm text-stone-500 dark:text-stone-400">
        {loading
          ? "Searching…"
          : `${listings.length} listing${listings.length === 1 ? "" : "s"} found`}
      </p>

      {loading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-48 w-full rounded-xl" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-orange-200 bg-white px-4 py-16 text-center dark:border-stone-700 dark:bg-stone-900">
          <SearchX className="h-10 w-10 text-orange-500" />
          <h2 className="mt-4 text-lg font-semibold">No listings match your filters</h2>
          <p className="mt-1 max-w-md text-sm text-stone-500 dark:text-stone-400">
            Try a different search term or category — or clear the filters to
            see every active listing.
          </p>
          <Button variant="warm" className="mt-6" onClick={clearFilters}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              categoryName={categoryNames.get(listing.categoryId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<Spinner label="Loading listings..." />}>
      <BrowseContent />
    </Suspense>
  );
}
