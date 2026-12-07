import Reviews from "./reviews";

export const metadata = { title: "Reviews" };

export default async function Page({ searchParams }) {
  const { tab, search } = await searchParams;
  return <Reviews key={`${tab}|${search}`} initialTab={tab} initialSearch={search} />;
}
