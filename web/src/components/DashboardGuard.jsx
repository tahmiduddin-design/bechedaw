"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardList,
  Home,
  LayoutDashboard,
  PlusCircle,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tags,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import {
  dashboardPathForRole,
  normalizeRole,
  roleLabel,
} from "@/lib/constants";
import Spinner from "./Spinner";
import { cn } from "@/lib/utils";

const NAV_BY_ROLE = {
  customer: [
    { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard },
    { href: "/browse", label: "Browse Listings", icon: ShoppingBag },
    { href: "/seller/apply", label: "Become a Seller", icon: UserCheck },
    { href: "/dashboard/customer/profile", label: "Profile Settings", icon: Settings },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/seller/listings", label: "My Listings", icon: ShoppingBag },
    { href: "/dashboard/seller/listings/add", label: "Add Listing", icon: PlusCircle },
    { href: "/seller/apply", label: "Seller Application", icon: ClipboardList },
    { href: "/dashboard/seller/profile", label: "Profile Settings", icon: Settings },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/admin/categories", label: "Categories", icon: Tags },
    { href: "/dashboard/admin/listings", label: "Listings", icon: ShoppingBag },
    { href: "/dashboard/admin/applications", label: "Seller Applications", icon: UserCheck },
    { href: "/dashboard/admin/profile", label: "Profile Settings", icon: Settings },
  ],
};

export default function DashboardGuard({ role, children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const userRole = user ? normalizeRole(user.role) : null;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace(`/sign-in?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (userRole !== role) {
      toast.error("That dashboard belongs to another role.");
      router.replace(dashboardPathForRole(user.role));
    }
  }, [isPending, user, userRole, role, pathname, router]);

  if (isPending || !user || userRole !== role) {
    return <Spinner label="Checking your session..." />;
  }

  const links = NAV_BY_ROLE[role] || NAV_BY_ROLE.customer;
  const isActive = (href) =>
    href === `/dashboard/${role}`
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <aside className="shrink-0 lg:w-64">
        <div className="rounded-xl border border-orange-100 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900 lg:sticky lg:top-24">
          <div className="mb-4 flex items-center gap-3 px-2">
            {user.image ? (
              <img
                src={user.image}
                alt={user.name || "Profile"}
                className="h-11 w-11 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 font-semibold text-white">
                {(user.name || user.email || "B")[0].toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-stone-500">{user.email}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-orange-600">
                {role === "admin" ? <ShieldCheck className="h-3.5 w-3.5" /> : null}
                {roleLabel(user.role)}
              </p>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href + label}
                href={href}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(href)
                    ? "bg-gradient-to-r from-red-600 to-orange-600 text-white shadow"
                    : "text-stone-700 hover:bg-orange-50 dark:text-stone-300 dark:hover:bg-stone-800",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            ))}
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-orange-50 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Home className="h-4 w-4 shrink-0" /> Back to Home
            </Link>
          </nav>
        </div>
      </aside>

      <section className="min-w-0 flex-1">{children}</section>
    </div>
  );
}
