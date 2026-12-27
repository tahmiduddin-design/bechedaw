import { ObjectId } from "mongodb";

function serializeCategory(category) {
  if (!category) return null;
  return {
    id: String(category._id),
    name: category.name ?? "",
    slug: category.slug ?? "",
    description: category.description ?? "",
    image: category.image ?? null,
    createdAt: category.createdAt ?? null,
    updatedAt: category.updatedAt ?? null,
  };
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function findCategory(db, id) {
  const filter = ObjectId.isValid(String(id))
    ? { _id: new ObjectId(String(id)) }
    : { _id: String(id) };
  return db.collection("categories").findOne(filter);
}

export async function listCategories(req, res, next) {
  try {
    const categories = await req.db
      .collection("categories")
      .find()
      .sort({ name: 1 })
      .toArray();
    return res.json({ categories: categories.map(serializeCategory) });
  } catch (err) {
    return next(err);
  }
}

export async function getCategory(req, res, next) {
  try {
    const category = await findCategory(req.db, req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    return res.json({ category: serializeCategory(category) });
  } catch (err) {
    return next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name) return res.status(400).json({ message: "Name is required" });
    const now = new Date();
    const category = {
      name,
      slug: slugify(req.body.slug || name),
      description: req.body.description ?? "",
      image: req.body.image ?? null,
      createdAt: now,
      updatedAt: now,
    };
    const result = await req.db.collection("categories").insertOne(category);
    return res
      .status(201)
      .json({ category: serializeCategory({ _id: result.insertedId, ...category }) });
  } catch (err) {
    return next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const existing = await findCategory(req.db, req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Category not found" });
    }
    const updates = {};
    if (typeof req.body?.name === "string" && req.body.name.trim()) {
      updates.name = req.body.name.trim();
    }
    if (typeof req.body?.slug === "string" && req.body.slug.trim()) {
      updates.slug = slugify(req.body.slug);
    }
    if (req.body?.description !== undefined) {
      updates.description = req.body.description;
    }
    if (req.body?.image !== undefined) updates.image = req.body.image;
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }
    updates.updatedAt = new Date();
    const result = await req.db
      .collection("categories")
      .findOneAndUpdate(
        { _id: existing._id },
        { $set: updates },
        { returnDocument: "after" },
      );
    const category = result?.value ?? result;
    return res.json({ category: serializeCategory(category) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const existing = await findCategory(req.db, req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Category not found" });
    }
    await req.db.collection("categories").deleteOne({ _id: existing._id });
    return res.json({
      message: "Category deleted",
      id: String(existing._id),
    });
  } catch (err) {
    return next(err);
  }
}
