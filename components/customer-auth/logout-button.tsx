"use client";

import { Button, showErrorNotification } from "@/components/ui";
import { customerAuthApi } from "@/store/api/customer-auth.api";
import { useCustomerAuthSlug } from "./use-customer-session";

export function CustomerLogoutButton({ onSuccess }: { onSuccess: () => void }) {
  const slug = useCustomerAuthSlug();
  const [logout, { isLoading }] = customerAuthApi.useLogoutMutation();
  async function handleLogout() {
    const result = await logout(slug);
    if (result.error) {
      showErrorNotification({
        message: "Не удалось выйти. Попробуйте ещё раз.",
      });
      return;
    }
    onSuccess();
  }
  return (
    <Button variant="ghost" onClick={handleLogout} loading={isLoading}>
      Выйти
    </Button>
  );
}
