import Product from "./product";
import AccountShell from "../../../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  return accountShell === "true" ? <AccountShell><Product accountShell /></AccountShell> : <Product />;
}
