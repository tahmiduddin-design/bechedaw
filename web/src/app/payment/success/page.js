"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  LayoutDashboard,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Spinner from "@/components/Spinner";
import { authFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { dashboardPathForRole, formatPrice } from "@/lib/constants";

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { data: session } = useSession();
  const [state, setState] = useState(sessionId ? "verifying" : "error");
  const [message, setMessage] = useState(
    sessionId ? "" : "No checkout session was provided.",
  );
  const [amount, setAmount] = useState(null);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await authFetch("/api/payments/checkout-verify", {
          method: "POST",
          body: JSON.stringify({ sessionId }),
        });
        if (!cancelled) {
          setState("paid");
          setAmount(data.payment?.amount ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setState("error");
          setMessage(err.message || "Payment could not be verified.");
          toast.error(err.message || "Payment could not be verified.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const paid = state === "paid";
  const verifying = state === "verifying";
  const dashboardPath = session?.user
    ? dashboardPathForRole(session.user.role)
    : "/sign-in";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 180, damping: 14 }}
        className={`flex h-24 w-24 items-center justify-center rounded-full ${
          paid
            ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950"
            : verifying
              ? "bg-orange-100 text-orange-600 dark:bg-orange-950"
              : "bg-red-100 text-red-600 dark:bg-red-950"
        }`}
      >
        {verifying ? (
          <Loader2 className="h-12 w-12 animate-spin" />
        ) : paid ? (
          <CheckCircle2 className="h-12 w-12" />
        ) : (
          <AlertCircle className="h-12 w-12" />
        )}
      </motion.div>

      <h1 className="mt-8 text-3xl font-extrabold tracking-tight">
        {verifying
          ? "Confirming Your Payment…"
          : paid
            ? "Payment Successful!"
            : "Payment Not Confirmed"}
      </h1>
      <p className="mt-4 text-stone-500 dark:text-stone-400">
        {verifying
          ? "Please wait while Bechedaw.com verifies your Stripe payment."
          : paid
            ? `Thank you for buying on Bechedaw.com.${
                amount ? ` Paid ${formatPrice(amount / 100)}.` : ""
              }`
            : message}
      </p>
      {sessionId ? (
        <p className="mt-3 break-all text-xs text-stone-400">
          Stripe session: {sessionId}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/browse">
          <Button variant="warm">
            <ShoppingBag className="mr-2 h-4 w-4" /> Browse Listings
          </Button>
        </Link>
        <Link href={dashboardPath}>
          <Button variant="outline">
            <LayoutDashboard className="mr-2 h-4 w-4" /> My Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<Spinner label="Confirming your payment..." />}>
      <SuccessContent />
    </Suspense>
  );
}
