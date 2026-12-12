import { employeeTags as tags } from "./entity-tags";
import type {
  CreateEmployeeRequest,
  EmployeeDto,
  EmployeeListResponse,
  EmployeePathParams,
  ResolvedSearchPaginationQuery,
  UpdateEmployeeApiRequest,
  UpdateEmployeeStatusApiRequest,
} from "@/api-contracts";

import { API_ROUTES, URL } from "./config";
import { restaurantAuthApi } from "./restaurant-auth.api";

export const employeesApi = restaurantAuthApi.injectEndpoints({
  endpoints: (builder) => ({
    getEmployees: builder.query<
      EmployeeListResponse,
      ResolvedSearchPaginationQuery
    >({
      query: (params) => ({
        url: URL.RESTAURANT_EMPLOYEES,
        method: "GET",
        params,
      }),
      providesTags: tags.page,
    }),
    getEmployee: builder.query<EmployeeDto, EmployeePathParams>({
      query: ({ employeeId }) => ({
        url: API_ROUTES.restaurantEmployee(employeeId),
        method: "GET",
      }),
      providesTags: (_, __, { employeeId }) => [tags.item(employeeId)],
    }),
    createEmployee: builder.mutation<EmployeeDto, CreateEmployeeRequest>({
      query: (data) => ({
        url: URL.RESTAURANT_EMPLOYEES,
        method: "POST",
        data,
      }),
      invalidatesTags: (_, error) => (error ? [] : [tags.list]),
    }),
    updateEmployee: builder.mutation<EmployeeDto, UpdateEmployeeApiRequest>({
      query: ({ employeeId, data }) => ({
        url: API_ROUTES.restaurantEmployee(employeeId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, error, { employeeId: id }) =>
        error ? [] : [tags.list, tags.item(id)],
    }),
    updateEmployeeStatus: builder.mutation<
      EmployeeDto,
      UpdateEmployeeStatusApiRequest
    >({
      query: ({ employeeId, data }) => ({
        url: API_ROUTES.restaurantEmployeeStatus(employeeId),
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_, error, { employeeId: id }) =>
        error ? [] : [tags.item(id)],
    }),
  }),
});

export const {
  useCreateEmployeeMutation,
  useGetEmployeeQuery,
  useGetEmployeesQuery,
  useUpdateEmployeeMutation,
  useUpdateEmployeeStatusMutation,
} = employeesApi;
