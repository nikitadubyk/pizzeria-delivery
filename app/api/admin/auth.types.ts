import type { Restaurant, User } from '@/app/generated/prisma/client';

type RestaurantAuthIdentity = Pick<Restaurant, 'id' | 'name' | 'slug' | 'status'>;

export type RestaurantAuthUser = User & {
  restaurant: RestaurantAuthIdentity | null;
};

export type AccessibleRestaurantUser = RestaurantAuthUser & {
  restaurantId: string;
  restaurant: RestaurantAuthIdentity;
  role: 'OWNER' | 'EMPLOYEE';
};

export interface RestaurantAuthRepository {
  findCandidates(login: string): Promise<RestaurantAuthUser[]>;
  findUser(
    restaurantId: string,
    userId: string
  ): Promise<RestaurantAuthUser | null>;
}
