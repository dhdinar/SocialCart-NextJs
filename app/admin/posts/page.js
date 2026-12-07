import Posts from "./posts";

export const metadata = { title: "Posts" };

export default async function Page({ searchParams }) {
  const { tab, search } = await searchParams;
  return <Posts key={`${tab}|${search}`} initialTab={tab} initialSearch={search} />;
}
