import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { customerAuthApi } from "@/store/api/customer-auth.api";
import type { CustomerAuthProps } from "./types";

export function useCustomerSession(auth?: CustomerAuthProps) {
  const router = useRouter();
  const channel = useRef<BroadcastChannel | null>(null);
  const [checkSession] = customerAuthApi.useLazySessionQuery();
  const slug = auth?.slug;
  const signedIn = auth?.signedIn;

  useEffect(() => {
    if (!slug) return;
    const events =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("customer-session:" + slug)
        : null;
    channel.current = events;
    if (events) events.onmessage = () => router.refresh();

    // Check expiry or account suspension without reloading the menu on every focus.
    async function checkOnReturn() {
      if (!slug || document.hidden || (!signedIn && events)) return;
      const result = await checkSession(slug);
      if (result.isSuccess && result.data !== signedIn) router.refresh();
      if (
        result.error &&
        "status" in result.error &&
        result.error.status === 404
      )
        router.refresh();
    }

    document.addEventListener("visibilitychange", checkOnReturn);
    return () => {
      document.removeEventListener("visibilitychange", checkOnReturn);
      channel.current = null;
      events?.close();
    };
  }, [slug, signedIn, checkSession, router]);

  return () => {
    channel.current?.postMessage("changed");
    router.refresh();
  };
}
