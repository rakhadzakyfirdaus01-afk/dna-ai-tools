"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { ProfileAvatar } from "@/components/profile/profile-media";

export default function ProfilePage() {
  const { data: session, update } = useSession();

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [profileImage, setProfileImage] = useState(
    session?.user?.image ?? "/logo-dna.png"
  );
  const [uploading, setUploading] = useState(false);

  async function uploadImage() {
    if (!selectedImage) {
      toast.error("Silakan pilih gambar atau video terlebih dahulu.");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("image", selectedImage);

      const response = await fetch("/api/profile", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message ?? "Upload gagal");
      }

      if (data.image) {
        setProfileImage(data.image);
        await update({ image: data.image });
        setSelectedImage(null);

        toast.success(
          selectedImage.type.startsWith("video/")
            ? "Video profil berhasil diperbarui."
            : "Foto profil berhasil diperbarui."
        );
      }
    } catch (error) {
      console.error("PROFILE UPLOAD ERROR:", error);
      toast.error(
        error instanceof Error ? error.message : "Gagal mengunggah media profil"
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-card p-6 lg:p-8">
        <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
          Profil Pengguna
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Kelola foto profil dan informasi akun Gmail terhubung.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-6 lg:p-8">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-full border-2 border-primary bg-secondary">
            <ProfileAvatar
              src={profileImage}
              alt="Profile"
              size={96}
              className="h-full w-full"
              showLiveBadge={true}
            />
          </div>

          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-foreground lg:text-2xl">
              {session?.user?.name ?? "Pengguna"}
            </h2>
            <p className="mt-1 break-all font-mono text-sm text-muted-foreground">
              {session?.user?.email}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3 border-t border-border pt-6">
          <p className="text-xs text-muted-foreground">
            Mendukung gambar statis (JPG, PNG) maupun video pendek (MP4, WebM, GIF).
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={(e) => setSelectedImage(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-secondary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-foreground hover:file:bg-accent sm:w-auto"
            />

            <button
              type="button"
              onClick={uploadImage}
              disabled={uploading || !selectedImage}
              className="min-h-[44px] rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50"
            >
              {uploading ? "Mengunggah..." : "Upload Media Profil"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
