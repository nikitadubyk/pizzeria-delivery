"use client";

import { IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";

import type { RestaurantDto } from "@/api-contracts";
import { Details } from "@/components/details";
import {
  Badge,
  Button,
  Dialog,
  SearchInput,
  Table,
  type TableColumn,
} from "@/components/ui";
import { showSuccessNotification } from "@/components/ui/notification";
import { RestaurantFormDialog } from "@/components/restaurant-form-dialog";
import { ROUTES } from "@/config/routes";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { useSearchQueryValue } from "@/hooks/use-search-query-value";
import { formatDateTime } from "@/lib/date";
import {
  useDeleteRestaurantMutation,
  useGetRestaurantsQuery,
} from "@/store/api/super-admin.api";

import { AdminPageWrapper } from "../admin-page-wrapper";
import { statusPresentation } from "./config";

const RESTAURANTS_PER_PAGE = 10;

const restaurantColumns: readonly TableColumn<RestaurantDto>[] = [
  {
    key: "name",
    header: "Название",
    mobileLayout: "primary",
    render: (restaurant) => (
      <span className="text-label break-words md:whitespace-nowrap">
        {restaurant.name}
      </span>
    ),
    width: 160,
  },
  {
    key: "slug",
    header: "Slug",
    mobileFullWidth: true,
    render: (restaurant) => (
      <code className="bg-surface-muted text-secondary text-caption rounded px-2 py-1 break-all md:whitespace-nowrap">
        {restaurant.slug}
      </code>
    ),
    width: 160,
  },
  {
    key: "status",
    header: "Статус",
    render: (restaurant) => {
      const status = statusPresentation[restaurant.status];

      return <Badge tone={status.tone}>{status.label}</Badge>;
    },
    width: 140,
  },
  {
    key: "createdAt",
    header: "Создан",
    mobileFullWidth: true,
    render: (restaurant) => (
      <time className="whitespace-nowrap" dateTime={restaurant.createdAt}>
        {formatDateTime(restaurant.createdAt)}
      </time>
    ),
    width: 190,
  },
];

const SuperAdminRestaurantsPageContent = () => {
  const router = useRouter();
  const search = useSearchQueryValue();
  const [page, setPage] = useSearchPagination(search);
  const [formOpened, setFormOpened] = useState(false);
  const [editingRestaurant, setEditingRestaurant] =
    useState<RestaurantDto | null>(null);
  const [restaurantToDelete, setRestaurantToDelete] =
    useState<RestaurantDto | null>(null);
  const [deleteDialogOpened, setDeleteDialogOpened] = useState(false);
  const [deleteRestaurant, { isLoading: isDeleting }] =
    useDeleteRestaurantMutation();
  const query = useGetRestaurantsQuery({
    page,
    limit: RESTAURANTS_PER_PAGE,
    search: search || undefined,
  });
  const { data } = query;
  const restaurants = data?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);

  const openCreateDialog = () => {
    setEditingRestaurant(null);
    setFormOpened(true);
  };
  const openEditDialog = (restaurant: RestaurantDto) => {
    setEditingRestaurant(restaurant);
    setFormOpened(true);
  };
  const closeFormDialog = () => setFormOpened(false);
  const openDeleteDialog = (restaurant: RestaurantDto) => {
    setRestaurantToDelete(restaurant);
    setDeleteDialogOpened(true);
  };
  const closeDeleteDialog = () => {
    if (!isDeleting) setDeleteDialogOpened(false);
  };
  const handleDelete = async () => {
    if (!restaurantToDelete) return;

    try {
      await deleteRestaurant({
        restaurantId: restaurantToDelete.id,
      }).unwrap();
      showSuccessNotification({ message: "Ресторан удалён" });
      setDeleteDialogOpened(false);

      if (restaurants.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch {
      // Axios interceptor displays the API error notification.
    }
  };
  const columns: readonly TableColumn<RestaurantDto>[] = [
    ...restaurantColumns,
    {
      key: "actions",
      header: "Действия",
      align: "right",
      mobileLayout: "full",
      render: (restaurant) => (
        <div
          className="gap-xs grid w-full grid-cols-1 md:flex md:w-auto md:flex-nowrap md:justify-end"
          onClick={(event) => event.stopPropagation()}
        >
          <Button
            className="w-full whitespace-nowrap md:w-auto"
            leftSection={<IconEdit aria-hidden="true" size={16} />}
            onClick={() => openEditDialog(restaurant)}
            size="xs"
            variant="ghost"
          >
            Изменить
          </Button>
          <Button
            className="w-full whitespace-nowrap md:w-auto"
            leftSection={<IconTrash aria-hidden="true" size={16} />}
            onClick={() => openDeleteDialog(restaurant)}
            size="xs"
            variant="danger"
          >
            Удалить
          </Button>
        </div>
      ),
      width: 280,
    },
  ];

  return (
    <>
      <AdminPageWrapper className="grid-rows-[auto_auto] md:grid-rows-[auto_minmax(0,1fr)]">
        <div className="gap-md flex flex-wrap items-end justify-between">
          <div>
            <span className="text-caption-strong text-muted uppercase">
              Управление платформой
            </span>
            <h1 className="text-h1 text-text m-0">Рестораны</h1>
          </div>
          <Button
            className="w-full md:w-auto"
            leftSection={<IconPlus aria-hidden="true" size={18} />}
            onClick={openCreateDialog}
          >
            Новый ресторан
          </Button>
        </div>

        <div className="gap-xs flex min-h-0 min-w-0 flex-col">
          <div className="gap-xs flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              className="sm:max-w-96"
              placeholder="Найти ресторан..."
            />
            <div className="flex justify-end">
              <span className="text-caption text-muted">
                {search ? "Найдено" : "Всего"}: {total}
              </span>
            </div>
          </div>

          <Details
            className="flex min-h-0 flex-1 flex-col"
            errorMessage="Не удалось загрузить рестораны"
            query={query}
          >
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <Table
                ariaLabel="Список ресторанов"

                columns={columns}
                emptyState={
                  search
                    ? "По вашему запросу рестораны не найдены"
                    : "Рестораны пока не добавлены"
                }
                getRowAriaLabel={(restaurant) =>
                  `Открыть информацию о ресторане ${restaurant.name}`
                }
                getRowKey={(restaurant) => restaurant.id}
                minWidth={930}
                pagination={{
                  ariaLabel: "Страницы списка ресторанов",
                  onChange: setPage,
                  total: totalPages,
                  value: page,
                  withEdges: true,
                }}
                onRowClick={({ id }) =>
                  router.push(ROUTES.SUPER_ADMIN.restaurant(id))
                }
                rows={restaurants}
              />
            </div>
          </Details>
        </div>
      </AdminPageWrapper>

      <RestaurantFormDialog
        onClose={closeFormDialog}
        opened={formOpened}
        restaurant={editingRestaurant}
      />

      <Dialog
        actions={
          <>
            <Button
              disabled={isDeleting}
              onClick={closeDeleteDialog}
              variant="secondary"
            >
              Отменить
            </Button>
            <Button
              leftSection={<IconTrash aria-hidden="true" size={18} />}
              loading={isDeleting}
              onClick={() => void handleDelete()}
              variant="danger"
            >
              Удалить ресторан
            </Button>
          </>
        }
        closeButtonProps={{ disabled: isDeleting }}
        closeOnClickOutside={!isDeleting}
        closeOnEscape={!isDeleting}
        description="Это действие нельзя отменить. Связанные пользователи ресторана также будут удалены."
        icon={<IconTrash size={22} />}
        onClose={closeDeleteDialog}
        onExitTransitionEnd={() => setRestaurantToDelete(null)}
        opened={deleteDialogOpened}
        title="Удалить ресторан?"
        tone="danger"
      >
        {restaurantToDelete ? (
          <div className="gap-xs bg-danger-soft p-md text-body-sm grid rounded-lg">
            <strong>{restaurantToDelete.name}</strong>
            <code className="text-danger-active break-all">
              {restaurantToDelete.slug}
            </code>
          </div>
        ) : null}
      </Dialog>
    </>
  );
};

const SuperAdminRestaurantsPage = () => (
  <Suspense
    fallback={
      <div
        aria-label="Загрузка списка ресторанов"
        className="min-h-[calc(100dvh-8rem)]"
        role="status"
      />
    }
  >
    <SuperAdminRestaurantsPageContent />
  </Suspense>
);

export default SuperAdminRestaurantsPage;
