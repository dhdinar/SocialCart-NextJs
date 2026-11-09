import ProductCreate from "./productCreate";
import AccountShell from "../../../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { id } = await searchParams;
  return <AccountShell><ProductCreate key={id || "new"} /></AccountShell>;
}
