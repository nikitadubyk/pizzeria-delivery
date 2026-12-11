import type { ProductBadge } from "@/api-contracts/products";
import { formatKopecks } from "@/lib/money";

export type MenuProduct = {
  badge?: ProductBadge;
  discountPercent?: number;
  id: string;
  name: string;
  price: number;
};

export type MenuCategory = {
  id: string;
  label: string;
  products: MenuProduct[];
};

export type PromoOffer = {
  badge: string;
  description: string;
  id: string;
  imageAlt: string;
  imageSrc: string;
  price?: string;
  title: string;
};

export const promoOffers: PromoOffer[] = [
  {
    badge: "Акция недели",
    description:
      "При заказе двух пицц любого размера третья пицца — в подарок.",
    id: "third-pizza",
    imageAlt: "Пицца с томатами, базиликом и моцареллой",
    imageSrc:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1200&q=85",
    price: "3 по цене 2",
    title: "Больше пиццы для большой компании",
  },
  {
    badge: "Комбо",
    description: "Две пиццы 30 см, картофель по-деревенски и домашний лимонад.",
    id: "family-combo",
    imageAlt: "Пицца на деревянном столе",
    imageSrc:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1200&q=85",
    price: formatKopecks(149_000),
    title: "Семейный вечер без готовки",
  },
  {
    badge: "Доставка",
    description: `Привезем заказ бесплатно при сумме корзины от ${formatKopecks(120_000)}.`,
    id: "free-delivery",
    imageAlt: "Коробки с горячей пиццей",
    imageSrc:
      "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1200&q=85",
    title: "Бесплатная доставка по району",
  },
];

export const menuCategories: MenuCategory[] = [
  {
    id: "pizza",
    label: "Пицца",
    products: [
      {
        id: "margherita",
        badge: "BEST_PRICE",
        name: "Маргарита",
        price: 579,
      },
      {
        id: "pepperoni",
        discountPercent: 15,
        name: "Пепперони",
        price: 649,
      },
      {
        id: "four-cheese",
        badge: "NEW",
        name: "Четыре сыра",
        price: 699,
      },
    ],
  },
  {
    id: "burgers",
    label: "Бургеры",
    products: [
      {
        id: "classic-burger",
        name: "Классический бургер",
        price: 449,
      },
      {
        id: "double-burger",
        name: "Двойной чизбургер",
        price: 569,
      },
    ],
  },
  {
    id: "snacks",
    label: "Закуски",
    products: [
      {
        id: "country-potatoes",
        name: "Картофель по-деревенски",
        price: 249,
      },
      {
        id: "chicken-strips",
        name: "Куриные стрипсы",
        price: 329,
      },
    ],
  },
  {
    id: "drinks",
    label: "Напитки",
    products: [
      {
        id: "lemonade",
        name: "Цитрусовый лимонад",
        price: 219,
      },
      {
        id: "berry-drink",
        name: "Клюквенный морс",
        price: 189,
      },
    ],
  },
  {
    id: "desserts",
    label: "Десерты",
    products: [
      {
        id: "cheesecake",
        name: "Чизкейк",
        price: 299,
      },
      {
        id: "brownie",
        name: "Шоколадный брауни",
        price: 269,
      },
    ],
  },
];
