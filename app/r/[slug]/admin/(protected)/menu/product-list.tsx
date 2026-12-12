"use client";

import { ActionIcon } from "@mantine/core";
import { IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import type { ProductListItemDto, ProductMoveRequest } from "@/api-contracts";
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
import { createQueryUrl } from "@/lib/url-query";
import { useGetCategoryOptionsQuery } from "@/store/api/categories.api";
import {
  useDeleteProductMutation,
  useGetProductsQuery,
  useMoveProductMutation,
  useUpdateProductAvailabilityMutation,
} from "@/store/api/products.api";

import {
  CATEGORY_QUERY_PARAM,
  getCategoryNeighbor,
  MOVE_ACTIONS,
  PRODUCTS_PER_PAGE,
} from "./config";
import { ProductDeleteDialog } from "./product-delete-dialog";
import { ProductImage } from "./product-image";

export function ProductList() {
  const router = useRouter();
  const { routes } = useRestaurantAdmin();
  const categoryId =
    useSearchParams().get(CATEGORY_QUERY_PARAM)?.trim() || null;
  const search = useSearchQueryValue();
  const [page, setPage] = useSearchPagination(
    JSON.stringify([search, categoryId])
  );
  const [productToDelete, setProductToDelete] =
    useState<ProductListItemDto | null>(null);
  const [deleteDialogOpened, setDeleteDialogOpened] = useState(false);
  const [moveStatus, setMoveStatus] = useState("");
  const [searchReset, setSearchReset] = useState(0);
  const canManage = useRestaurantPermission(P.MENU_MANAGE);
  const canManageStopList = useRestaurantPermission(P.STOP_LIST_MANAGE);
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [moveProduct, { isLoading: isMoving }] = useMoveProductMutation();
  const [updateProductAvailability, { isLoading: isUpdatingAvailability }] =
    useUpdateProductAvailabilityMutation();
  const categoriesQuery = useGetCategoryOptionsQuery();
  const query = useGetProductsQuery({
    page,
    limit: PRODUCTS_PER_PAGE,
    categoryId: categoryId ?? undefined,
    groupByCategory: true,
    search: search || undefined,
  });
  const { currentData: data } = query;
  const products = data?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);
  const canMove = canManage && !search;
  const isMovePending = isMoving || query.isFetching || query.isError;

  const handleCategoryChange = (nextCategoryId: string | null): void => {
    const { pathname, search: currentQuery } = window.location;
    if (nextCategoryId === null) {
      setSearchReset((reset) => reset + 1);
      setPage(1);
    }

    const url =
      nextCategoryId === null
        ? pathname
        : createQueryUrl(pathname, currentQuery, {
            [CATEGORY_QUERY_PARAM]: nextCategoryId,
          });

    if (url !== pathname + currentQuery) {
      window.history.pushState(null, "", url);
    }
  };

  const openDeleteDialog = (product: ProductListItemDto) => {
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
    product: ProductListItemDto,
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

  const handleMove = async (
    product: ProductListItemDto,
    data: ProductMoveRequest,
    directionLabel: string
  ): Promise<void> => {
    setMoveStatus("");
    try {
      await moveProduct({
        productId: product.id,
        categoryId: product.categoryId,
        data,
      }).unwrap();
      setMoveStatus(`Продукт «${product.name}» перемещён ${directionLabel}.`);
    } catch {
      showErrorNotification({
        message: "Не удалось переместить продукт. Попробуйте ещё раз",
      });
    }
  };

  const columns: readonly TableColumn<ProductListItemDto>[] = [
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
          <span className="text-label break-words">{product.name}</span>
          {product.baseComposition ? (
            <span className="text-muted text-caption line-clamp-2">
              {product.baseComposition}
            </span>
          ) : null}
        </div>
      ),
      width: 220,
    },
    {
      key: "isAvailable",
      header: "На витрине",
      render: (product) => {
        const blocker = getProductStorefrontBlocker(product);
        if (blocker)
          return <span className="text-muted text-caption">{blocker}</span>;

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
            <span className="text-muted text-caption whitespace-nowrap">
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
        <time className="text-caption block" dateTime={product.updatedAt}>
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
            render: (product: ProductListItemDto, rowIndex: number) => (
              <div className="gap-xs grid grid-cols-2 md:flex md:items-center md:justify-end">
                {canMove && (
                  <div className="md:gap-xs contents md:flex">
                    {MOVE_ACTIONS.map(({ direction, label, Icon, offset }) => {
                      const boundaryId =
                        direction === "up"
                          ? data?.pageNeighbors?.beforeProductId
                          : data?.pageNeighbors?.afterProductId;
                      const neighborId = getCategoryNeighbor(
                        product,
                        products[rowIndex + offset],
                        boundaryId
                      );
                      const unavailable = !neighborId || isMovePending;
                      const actionLabel = `Переместить «${product.name}» ${label}`;

                      return (
                        <ActionIcon
                          aria-disabled={unavailable}
                          aria-label={actionLabel}
                          className="text-secondary hover:bg-secondary-soft data-disabled:text-muted max-md:w-full"
                          data-disabled={unavailable || undefined}
                          key={direction}
                          onClick={() => {
                            if (neighborId && !isMovePending) {
                              void handleMove(
                                product,
                                { direction, neighborId },
                                label
                              );
                            }
                          }}
                          radius="xl"
                          size="xl"
                          title={actionLabel}
                          variant="subtle"
                        >
                          <Icon aria-hidden="true" size={18} />
                        </ActionIcon>
                      );
                    })}
                  </div>
                )}
                <div className="md:gap-xs contents md:flex">
                  <Button
                    aria-label={`Изменить ${product.name}`}
                    component={Link}
                    href={routes.menuEditProduct(product.id)}
                    leftSection={<IconEdit aria-hidden="true" size={16} />}
                    size="xs"
                    variant="ghost"
                  >
                    Изменить
                  </Button>
                  <Button
                    aria-label={`Удалить ${product.name}`}
                    leftSection={<IconTrash aria-hidden="true" size={16} />}
                    onClick={() => openDeleteDialog(product)}
                    size="xs"
                    variant="danger"
                  >
                    Удалить
                  </Button>
                </div>
              </div>
            ),
            width: canMove ? 310 : 205,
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
              <Typography variant="h1">Продукты</Typography>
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
                key={searchReset}
                placeholder="Найти продукт..."
              />
              <Typography className="text-right" muted variant="caption">
                {search ? "Найдено" : "Всего"}: {total}
              </Typography>
            </div>
            <div
              aria-busy={categoriesQuery.isLoading}
              aria-label="Фильтр по категориям"
              className="gap-xs flex min-w-0 shrink-0 items-center overflow-x-auto px-1 py-1"
              role="group"
            >
              <Button
                aria-pressed={categoryId === null}
                className="shrink-0"
                onClick={() => handleCategoryChange(null)}
                size="sm"
                variant={categoryId === null ? "primary" : "secondary"}
              >
                Все
              </Button>
              {categoriesQuery.data?.map(({ id, name }) => (
                <Button
                  aria-pressed={categoryId === id}
                  className="shrink-0"
                  key={id}
                  onClick={() => handleCategoryChange(id)}
                  size="sm"
                  variant={categoryId === id ? "primary" : "secondary"}
                >
                  {name}
                </Button>
              ))}
            </div>
            {categoriesQuery.isError && (
              <div className="gap-xs flex flex-wrap items-center" role="alert">
                <Typography muted variant="caption">
                  Не удалось загрузить категории.
                </Typography>
                <Button
                  onClick={() => void categoriesQuery.refetch()}
                  size="xs"
                  variant="ghost"
                >
                  Повторить
                </Button>
              </div>
            )}
            {canManage && search && (
              <Typography muted variant="caption">
                Чтобы изменить порядок продуктов, очистите поиск.
              </Typography>
            )}
            <span className="sr-only" role="status">
              {moveStatus}
            </span>

            <Details
              className="flex min-h-0 flex-1 flex-col"
              errorMessage="Не удалось загрузить продукты"
              hasData={Boolean(data)}
              query={query}
            >
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <Table
                  ariaLabel="Список продуктов"
                  columns={columns}
                  emptyState={
                    search
                      ? "По вашему запросу продукты не найдены"
                      : categoryId
                        ? "В этой категории продукты не найдены"
                        : "Продукты пока не добавлены"
                  }
                  getRowGroup={(product) => ({
                    key: product.categoryId,
                    label: product.category.name,
                  })}
                  getRowKey={(product) => product.id}
                  getRowAriaLabel={(product) =>
                    `Открыть детали продукта ${product.name}`
                  }
                  minWidth={canManage ? (canMove ? 880 : 780) : 630}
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
