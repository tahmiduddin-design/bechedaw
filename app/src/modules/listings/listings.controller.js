import { ObjectId } from "mongodb";

const STATUSES = ["active", "draft", "sold", "archived"];

function serializeListing(listing) {
  if (!listing) return null;
  return {
    id: String(listing._id),
    title: listing.title ?? "",
    description: listing.description ?? "",
    price: Number(listing.price ?? 0),
    categoryId: listing.categoryId ?? null,
    sellerId: listing.sellerId ?? null,
    sellerEmail: listing.sellerEmail ?? null,
    images: Array.isArray(listing.images) ? listing.images : [],
    location: listing.location ?? null,
    condition: listing.condition ?? null,
    status: listing.status ?? "active",
    createdAt: listing.createdAt ?? null,
    updatedAt: listing.updatedAt ?? null,
  };
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findListing(db, id) {
  const candidates = [String(id)];
  if (ObjectId.isValid(String(id))) {
    candidates.push(new ObjectId(String(id)));
  }
  return db.collection("listings").findOne({ _id: { $in: candidates } });
}

function normalizeImages(body) {
  if (Array.isArray(body?.images)) return body.images;
  if (body?.image) return [body.image];
  return undefined;
}

function canManage(req, listing) {
  return req.user.role === "admin" || String(listing.sellerId) === req.user.id;
}

export async function listListings(req, res, next) {
  try {
    const filter = {};
    const search = req.query.search || req.query.q;
    if (search) {
      const pattern = new RegExp(escapeRegExp(search), "i");
      filter.$or = [{ title: pattern }, { description: pattern }];
    }
    const categoryId = req.query.categoryId || req.query.category;
    if (categoryId) filter.categoryId = String(categoryId);
    const sellerId = req.query.sellerId || req.query.seller;
    if (sellerId) filter.sellerId = String(sellerId);
    if (req.query.status) filter.status = String(req.query.status);

    const price = {};
    const minPrice = Number(req.query.minPrice);
    if (Number.isFinite(minPrice)) price.$gte = minPrice;
    const maxPrice = Number(req.query.maxPrice);
    if (Number.isFinite(maxPrice)) price.$lte = maxPrice;
    if (Object.keys(price).length > 0) filter.price = price;

    const sorts = {
      "price-asc": { price: 1 },
      price: { price: 1 },
      "price-desc": { price: -1 },
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
    };
    const sort = sorts[req.query.sort] || { createdAt: -1 };

    let cursor = req.db.collection("listings").find(filter).sort(sort);
    if (req.query.limit !== undefined) {
      const limit = Math.min(
        Math.max(Number.parseInt(req.query.limit, 10) || 20, 1),
        100,
      );
      const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
      cursor = cursor.skip((page - 1) * limit).limit(limit);
    }

    const listings = await cursor.toArray();
    return res.json({
      listings: listings.map(serializeListing),
      count: listings.length,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getListing(req, res, next) {
  try {
    const listing = await findListing(req.db, req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    return res.json({ listing: serializeListing(listing) });
  } catch (err) {
    return next(err);
  }
}

export async function createListing(req, res, next) {
  try {
    const title =
      typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const price = Number(req.body?.price);
    if (!title) return res.status(400).json({ message: "Title is required" });
    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({ message: "A valid price is required" });
    }
    const now = new Date();
    const categoryId = req.body.categoryId || req.body.category || null;
    const listing = {
      title,
      description: req.body.description ?? "",
      price,
      categoryId: categoryId ? String(categoryId) : null,
      sellerId: req.user.id,
      sellerEmail: req.user.email,
      images: normalizeImages(req.body) || [],
      location: req.body.location ?? null,
      condition: req.body.condition ?? null,
      status: STATUSES.includes(req.body.status) ? req.body.status : "active",
      createdAt: now,
      updatedAt: now,
    };
    const result = await req.db.collection("listings").insertOne(listing);
    return res
      .status(201)
      .json({ listing: serializeListing({ _id: result.insertedId, ...listing }) });
  } catch (err) {
    return next(err);
  }
}

export async function updateListing(req, res, next) {
  try {
    const existing = await findListing(req.db, req.params.id);
    if (!existing) return res.status(404).json({ message: "Listing not found" });
    if (!canManage(req, existing)) {
      return res.status(403).json({ message: "Forbidden: not your listing" });
    }

    const updates = {};
    if (typeof req.body?.title === "string" && req.body.title.trim()) {
      updates.title = req.body.title.trim();
    }
    if (req.body?.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: "A valid price is required" });
      }
      updates.price = price;
    }
    if (req.body?.description !== undefined) {
      updates.description = req.body.description;
    }
    const categoryId = req.body?.categoryId || req.body?.category;
    if (categoryId !== undefined) {
      updates.categoryId = categoryId ? String(categoryId) : null;
    }
    const images = normalizeImages(req.body);
    if (images !== undefined) updates.images = images;
    if (req.body?.location !== undefined) updates.location = req.body.location;
    if (req.body?.condition !== undefined) {
      updates.condition = req.body.condition;
    }
    if (STATUSES.includes(req.body?.status)) updates.status = req.body.status;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    updates.updatedAt = new Date();
    const result = await req.db
      .collection("listings")
      .findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" },
      );
    const listing = result?.value ?? result;
    return res.json({ listing: serializeListing(listing) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteListing(req, res, next) {
  try {
    const existing = await findListing(req.db, req.params.id);
    if (!existing) return res.status(404).json({ message: "Listing not found" });
    if (!canManage(req, existing)) {
      return res.status(403).json({ message: "Forbidden: not your listing" });
    }
    await req.db.collection("listings").deleteOne({ _id: existing._id });
    return res.json({ message: "Listing deleted", id: String(existing._id) });
  } catch (err) {
    return next(err);
  }
}
