"use client";

import { setInstructorAvatar } from "@/app/actions/admin";
import { BlobUploader } from "@/app/components/dashboard/BlobUploader";

export function InstructorAvatarUpload({
  userId,
  currentUrl,
}: {
  userId: string;
  currentUrl?: string | null;
}) {
  return (
    <BlobUploader
      kind="image"
      label="Photo du formateur"
      currentUrl={currentUrl}
      onUploaded={(url) => setInstructorAvatar(userId, url)}
    />
  );
}
