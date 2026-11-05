import Seller from "./seller";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Seller />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
