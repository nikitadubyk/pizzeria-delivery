"use client";

import { Button, showErrorNotification } from "@/components/ui";
import { customerAuthApi } from "@/store/api/customer-auth.api";

export function CustomerLogoutButton({
  slug,
  onSuccess,
}: {
  slug: string;
  onSuccess: () => void;
}) {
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
