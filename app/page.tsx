import { AppFooter } from "@/components/app-footer";
import {
  StorefrontBody,
  StorefrontLayout,
} from "@/components/storefront-layout";
import { menuCategories } from "./config";
import { HomePage } from "./home-page";

const categories = menuCategories.map(({ id, label }) => ({ id, label }));

const Home = () => (
  <StorefrontLayout>
    <StorefrontBody categories={categories} footer={<AppFooter />}>
      <HomePage />
    </StorefrontBody>
  </StorefrontLayout>
);

export default Home;
