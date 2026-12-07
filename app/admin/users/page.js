import Users from "./users";

export const metadata = { title: "Users" };

export default async function Page({ searchParams }) {
  const { role, enabled, search } = await searchParams;
  return <Users key={`${role}|${enabled}|${search}`} initialRole={role} initialEnabled={enabled} initialSearch={search} />;
}
