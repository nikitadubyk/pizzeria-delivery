"use client";

import { IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { ProductDto } from "@/api-contracts";
import {
  RestaurantPermissionGate,
  RestaurantPermissionPage,
} from "@/components/admin/restaurant-permission-gate";
import { Details } from "@/components/details";
import {
  Badge,
  Button,
  SearchInput,
  Table,
  Toggle,
  Typography,
  type TableColumn,
} from "@/components/ui";
import {
  showErrorNotification,
  showSuccessNotification,
} from "@/components/ui/notification";
import { useRestaurantAdmin } from "@/components/admin/restaurant-auth-guard";
import { useRestaurantPermission } from "@/hooks/use-restaurant-permission";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { useSearchQueryValue } from "@/hooks/use-search-query-value";
import { RESTAURANT_PERMISSION as P } from "@/lib/auth/restaurant-permissions";
import { formatDateTime } from "@/lib/date";
import { getProductStorefrontBlocker } from "@/lib/product-storefront";
import {
  useDeleteProductMutation,
  useGetProductsQuery,
  useUpdateProductAvailabilityMutation,
} from "@/store/api/products.api";

import { ProductDeleteDialog } from "./product-delete-dialog";
import { ProductImage } from "./product-image";

const PRODUCTS_PER_PAGE = 20;

export function ProductList() {
  const router = useRouter();
  const { routes } = useRestaurantAdmin();
  const search = useSearchQueryValue();
  const [page, setPage] = useSearchPagination(search);
  const [productToDelete, setProductToDelete] = useState<ProductDto | null>(
    null
  );
  const [deleteDialogOpened, setDeleteDialogOpened] = useState(false);
  const canManage = useRestaurantPermission(P.MENU_MANAGE);
  const canManageStopList = useRestaurantPermission(P.STOP_LIST_MANAGE);
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [updateProductAvailability, { isLoading: isUpdatingAvailability }] =
    useUpdateProductAvailabilityMutation();
  const query = useGetProductsQuery({
    page,
    limit: PRODUCTS_PER_PAGE,
    search: search || undefined,
  });
  const { data } = query;
  const products = data?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);

  const openDeleteDialog = (product: ProductDto) => {
    setProductToDelete(product);
    setDeleteDialogOpened(true);
  };
  const closeDeleteDialog = () => {
    if (!isDeleting) setDeleteDialogOpened(false);
  };
  const handleDelete = async () => {
    if (!productToDelete) return;

    try {
      await deleteProduct({ productId: productToDelete.id }).unwrap();
      showSuccessNotification({ message: "Продукт удалён" });
      setDeleteDialogOpened(false);

      if (products.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch {
      showErrorNotification({ message: "Не удалось удалить продукт" });
    }
  };

  const handleAvailabilityChange = async (
    product: ProductDto,
    isAvailable: boolean
  ) => {
    try {
      await updateProductAvailability({
        productId: product.id,
        data: { isAvailable },
      }).unwrap();
      showSuccessNotification({
        message: isAvailable
          ? "Продукт показан на витрине"
          : "Продукт скрыт с витрины",
      });
    } catch {
      showErrorNotification({
        message: "Не удалось изменить видимость продукта",
      });
    }
  };

  const columns: readonly TableColumn<ProductDto>[] = [
    {
      key: "image",
      header: "Фото",
      mobileLayout: "hidden",
      render: (product) => <ProductImage product={product} />,
      width: 72,
    },
    {
      key: "name",
      header: "Продукт",
      mobileLayout: "primary",
      render: (product) => (
        <div className="grid min-w-0 gap-1">
          <span className="font-extrabold break-words">{product.name}</span>
          {product.baseComposition ? (
            <span className="text-muted line-clamp-2 text-xs">
              {product.baseComposition}
            </span>
          ) : null}
        </div>
      ),
      width: 220,
    },
    {
      key: "category",
      header: "Категория",
      render: (product) => (
        <span className="break-words">{product.category.name}</span>
      ),
      width: 110,
    },
    {
      key: "sortOrder",
      header: "Порядок",
      render: (product) => product.sortOrder,
      width: 80,
    },
    {
      key: "isAvailable",
      header: "На витрине",
      render: (product) => {
        const blocker = getProductStorefrontBlocker(product);
        if (blocker)
          return <span className="text-muted text-xs">{blocker}</span>;

        const isAvailable = product.isAvailable;

        return canManageStopList ? (
          <div
            className="gap-xs flex items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <Toggle
              aria-label={`Показывать на витрине: ${product.name}`}
              checked={isAvailable}
              disabled={isUpdatingAvailability}
              onChange={(event) =>
                void handleAvailabilityChange(
                  product,
                  event.currentTarget.checked
                )
              }
              size="sm"
            />
            <span className="text-muted text-xs whitespace-nowrap">
              {isAvailable ? "В меню" : "Скрыт"}
            </span>
          </div>
        ) : (
          <Badge tone={isAvailable ? "success" : "neutral"}>
            {isAvailable ? "В меню" : "Скрыт"}
          </Badge>
        );
      },
      width: 130,
    },
    {
      key: "updatedAt",
      header: "Обновлён",
      mobileFullWidth: true,
      render: (product) => (
        <time
          className="block text-xs leading-tight"
          dateTime={product.updatedAt}
        >
          {formatDateTime(product.updatedAt)}
        </time>
      ),
      width: 145,
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Действия",
            align: "right" as const,
            mobileLayout: "full" as const,
            render: (product: ProductDto) => (
              <div className="gap-xs grid w-full grid-cols-1 md:flex md:w-auto md:flex-nowrap md:justify-end">
                <Button
                  aria-label={`Изменить ${product.name}`}
                  className="w-full whitespace-nowrap md:!size-8 md:!min-w-8 md:!p-0 2xl:!h-8 2xl:!w-auto 2xl:!px-3"
                  component={Link}
                  href={routes.menuEditProduct(product.id)}
                  size="xs"
                  variant="ghost"
                >
                  <IconEdit aria-hidden="true" size={16} />
                  <span className="ml-1 md:sr-only 2xl:not-sr-only">
                    Изменить
                  </span>
                </Button>
                <Button
                  aria-label={`Удалить ${product.name}`}
                  className="w-full whitespace-nowrap md:!size-8 md:!min-w-8 md:!p-0 2xl:!h-8 2xl:!w-auto 2xl:!px-3"
                  onClick={() => openDeleteDialog(product)}
                  size="xs"
                  variant="danger"
                >
                  <IconTrash aria-hidden="true" size={16} />
                  <span className="ml-1 md:sr-only 2xl:not-sr-only">
                    Удалить
                  </span>
                </Button>
              </div>
            ),
            width: 100,
          },
        ]
      : []),
  ];

  return (
    <RestaurantPermissionPage permission={P.MENU_READ}>
      <>
        <section className="gap-lg grid min-h-full grid-rows-[auto_auto] md:h-full md:min-h-0 md:grid-rows-[auto_minmax(0,1fr)]">
          <div className="gap-md flex flex-wrap items-end justify-between">
            <div>
              <Typography muted variant="eyebrow">
                Управление меню
              </Typography>
              <Typography className="!text-2xl sm:!text-4xl" variant="h1">
                Продукты
              </Typography>
            </div>
            <RestaurantPermissionGate permission={P.MENU_MANAGE}>
              <Button
                className="w-full md:w-auto"
                component={Link}
                href={routes.MENU_CREATE_PRODUCT}
                leftSection={<IconPlus aria-hidden="true" size={18} />}
              >
                Новый продукт
              </Button>
            </RestaurantPermissionGate>
          </div>

          <div className="gap-xs flex min-h-0 min-w-0 flex-col">
            <div className="gap-xs flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <SearchInput
                className="sm:max-w-md"
                placeholder="Найти продукт..."
              />
              <Typography className="text-right" muted variant="caption">
                {search ? "Найдено" : "Всего"}: {total}
              </Typography>
            </div>

            <Details
              className="flex min-h-0 flex-1 flex-col"
              errorMessage="Не удалось загрузить продукты"
              query={query}
            >
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <Table
                  ariaLabel="Список продуктов"
                  columns={columns}
                  emptyState={
                    search
                      ? "По вашему запросу продукты не найдены"
                      : "Продукты пока не добавлены"
                  }
                  getRowKey={(product) => product.id}
                  getRowAriaLabel={(product) =>
                    `Открыть детали продукта ${product.name}`
                  }
                  minWidth={canManage ? 1000 : 900}
                  onRowClick={(product) =>
                    router.push(routes.menuProduct(product.id))
                  }
                  pagination={{
                    ariaLabel: "Страницы списка продуктов",
                    onChange: setPage,
                    total: totalPages,
                    value: page,
                    withEdges: true,
                  }}
                  rows={products}
                  tableProps={{ horizontalSpacing: "sm" }}
                />
              </div>
            </Details>
          </div>
        </section>

        <ProductDeleteDialog
          categoryName={productToDelete?.category.name}
          isDeleting={isDeleting}
          onClose={closeDeleteDialog}
          onConfirm={() => void handleDelete()}
          onExited={() => setProductToDelete(null)}
          opened={deleteDialogOpened}
          product={productToDelete}
        />
      </>
    </RestaurantPermissionPage>
  );
}
