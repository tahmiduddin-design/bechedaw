"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, PlusCircle, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ConfirmDialog";
import Spinner from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { authFetch, publicFetch } from "@/lib/api";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function loadCategories() {
    const data = await publicFetch("/api/categories");
    setCategories(data.categories || []);
  }

  useEffect(() => {
    (async () => {
      try {
        await loadCategories();
      } catch (err) {
        toast.error(err.message || "Could not load categories");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setImage("");
  }

  function startEdit(category) {
    setEditingId(category.id);
    setName(category.name || "");
    setDescription(category.description || "");
    setImage(category.image || "");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const body = JSON.stringify({
        name: name.trim(),
        description,
        image: image.trim() || null,
      });
      if (editingId) {
        await authFetch(`/api/categories/${editingId}`, { method: "PATCH", body });
        toast.success("Category updated!");
      } else {
        await authFetch("/api/categories", { method: "POST", body });
        toast.success("Category created!");
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      toast.error(err.message || "Could not save the category.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await authFetch(`/api/categories/${toDelete.id}`, { method: "DELETE" });
      setCategories((current) => current.filter((c) => c.id !== toDelete.id));
      if (editingId === toDelete.id) resetForm();
      toast.success("Category deleted.");
      setToDelete(null);
    } catch (err) {
      toast.error(err.message || "Could not delete the category.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <Spinner label="Loading categories..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Categories</h1>
        <p className="mt-1 text-sm text-stone-500">
          Categories used to filter listings on Bechedaw.com.
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold">
          {editingId ? "Edit Category" : "Add Category"}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Category name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://…"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="warm" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                </>
              ) : editingId ? (
                <>
                  <Save className="mr-2 h-4 w-4" /> Save Changes
                </>
              ) : (
                <>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Category
                </>
              )}
            </Button>
            {editingId ? (
              <Button type="button" variant="outline" onClick={resetForm}>
                <X className="mr-2 h-4 w-4" /> Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        {categories.length === 0 ? (
          <Card className="p-8 text-center text-sm text-stone-500">
            No categories yet. Add the first one above.
          </Card>
        ) : (
          categories.map((category) => (
            <Card key={category.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{category.name}</p>
                <p className="truncate text-sm text-stone-500">
                  {category.slug} · {category.description || "No description"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => startEdit(category)}>
                <Pencil className="mr-1 h-4 w-4" /> Edit
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setToDelete(category)}>
                <Trash2 className="mr-1 h-4 w-4" /> Delete
              </Button>
            </Card>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this category?"
        description={toDelete ? `"${toDelete.name}" will be removed from Bechedaw.com.` : ""}
        confirmLabel="Delete"
        isConfirming={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
