"use client";

import { useCallback } from "react";

export function useDownloadFile(type: string) {
  return useCallback(
    (content: BlobPart, filename: string) => {
      const link = document.createElement("a");
      const url = URL.createObjectURL(new Blob([content], { type }));
      link.href = url;
      link.download = filename;
      try {
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    },
    [type]
  );
}
