function sellerStatusFor(user, role) {
  return (
    user.sellerStatus ??
    (role === "seller" || role === "vendor" ? "approved" : "none")
  );
}

function serializeUser(user) {
  if (!user) return null;
  const role = user.role ?? "customer";
  return {
    id: String(user._id),
    name: user.name ?? "",
    email: user.email ?? "",
    image: user.image ?? null,
    phone: user.phone ?? null,
    role,
    isBlocked: Boolean(user.isBlocked),
    sellerStatus: sellerStatusFor(user, role),
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt ?? null,
    updatedAt: user.updatedAt ?? null,
  };
}

export async function getProfile(req, res) {
  return res.json({ user: req.user });
}

export async function getRole(req, res) {
  return res.json({
    id: req.user.id,
    role: req.user.role,
    sellerStatus: req.user.sellerStatus,
    isApprovedSeller:
      req.user.role === "admin" ||
      req.user.role === "seller" ||
      req.user.role === "vendor" ||
      req.user.sellerStatus === "approved",
  });
}

export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    for (const field of ["name", "image", "phone"]) {
      if (req.body?.[field] !== undefined) updates[field] = req.body[field];
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }
    updates.updatedAt = new Date();
    const result = await req.db
      .collection("users")
      .findOneAndUpdate(
        { _id: req.dbUser._id },
        { $set: updates },
        { returnDocument: "after" },
      );
    const user = result?.value ?? result;
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}
