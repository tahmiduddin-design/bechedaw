import { ObjectId } from "mongodb";

function serializeApplication(application) {
  if (!application) return null;
  return {
    id: String(application._id),
    userId: application.userId ?? null,
    userEmail: application.userEmail ?? null,
    name: application.name ?? "",
    shopName: application.shopName ?? "",
    phone: application.phone ?? "",
    address: application.address ?? "",
    description: application.description ?? "",
    status: application.status ?? "pending",
    rejectionReason: application.rejectionReason ?? null,
    reviewedBy: application.reviewedBy ?? null,
    reviewedAt: application.reviewedAt ?? null,
    createdAt: application.createdAt ?? null,
    updatedAt: application.updatedAt ?? null,
  };
}

function findApplication(db, id) {
  const candidates = [String(id)];
  if (ObjectId.isValid(String(id))) {
    candidates.push(new ObjectId(String(id)));
  }
  return db
    .collection("sellerApplications")
    .findOne({ _id: { $in: candidates } });
}

function userFilter(id) {
  const candidates = [String(id)];
  if (ObjectId.isValid(String(id))) {
    candidates.push(new ObjectId(String(id)));
  }
  return { _id: { $in: candidates } };
}

export async function applyAsSeller(req, res, next) {
  try {
    if (
      req.user.role === "seller" ||
      req.user.role === "vendor" ||
      req.user.sellerStatus === "approved"
    ) {
      return res.status(400).json({ message: "User is already a seller" });
    }
    const existing = await req.db.collection("sellerApplications").findOne({
      userId: req.user.id,
      status: "pending",
    });
    if (existing) {
      return res
        .status(409)
        .json({ message: "A pending seller application already exists" });
    }
    const now = new Date();
    const application = {
      userId: req.user.id,
      userEmail: req.user.email,
      name: req.user.name,
      shopName:
        req.body?.shopName || req.body?.businessName || req.user.name || "",
      phone: req.body?.phone || "",
      address: req.body?.address || "",
      description: req.body?.description || "",
      status: "pending",
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    const result = await req.db
      .collection("sellerApplications")
      .insertOne(application);
    return res.status(201).json({
      application: serializeApplication({
        _id: result.insertedId,
        ...application,
      }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyApplication(req, res, next) {
  try {
    const application = await req.db
      .collection("sellerApplications")
      .findOne({ userId: req.user.id }, { sort: { createdAt: -1 } });
    return res.json({ application: serializeApplication(application) });
  } catch (err) {
    return next(err);
  }
}

export async function listApplications(req, res, next) {
  try {
    const filter = {};
    if (["pending", "approved", "rejected"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const applications = await req.db
      .collection("sellerApplications")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();
    return res.json({
      applications: applications.map(serializeApplication),
      count: applications.length,
    });
  } catch (err) {
    return next(err);
  }
}

async function reviewApplication(req, res, next, targetStatus) {
  try {
    const existing = await findApplication(req.db, req.params.id);
    if (!existing) {
      return res
        .status(404)
        .json({ message: "Seller application not found" });
    }
    if (existing.status !== "pending") {
      return res.status(409).json({ message: "Application already reviewed" });
    }

    const now = new Date();
    const updates = {
      status: targetStatus,
      reviewedBy: req.user.id,
      reviewedAt: now,
      updatedAt: now,
    };
    if (targetStatus === "rejected") {
      updates.rejectionReason =
        req.body?.reason || req.body?.rejectionReason || null;
    }

    const result = await req.db
      .collection("sellerApplications")
      .findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" },
      );
    const application = result?.value ?? result;

    const userUpdates = {
      sellerStatus: targetStatus,
      updatedAt: now,
    };
    if (targetStatus === "approved") userUpdates.role = "seller";
    await req.db
      .collection("users")
      .updateOne(userFilter(existing.userId), { $set: userUpdates });

    return res.json({ application: serializeApplication(application) });
  } catch (err) {
    return next(err);
  }
}

export async function approveApplication(req, res, next) {
  return reviewApplication(req, res, next, "approved");
}

export async function rejectApplication(req, res, next) {
  return reviewApplication(req, res, next, "rejected");
}
