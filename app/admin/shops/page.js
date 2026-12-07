import Shops from "./shops";

export const metadata = { title: "Shops" };

export default async function Page({ searchParams }) {
  const { status, search } = await searchParams;
  return <Shops key={`${status}|${search}`} initialStatus={status} initialSearch={search} />;
}
