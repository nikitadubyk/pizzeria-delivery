import { Prisma } from "@/app/generated/prisma/client";
import { ApiError, HttpStatus } from "./api-response";

const missing = {
  restaurant: "Ресторан не найден",
  user: "Пользователь не найден",
  employee: "Сотрудник не найден",
  category: "Категория не найдена",
  ingredient: "Ингредиент не найден",
  addon: "Добавка не найдена",
  product: "Продукт не найден",
};

type Resource = keyof typeof missing;
type ErrorRule = { message: string; status: HttpStatus };

const userErrors = {
  P2002: {
    message: "Пользователь с таким email или телефоном уже существует",
    status: HttpStatus.CONFLICT,
  },
  P2003: { message: missing.restaurant, status: HttpStatus.NOT_FOUND },
};

const rules: Record<Resource, Partial<Record<"P2002" | "P2003", ErrorRule>>> = {
  user: userErrors,
  employee: userErrors,
  restaurant: {
    P2003: {
      message:
        "У ресторана есть история отправок. Переведите ресторан в архив.",
      status: HttpStatus.CONFLICT,
    },
    P2002: {
      message: "Ресторан с таким slug уже существует",
      status: HttpStatus.CONFLICT,
    },
  },
  category: {
    P2003: {
      message: "Нельзя удалить категорию, пока в ней есть продукты",
      status: HttpStatus.CONFLICT,
    },
  },
  ingredient: {
    P2003: {
      message: "Нельзя удалить ингредиент, пока он используется в продуктах",
      status: HttpStatus.CONFLICT,
    },
  },
  addon: {
    P2003: {
      message: "Добавка используется и не может быть удалена",
      status: HttpStatus.CONFLICT,
    },
  },
  product: {
    P2003: {
      message: "Категория, ингредиент или добавка продукта не найдены",
      status: HttpStatus.BAD_REQUEST,
    },
  },
};

export function notFoundError(resource: Resource): ApiError {
  return new ApiError(missing[resource], HttpStatus.NOT_FOUND);
}

export function requireRecord<T>(resource: Resource, value: T | null): T {
  if (value === null) throw notFoundError(resource);
  return value;
}

export async function withRepositoryErrors<T>(
  resource: Resource,
  operation: () => Promise<T>
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") throw notFoundError(resource);
      if (error.code === "P2002" || error.code === "P2003") {
        const rule = rules[resource][error.code];
        if (rule) throw new ApiError(rule.message, rule.status);
      }
    }
    throw error;
  }
}
