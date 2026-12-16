import { spawnSync } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import { authConfig } from "@/app/api/customer-auth/config";
import { smsPilot } from "@/app/api/customer-auth/smspilot";
import { isRestaurantSlug } from "@/lib/validation/restaurant-slug";

type Endpoint = {
  url: string;
  upstream: { url: string };
  inspect: boolean;
};

const host = "127.0.0.1";
const port = "3100";

async function tunnelUrl() {
  const response = await fetch("http://127.0.0.1:4040/api/endpoints", {
    redirect: "error",
    signal: AbortSignal.timeout(3000),
  }).catch(() => null);
  if (!response?.ok) throw new Error("Сначала запустите npm run ngrok:auth");
  const { endpoints }: { endpoints: Endpoint[] } = await response.json();
  const tunnels = endpoints.filter(
    (endpoint) =>
      endpoint.upstream?.url?.replace(/\/$/, "") === `http://${host}:${port}` &&
      endpoint.url.startsWith("https://")
  );
  const [tunnel] = tunnels;
  if (tunnels.length !== 1 || tunnel.inspect !== false) {
    throw new Error("Нужен один HTTPS-туннель из npm run ngrok:auth");
  }
  return new URL(tunnel.url);
}

async function start() {
  const slug = process.argv[2];
  if (!slug || !isRestaurantSlug(slug))
    throw new Error(
      "Укажите ресторан, например npm run start:ngrok -- pizza-house"
    );

  Object.assign(process.env, { NODE_ENV: "production" });
  loadEnvConfig(process.cwd(), false);
  if (process.env.CUSTOMER_AUTH_PROVIDER !== "smspilot")
    throw new Error(
      "Укажите CUSTOMER_AUTH_PROVIDER=smspilot в .env.production.local"
    );
  authConfig();
  smsPilot();
  if ((process.env.ALTCHA_SECRET?.length ?? 0) < 32)
    throw new Error("Проверьте ALTCHA_SECRET");

  const tunnel = await tunnelUrl();
  const { findPublicRestaurantBySlug, systemDb } = await import("@/lib/prisma");
  const restaurant = await findPublicRestaurantBySlug(slug).finally(() =>
    systemDb.$disconnect()
  );
  if (restaurant?.status !== "ACTIVE")
    throw new Error("Действующий ресторан не найден");

  console.log(
    `Вход через SMSPILOT платный. Витрина ${tunnel.origin}/r/${slug}`
  );
  const result = spawnSync(
    process.execPath,
    [require.resolve("next/dist/bin/next"), "start", "-H", host, "-p", port],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        CUSTOMER_AUTH_NGROK_HOST: tunnel.host,
        CUSTOMER_AUTH_ORIGINS: JSON.stringify({
          [restaurant.id]: tunnel.origin,
        }),
      },
    }
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

start().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Ошибка запуска");
  process.exitCode = 1;
});
