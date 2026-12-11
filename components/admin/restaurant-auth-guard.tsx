"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/hooks";
import type { RestaurantIdentity } from "@/api-contracts";
import { Details } from "@/components/details";
import { restaurantAdminRoutes } from "@/config/routes";
import { useGetRestaurantMeQuery } from "@/store/api/restaurant-auth.api";
import { clearRestaurantToken } from "@/store/auth/restaurant-auth-storage";
import { syncRestaurantSession } from "@/store/auth/restaurant-session";
import { useAppSelector } from "@/store/hooks";
import {
  selectRestaurantAuth,
  setRestaurantStorageError,
} from "@/store/slices/restaurant-auth.slice";

type RestaurantAdminScope = { id: string; name: string; slug: string };

const RestaurantAdminContext = createContext<RestaurantAdminScope | null>(null);
const RestaurantIdentityContext = createContext<RestaurantIdentity | null>(
  null
);

export function RestaurantAdminProvider({
  restaurant,
  children,
}: {
  restaurant: RestaurantAdminScope;
  children: ReactNode;
}) {
  return (
    <RestaurantAdminContext.Provider value={restaurant}>
      {children}
    </RestaurantAdminContext.Provider>
  );
}

export function useRestaurantAdmin(): {
  restaurant: RestaurantAdminScope;
  routes: ReturnType<typeof restaurantAdminRoutes>;
} {
  const restaurant = useContext(RestaurantAdminContext);
  if (!restaurant) throw new Error("RestaurantAdminProvider is required");
  return { restaurant, routes: restaurantAdminRoutes(restaurant.slug) };
}

export function useRestaurantIdentity(): RestaurantIdentity {
  const identity = useContext(RestaurantIdentityContext);
  if (!identity) throw new Error("RestaurantAuthGuard is required");
  return identity;
}

export function RestaurantAuthGuard({
  children,
  guest = false,
}: {
  children: ReactNode;
  guest?: boolean;
}) {
  const router = useRouter();
  const store = useAppStore();
  const { restaurant, routes } = useRestaurantAdmin();
  const { ROOT: adminHref, LOGIN: loginHref } = routes;
  const {
    token,
    ready,
    error: storageError,
  } = useAppSelector(selectRestaurantAuth);
  const {
    currentData: user,
    error,
    isError,
    isFetching,
    isUninitialized,
    refetch,
  } = useGetRestaurantMeQuery(undefined, {
    skip: !ready || !token || Boolean(storageError),
    refetchOnMountOrArgChange: true,
    refetchOnReconnect: true,
  });
  const unauthorized =
    isError && error && "status" in error && error.status === 401;
  const identity = user?.restaurant.id === restaurant.id ? user : null;
  const redirectToLogin = !guest && (!token || Boolean(user && !identity));
  const redirectToAdmin = guest && Boolean(token && identity && !isError);

  useEffect(() => {
    if (!ready || storageError) return;
    if (unauthorized && !isFetching) {
      try {
        clearRestaurantToken();
      } catch {
        store.dispatch(setRestaurantStorageError());
        return;
      }
      syncRestaurantSession(store);
      return;
    }
    if (redirectToLogin) router.replace(loginHref);
    if (redirectToAdmin) router.replace(adminHref);
  }, [
    adminHref,
    isFetching,
    loginHref,
    ready,
    redirectToAdmin,
    redirectToLogin,
    router,
    storageError,
    store,
    unauthorized,
  ]);

  const checking =
    !ready ||
    (!storageError &&
      (redirectToLogin ||
        redirectToAdmin ||
        Boolean(
          token && (unauthorized || isUninitialized || (!user && !isError))
        )));

  return (
    <Details
      className="flex min-h-dvh w-full flex-col"
      query={{
        isLoading: checking,
        isFetching,
        isError: Boolean(storageError) || (isError && !unauthorized),
      }}
      errorMessage={storageError ?? "Не удалось проверить вход"}
      loadingLabel="Проверка входа…"
      onRetry={() => (storageError ? syncRestaurantSession(store) : refetch())}
    >
      <RestaurantIdentityContext.Provider value={identity}>
        {children}
      </RestaurantIdentityContext.Provider>
    </Details>
  );
}
