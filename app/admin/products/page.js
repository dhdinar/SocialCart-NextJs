import Products from "./products";

export const metadata = { title: "Products" };

export default async function Page({ searchParams }) {
  const { tab, stock, search } = await searchParams;
  return <Products key={`${tab}|${stock}|${search}`} initialTab={tab} initialStock={stock} initialSearch={search} />;
}
