import Link from "next/link";
import { Mail, Store } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-orange-100 bg-white dark:border-stone-800 dark:bg-stone-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div>
          <Link href="/" className="flex items-center gap-2 text-lg font-bold">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-white">
              <Store className="h-5 w-5" />
            </span>
            <span>
              Bechedaw<span className="text-red-600">.com</span>
            </span>
          </Link>
          <p className="mt-4 text-sm text-stone-500 dark:text-stone-400">
            A local marketplace where approved sellers list what they sell
            and buyers check out securely.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-stone-500 dark:text-stone-400">
            <li><Link href="/" className="hover:text-red-600">Home</Link></li>
            <li><Link href="/browse" className="hover:text-red-600">Browse Listings</Link></li>
            <li><Link href="/seller/apply" className="hover:text-red-600">Become a Seller</Link></li>
            <li><Link href="/sign-up" className="hover:text-red-600">Sign Up</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide">Dashboards</h3>
          <ul className="mt-4 space-y-2 text-sm text-stone-500 dark:text-stone-400">
            <li><Link href="/dashboard/customer" className="hover:text-red-600">Customer Dashboard</Link></li>
            <li><Link href="/dashboard/seller" className="hover:text-red-600">Seller Dashboard</Link></li>
            <li><Link href="/dashboard/admin" className="hover:text-red-600">Admin Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-stone-500 dark:text-stone-400">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-red-600" />
              hello@bechedaw.com
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-orange-100 py-5 text-center text-sm text-stone-500 dark:border-stone-800 dark:text-stone-400">
        © {new Date().getFullYear()} Bechedaw.com. All rights reserved.
      </div>
    </footer>
  );
}
