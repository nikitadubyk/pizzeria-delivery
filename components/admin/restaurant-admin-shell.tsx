"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@mantine/core";
import {
  IconCategory,
  IconPlus,
  IconHome,
  IconPizza,
  IconReceipt,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";
import { AdminShell, type AdminMenuItem } from "@/components/admin/admin-shell";
import { useAppStore } from "@/store/hooks";
import { clearRestaurantToken } from "@/store/auth/restaurant-auth-storage";
import { syncRestaurantSession } from "@/store/auth/restaurant-session";
import {
  hasRestaurantPermission,
  RESTAURANT_PERMISSION as P,
  type RestaurantPermission,
} from "@/lib/auth/restaurant-permissions";
import {
  useRestaurantAdmin,
  useRestaurantIdentity,
} from "./restaurant-auth-guard";

export function RestaurantAdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const store = useAppStore();
  const user = useRestaurantIdentity();
  const { routes } = useRestaurantAdmin();
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const menuItems: (AdminMenuItem & { permission: RestaurantPermission })[] = [
    {
      href: routes.ROOT,
      permission: P.ADMIN_ACCESS,
      icon: IconHome,
      label: "Главная",
    },
    {
      href: routes.CATEGORIES,
      permission: P.MENU_READ,
      icon: IconCategory,
      label: "Категории",
    },
    {
      href: routes.ADDONS,
      permission: P.MENU_READ,
      icon: IconPlus,
      label: "Добавки",
    },
    {
      href: routes.MENU,
      permission: P.MENU_READ,
      icon: IconPizza,
      label: "Меню",
    },
    {
      href: routes.ORDERS,
      permission: P.ORDERS_READ,
      icon: IconReceipt,
      label: "Заказы",
    },
    {
      href: routes.EMPLOYEES,
      permission: P.EMPLOYEES_READ,
      icon: IconUsers,
      label: "Доступ сотрудников",
    },
    {
      href: routes.SETTINGS,
      permission: P.SETTINGS_MANAGE,
      icon: IconSettings,
      label: "Настройки",
    },
  ];

  const handleLogout = () => {
    try {
      clearRestaurantToken();
      syncRestaurantSession(store);
      router.replace(routes.LOGIN);
    } catch {
      setLogoutError("Не удалось выйти. Попробуйте ещё раз.");
    }
  };

  return (
    <AdminShell
      title={user.restaurant.name}
      subtitle="Панель ресторана"
      navigationLabel="Разделы админки ресторана"
      menuItems={menuItems.filter((item) =>
        hasRestaurantPermission(user.role, item.permission)
      )}
      onLogout={handleLogout}
    >
      <main className="p-md md:p-xl min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="gap-lg mx-auto flex min-h-full w-full max-w-7xl flex-col md:h-full md:min-h-0">
          {logoutError && (
            <Alert
              className="bg-danger-soft text-danger-active"
              classNames={{ message: "text-danger-active" }}
              role="alert"
            >
              {logoutError}
            </Alert>
          )}
          {children}
        </div>
      </main>
    </AdminShell>
  );
}
