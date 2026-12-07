import Reports from "./reports";

export const metadata = { title: "Reports" };

export default async function Page({ searchParams }) {
  const { status, search } = await searchParams;
  return <Reports key={`${status}|${search}`} initialStatus={status} initialSearch={search} />;
}
