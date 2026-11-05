import Cart from "./cart";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Cart />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
