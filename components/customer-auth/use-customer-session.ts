import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { customerAuthApi } from "@/store/api/customer-auth.api";
import { hasStatus } from "./helpers";
import type { CustomerAuthProps } from "./types";

const activityEvents = ["visibilitychange", "pointerdown", "keydown", "wheel"];

export function useCustomerSession(auth?: CustomerAuthProps) {
  const router = useRouter();
  const channel = useRef<BroadcastChannel | null>(null);
  const [renewSession] = customerAuthApi.useRenewSessionMutation();
  const slug = auth?.slug;
  const renewAfterMs = auth?.session?.renewAfterMs;

  useEffect(() => {
    if (!slug) return;
    const events =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("customer-session:" + slug)
        : null;
    channel.current = events;
    const controller = new AbortController();
    const { signal } = controller;
    let nextRenewal: number | "pending" | "onReturn" =
      Date.now() + (renewAfterMs ?? 0);

    if (events) {
      events.onmessage = ({ data }) => {
        if (data === "changed") return router.refresh();
        if (typeof data?.renewAt === "number") nextRenewal = data.renewAt;
      };
    }

    const renew = async () => {
      nextRenewal = "pending";
      const { data, error } = await renewSession(slug);
      if (signal.aborted) return;
      if (data) {
        nextRenewal = Date.now() + data.renewAfterMs;
        events?.postMessage({ renewAt: nextRenewal });
      } else if (data === null || hasStatus(error, 404)) {
        router.refresh();
      } else if (nextRenewal === "pending") {
        // Avoid retrying on every wheel or keyboard event.
        nextRenewal = "onReturn";
      }
    };

    function onActivity(event?: Event) {
      if (signal.aborted || document.hidden || nextRenewal === "pending")
        return;
      if (nextRenewal === "onReturn") {
        if (event?.type !== "visibilitychange") return;
      } else if (Date.now() < nextRenewal) return;
      void renew();
    }

    if (renewAfterMs !== undefined) {
      if (renewAfterMs === 0) queueMicrotask(onActivity);
      for (const event of activityEvents)
        document.addEventListener(event, onActivity, { passive: true, signal });
    }
    return () => {
      controller.abort();
      channel.current = null;
      events?.close();
    };
  }, [slug, renewAfterMs, renewSession, router]);

  return () => {
    channel.current?.postMessage("changed");
    router.refresh();
  };
}
