import { AppFooter } from "@/components/app-footer";
import { StorefrontLayout } from "@/components/storefront-layout";
import { menuCategories } from "./config";
import { HomePage } from "./home-page";

const categories = menuCategories.map(({ id, label }) => ({ id, label }));

const Home = () => (
  <StorefrontLayout
    categories={categories}
    footer={<AppFooter />}
    header={{
      cartItemsCount: 2,
      pizzeriaName: "Вкусно Дома",
      topLinks: [
        { href: "/", label: "Главная" },
        { href: "/#menu", label: "Меню" },
        { href: "/#promotions", label: "Акции" },
        { href: "/#contacts", label: "Контакты" },
      ],
    }}
  >
    <HomePage />
  </StorefrontLayout>
);

export default Home;
