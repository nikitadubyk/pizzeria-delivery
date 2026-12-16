"use client";

import { IconEdit, IconPlus, IconTrash, IconUser } from "@tabler/icons-react";
import { Suspense, useState } from "react";
import { Details } from "@/components/details";

import type { RestaurantUserDto, RestaurantUserRole } from "@/api-contracts";
import {
  Badge,
  Button,
  Dialog,
  SearchInput,
  Table,
  Typography,
  type AppBadgeTone,
  type TableColumn,
} from "@/components/ui";
import { showSuccessNotification } from "@/components/ui/notification";
import { useSearchPagination } from "@/hooks/use-search-pagination";
import { useSearchQueryValue } from "@/hooks/use-search-query-value";
import { formatDateTime } from "@/lib/date";
import { joinStrings } from "@/lib/join-strings";
import {
  useDeleteRestaurantUserMutation,
  useGetRestaurantsQuery,
  useGetRestaurantUsersQuery,
} from "@/store/api/super-admin.api";

import { AdminPageWrapper } from "../admin-page-wrapper";
import { UserFormDialog } from "./user-form-dialog";

const USERS_PER_PAGE = 10;
const RESTAURANTS_FOR_SELECT_LIMIT = 100;
const rolePresentation: Record<
  RestaurantUserRole,
  { label: string; tone: AppBadgeTone }
> = {
  OWNER: { label: "Владелец", tone: "primary" },
  EMPLOYEE: { label: "Сотрудник", tone: "info" },
};

const userColumns: readonly TableColumn<RestaurantUserDto>[] = [
  {
    key: "name",
    header: "Пользователь",
    mobileLayout: "primary",
    render: (user) => (
      <span className="text-label break-words md:whitespace-nowrap">
        {user.name ?? "Без имени"}
      </span>
    ),
    width: 180,
  },
  {
    key: "restaurant",
    header: "Ресторан",
    render: (user) => user.restaurant.name,
    width: 180,
  },
  {
    key: "contacts",
    header: "Контакты",
    mobileFullWidth: true,
    render: (user) => (
      <div className="grid gap-1">
        <span className="whitespace-nowrap">{user.phone}</span>
        {user.email ? (
          <span className="text-secondary text-caption break-all">
            {user.email}
          </span>
        ) : null}
      </div>
    ),
    width: 210,
  },
  {
    key: "role",
    header: "Роль",
    render: (user) => {
      const role = rolePresentation[user.role];
      return <Badge tone={role.tone}>{role.label}</Badge>;
    },
    width: 130,
  },
  {
    key: "status",
    header: "Статус",
    render: (user) => (
      <Badge tone={user.isActive ? "success" : "neutral"}>
        {user.isActive ? "Активен" : "Отключён"}
      </Badge>
    ),
    width: 130,
  },
  {
    key: "createdAt",
    header: "Создан",
    render: (user) => (
      <time className="whitespace-nowrap" dateTime={user.createdAt}>
        {formatDateTime(user.createdAt)}
      </time>
    ),
    width: 190,
  },
];

const SuperAdminUsersPageContent = () => {
  const search = useSearchQueryValue();
  const [page, setPage] = useSearchPagination(search);
  const [formOpened, setFormOpened] = useState(false);
  const [editingUser, setEditingUser] = useState<RestaurantUserDto | null>(
    null
  );
  const [userToDelete, setUserToDelete] = useState<RestaurantUserDto | null>(
    null
  );
  const [deleteDialogOpened, setDeleteDialogOpened] = useState(false);
  const [userDetails, setUserDetails] = useState<RestaurantUserDto | null>(
    null
  );
  const [detailsOpened, setDetailsOpened] = useState(false);
  const [deleteUser, { isLoading: isDeleting }] =
    useDeleteRestaurantUserMutation();
  const query = useGetRestaurantUsersQuery({
    page,
    limit: USERS_PER_PAGE,
    search: search || undefined,
  });
  const restaurantsQuery = useGetRestaurantsQuery({
    page: 1,
    limit: RESTAURANTS_FOR_SELECT_LIMIT,
  });
  const { data } = query;
  const { data: restaurantsData } = restaurantsQuery;
  const users = data?.items ?? [];
  const restaurants = restaurantsData?.items ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);

  const openDetailsDialog = (user: RestaurantUserDto) => {
    setUserDetails(user);
    setDetailsOpened(true);
  };
  const closeDetailsDialog = () => setDetailsOpened(false);

  const openCreateDialog = () => {
    setEditingUser(null);
    setFormOpened(true);
  };
  const openEditDialog = (user: RestaurantUserDto) => {
    setEditingUser(user);
    setFormOpened(true);
  };
  const closeFormDialog = () => setFormOpened(false);
  const openDeleteDialog = (user: RestaurantUserDto) => {
    setUserToDelete(user);
    setDeleteDialogOpened(true);
  };
  const closeDeleteDialog = () => {
    if (!isDeleting) setDeleteDialogOpened(false);
  };
  const handleDelete = async () => {
    if (!userToDelete) return;

    try {
      await deleteUser({ userId: userToDelete.id }).unwrap();
      showSuccessNotification({ message: "Пользователь удалён" });
      setDeleteDialogOpened(false);

      if (users.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch {
      // Axios interceptor displays the API error notification.
    }
  };
  const columns: readonly TableColumn<RestaurantUserDto>[] = [
    ...userColumns,
    {
      key: "actions",
      header: "Действия",
      align: "right",
      mobileLayout: "full",
      render: (user) => (
        <div
          className="gap-xs grid w-full grid-cols-1 md:flex md:w-auto md:flex-nowrap md:justify-end"
          onClick={(event) => event.stopPropagation()}
        >
          <Button
            className="w-full whitespace-nowrap md:w-auto"
            leftSection={<IconEdit aria-hidden="true" size={16} />}
            onClick={() => openEditDialog(user)}
            size="xs"
            variant="ghost"
          >
            Изменить
          </Button>
          <Button
            className="w-full whitespace-nowrap md:w-auto"
            leftSection={<IconTrash aria-hidden="true" size={16} />}
            onClick={() => openDeleteDialog(user)}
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
            <Typography muted variant="eyebrow">
              Управление доступом
            </Typography>
            <Typography variant="h1">Пользователи ресторанов</Typography>
          </div>
          <Button
            className="w-full md:w-auto"
            disabled={
              restaurants.length === 0 ||
              restaurantsQuery.isFetching ||
              restaurantsQuery.isError
            }
            leftSection={<IconPlus aria-hidden="true" size={18} />}
            onClick={openCreateDialog}
            title={
              restaurants.length === 0 ? "Сначала создайте ресторан" : undefined
            }
          >
            Новый пользователь
          </Button>
        </div>

        <div className="gap-xs flex min-h-0 min-w-0 flex-col">
          <div className="gap-xs flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              className="sm:max-w-sm"
              placeholder="Найти пользователя..."
            />
            <div className="flex justify-end">
              <Typography muted variant="caption">
                {search ? "Найдено" : "Всего"}: {total}
              </Typography>
            </div>
          </div>

          <Details
            className="flex min-h-0 flex-1 flex-col"
            query={{
              isLoading: query.isLoading || restaurantsQuery.isLoading,
              isFetching: query.isFetching || restaurantsQuery.isFetching,
              isError: query.isError || restaurantsQuery.isError,
            }}
            errorMessage={
              restaurantsQuery.isError
                ? "Не удалось загрузить рестораны"
                : "Не удалось загрузить пользователей"
            }
            onRetry={() => {
              if (query.isError) void query.refetch();
              if (restaurantsQuery.isError) void restaurantsQuery.refetch();
            }}
          >
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <Table
                ariaLabel="Список пользователей ресторанов"

                columns={columns}
                emptyState={
                  search
                    ? "По вашему запросу пользователи не найдены"
                    : "Пользователи пока не добавлены"
                }
                getRowAriaLabel={(user) =>
                  `Открыть информацию о пользователе ${user.name ?? "Без имени"}`
                }
                getRowKey={(user) => user.id}
                minWidth={1260}
                pagination={{
                  ariaLabel: "Страницы списка пользователей",
                  onChange: setPage,
                  total: totalPages,
                  value: page,
                  withEdges: true,
                }}
                onRowClick={openDetailsDialog}
                rows={users}
              />
            </div>
          </Details>
        </div>
      </AdminPageWrapper>

      <UserFormDialog
        onClose={closeFormDialog}
        opened={formOpened}
        restaurants={restaurants}
        user={editingUser}
      />

      <Dialog
        actions={
          <Button onClick={closeDetailsDialog} variant="secondary">
            Закрыть
          </Button>
        }
        description="Полная информация о пользователе ресторана."
        icon={<IconUser size={22} />}
        onClose={closeDetailsDialog}
        onExitTransitionEnd={() => setUserDetails(null)}
        opened={detailsOpened}
        size="lg"
        title={userDetails?.name ?? "Информация о пользователе"}
      >
        {userDetails ? (
          <div>
            <dl className="gap-x-lg gap-y-md m-0 grid grid-cols-1 sm:grid-cols-2">
              <div className="grid min-w-0 gap-1 sm:col-span-2">
                <dt className="text-muted text-caption-strong">Имя</dt>
                <dd className="text-h6 m-0 break-words">
                  {userDetails.name ?? "Не указано"}
                </dd>
              </div>
              <div className="grid min-w-0 gap-1 sm:col-span-2">
                <dt className="text-muted text-caption-strong">Ресторан</dt>
                <dd className="text-label-lg m-0">
                  {userDetails.restaurant.name}
                </dd>
              </div>
              <div className="grid min-w-0 gap-1">
                <dt className="text-muted text-caption-strong">Телефон</dt>
                <dd className="text-label-lg m-0">{userDetails.phone}</dd>
              </div>
              <div className="grid min-w-0 gap-1">
                <dt className="text-muted text-caption-strong">Email</dt>
                <dd className="text-label-lg m-0 break-all">
                  {userDetails.email ?? "Не указан"}
                </dd>
              </div>
              <div className="grid min-w-0 gap-1">
                <dt className="text-muted text-caption-strong">Роль</dt>
                <dd className="m-0">
                  <Badge tone={rolePresentation[userDetails.role].tone}>
                    {rolePresentation[userDetails.role].label}
                  </Badge>
                </dd>
              </div>
              <div className="grid min-w-0 gap-1">
                <dt className="text-muted text-caption-strong">Статус</dt>
                <dd className="m-0">
                  <Badge tone={userDetails.isActive ? "success" : "neutral"}>
                    {userDetails.isActive ? "Активен" : "Отключён"}
                  </Badge>
                </dd>
              </div>
              <div className="grid min-w-0 gap-1 sm:col-span-2">
                <dt className="text-muted text-caption-strong">
                  ID пользователя
                </dt>
                <dd className="m-0">
                  <code className="text-secondary text-caption break-all">
                    {userDetails.id}
                  </code>
                </dd>
              </div>
              <div className="grid min-w-0 gap-1 sm:col-span-2">
                <dt className="text-muted text-caption-strong">ID ресторана</dt>
                <dd className="m-0">
                  <code className="text-secondary text-caption break-all">
                    {userDetails.restaurantId}
                  </code>
                </dd>
              </div>
              <div className="grid min-w-0 gap-1">
                <dt className="text-muted text-caption-strong">Создан</dt>
                <dd className="text-label-lg m-0">
                  <time dateTime={userDetails.createdAt}>
                    {formatDateTime(userDetails.createdAt)}
                  </time>
                </dd>
              </div>
              <div className="grid min-w-0 gap-1">
                <dt className="text-muted text-caption-strong">Обновлён</dt>
                <dd className="text-label-lg m-0">
                  <time dateTime={userDetails.updatedAt}>
                    {formatDateTime(userDetails.updatedAt)}
                  </time>
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Dialog>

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
              Удалить пользователя
            </Button>
          </>
        }
        closeButtonProps={{ disabled: isDeleting }}
        closeOnClickOutside={!isDeleting}
        closeOnEscape={!isDeleting}
        description="Это действие нельзя отменить. Пользователь потеряет доступ к панели ресторана."
        icon={<IconTrash size={22} />}
        onClose={closeDeleteDialog}
        onExitTransitionEnd={() => setUserToDelete(null)}
        opened={deleteDialogOpened}
        title="Удалить пользователя?"
        tone="danger"
      >
        {userToDelete ? (
          <div className="gap-xs bg-danger-soft p-md text-body-sm grid rounded-lg">
            <strong>{userToDelete.name ?? "Без имени"}</strong>
            <span className="text-danger-active">
              {joinStrings(
                [userToDelete.restaurant.name, userToDelete.phone],
                " · "
              )}
            </span>
          </div>
        ) : null}
      </Dialog>
    </>
  );
};

const SuperAdminUsersPage = () => (
  <Suspense
    fallback={
      <div
        aria-label="Загрузка списка пользователей"
        className="min-h-[calc(100dvh-8rem)]"
        role="status"
      />
    }
  >
    <SuperAdminUsersPageContent />
  </Suspense>
);

export default SuperAdminUsersPage;
