import Orders from "./orders";

export const metadata = { title: "Orders" };

export default async function Page({ searchParams }) {
  const { status, search } = await searchParams;
  return <Orders key={`${status}|${search}`} initialStatus={status} initialSearch={search} />;
}
