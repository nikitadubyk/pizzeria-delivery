import * as yup from "yup";
import type { PickupPoint } from "./types";

export const pickupPointIdSchema = (points: readonly PickupPoint[]) =>
  yup
    .string()
    .nullable()
    .oneOf(
      points.map(({ id }) => id),
      "Выберите доступный адрес самовывоза"
    );
