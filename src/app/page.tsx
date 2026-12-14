import About from "./components/about";
import CartDrawer from "./components/cart-drawer";
import Catalog from "./components/catalog";
import Categories from "./components/categories";
import Community from "./components/community";
import Events from "./components/events";
import Footer from "./components/footer";
import Header from "./components/header";
import Hero from "./components/hero";
import Presales from "./components/presales";
import SiteRating from "./components/site-rating";
import { StoreProvider } from "./components/store-provider";
import Strip from "./components/strip";
import { todayInLaPaz } from "./lib/calendar";
import { readShop } from "./lib/shop-db";
import "./storefront.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const shop = await readShop();
  const today = todayInLaPaz();
  return (
    <StoreProvider products={shop.products}>
      <div className="storefront">
        <CartDrawer />
        <Header />
        <main>
          <Hero />
          <Strip />
          <Catalog products={shop.products} />
          <Presales presales={shop.presales} whatsapp={shop.whatsapp} today={today} />
          <Events events={shop.events} today={today} />
          <Categories />
          <Community />
          <About />
          <SiteRating />
        </main>
        <Footer />
      </div>
    </StoreProvider>
  );
}
