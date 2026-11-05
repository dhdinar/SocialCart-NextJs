import Orders from "./orders";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Orders />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
