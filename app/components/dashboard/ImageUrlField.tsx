"use client";

import { useState } from "react";

import { BlobUploader } from "@/app/components/dashboard/BlobUploader";
import { inputClass } from "@/app/components/dashboard/ui";

export function ImageUrlField({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={url} />
      <input
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="https://…"
        className={inputClass}
        dir="ltr"
      />
      <BlobUploader kind="image" label={label} currentUrl={url || null} onUploaded={setUrl} />
    </div>
  );
}
