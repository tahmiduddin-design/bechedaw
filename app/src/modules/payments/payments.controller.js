import { ObjectId } from "mongodb";
import Stripe from "stripe";

let stripeClient = null;

function getStripe() {
  if (stripeClient) return stripeClient;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "Missing STRIPE_SECRET_KEY. Copy .env.example to .env and fill it in.",
    );
  }
  stripeClient = new Stripe(key);
  return stripeClient;
}

function clientUrl() {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");
}

function serializePayment(payment) {
  if (!payment) return null;
  return {
    id: String(payment._id),
    userId: payment.userId ?? null,
    listingId: payment.listingId ?? null,
    amount: payment.amount ?? null,
    currency: payment.currency ?? "usd",
    status: payment.status ?? "pending",
    stripeSessionId: payment.stripeSessionId ?? null,
    stripePaymentIntent: payment.stripePaymentIntent ?? null,
    createdAt: payment.createdAt ?? null,
    updatedAt: payment.updatedAt ?? null,
    paidAt: payment.paidAt ?? null,
  };
}

function findListing(db, id) {
  const candidates = [String(id)];
  if (ObjectId.isValid(String(id))) {
    candidates.push(new ObjectId(String(id)));
  }
  return db.collection("listings").findOne({ _id: { $in: candidates } });
}

function resolveAmountCents(body, listing) {
  if (body?.amountCents !== undefined) {
    return Math.round(Number(body.amountCents));
  }
  if (body?.amount !== undefined) return Math.round(Number(body.amount) * 100);
  if (body?.price !== undefined) return Math.round(Number(body.price) * 100);
  if (listing) return Math.round(Number(listing.price) * 100);
  return NaN;
}

export async function createCheckoutSession(req, res, next) {
  try {
    const listingId = req.body?.listingId || req.body?.listing_id || null;
    let listing = null;
    if (listingId) {
      listing = await findListing(req.db, listingId);
      if (!listing) {
        return res.status(404).json({ message: "Listing not found" });
      }
    }

    const amountCents = resolveAmountCents(req.body, listing);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      return res
        .status(400)
        .json({ message: "A valid amount or listing price is required" });
    }

    const currency = String(req.body?.currency || "usd").toLowerCase();
    const productData = {
      name: listing?.title || req.body?.title || "Bechedaw payment",
    };
    if (listing?.description) productData.description = listing.description;

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      success_url:
        process.env.STRIPE_SUCCESS_URL ||
        `${clientUrl()}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:
        process.env.STRIPE_CANCEL_URL || `${clientUrl()}/payment/cancel`,
      client_reference_id: req.user.id,
      metadata: {
        userId: req.user.id,
        listingId: listing ? String(listing._id) : "",
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: amountCents,
            product_data: productData,
          },
        },
      ],
    });

    const now = new Date();
    const payment = {
      userId: req.user.id,
      listingId: listing ? String(listing._id) : null,
      amount: amountCents,
      currency,
      status: "pending",
      stripeSessionId: session.id,
      stripePaymentIntent: session.payment_intent ?? null,
      createdAt: now,
      updatedAt: now,
      paidAt: null,
    };
    const result = await req.db.collection("payments").insertOne(payment);

    return res.status(201).json({
      url: session.url,
      sessionId: session.id,
      payment: serializePayment({ _id: result.insertedId, ...payment }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyCheckout(req, res, next) {
  try {
    const sessionId =
      req.body?.sessionId ||
      req.body?.session_id ||
      req.query?.session_id ||
      req.query?.sessionId;
    if (!sessionId) {
      return res.status(400).json({ message: "sessionId is required" });
    }

    const session = await getStripe().checkout.sessions.retrieve(
      String(sessionId),
    );
    const ownerId = session.metadata?.userId || session.client_reference_id;
    if (ownerId && String(ownerId) !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden: payment does not belong to you" });
    }

    const paid = session.payment_status === "paid";
    const now = new Date();
    const result = await req.db.collection("payments").findOneAndUpdate(
      { stripeSessionId: session.id },
      {
        $set: {
          userId: ownerId ? String(ownerId) : req.user.id,
          listingId: session.metadata?.listingId || null,
          amount: session.amount_total ?? null,
          currency: session.currency ?? "usd",
          status: paid ? "paid" : "pending",
          stripePaymentIntent: session.payment_intent ?? null,
          updatedAt: now,
          ...(paid ? { paidAt: now } : {}),
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true, returnDocument: "after" },
    );
    const payment = result?.value ?? result;

    if (!paid) {
      return res.status(400).json({
        message: "Payment has not completed",
        payment: serializePayment(payment),
      });
    }
    return res.json({
      status: "paid",
      verified: true,
      payment: serializePayment(payment),
    });
  } catch (err) {
    return next(err);
  }
}
