"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { authClient, useSession } from "@/lib/auth-client";
import { authFetch } from "@/lib/api";
import { formatDate, roleLabel } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function ProfileSettingsForm() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;

  const [name, setName] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [phone, setPhone] = useState(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const displayName = name ?? user.name ?? "";
  const displayImage = imageUrl ?? user.image ?? "";
  const displayPhone = phone ?? user.phone ?? "";

  async function handleSave(event) {
    event.preventDefault();
    if (!displayName.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      const image = displayImage.trim() || null;
      await authFetch("/api/users/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: displayName.trim(),
          image,
          phone: displayPhone.trim() || null,
        }),
      });
      await authClient.updateUser({
        name: displayName.trim(),
        ...(image ? { image } : {}),
      });
      toast.success("Profile updated!");
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Profile Settings</h1>
        <p className="mt-1 text-sm text-stone-500">
          Update your display name, phone and profile image. Your role is
          managed by Bechedaw.com.
        </p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-4">
          {displayImage ? (
            <img
              src={displayImage}
              alt={user.name || "Profile"}
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 text-2xl font-bold text-white">
              {(user.name || user.email || "B")[0].toUpperCase()}
            </span>
          )}
          <div>
            <p className="flex items-center gap-2 text-lg font-semibold">
              {user.name}
              {user.emailVerified ? (
                <BadgeCheck className="h-4 w-4 text-emerald-600" />
              ) : null}
            </p>
            <p className="text-sm text-stone-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="warm">{roleLabel(user.role)}</Badge>
              {user.isBlocked ? <Badge variant="destructive">Blocked</Badge> : null}
            </div>
            {user.createdAt ? (
              <p className="mt-2 text-xs text-stone-400">
                Member since {formatDate(user.createdAt)}
              </p>
            ) : null}
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-8 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profileName">Full Name</Label>
            <Input
              id="profileName"
              value={displayName}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profilePhone">Phone</Label>
            <Input
              id="profilePhone"
              type="tel"
              placeholder="Phone number"
              value={displayPhone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profileImage">Profile Image URL</Label>
            <Input
              id="profileImage"
              type="url"
              placeholder="https://…"
              value={displayImage}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profileEmail">Email</Label>
            <Input id="profileEmail" value={user.email} disabled />
            <p className="text-xs text-stone-400">Email cannot be changed here.</p>
          </div>
          <Button type="submit" variant="warm" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" /> Save Changes
              </>
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
