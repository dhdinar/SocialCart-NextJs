import Shop from "./shop";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Shop />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
