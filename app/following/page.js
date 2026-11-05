import Following from "./following";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Following />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
