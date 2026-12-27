import DashboardGuard from "@/components/DashboardGuard";

export default function SellerDashboardLayout({ children }) {
  return <DashboardGuard role="seller">{children}</DashboardGuard>;
}
