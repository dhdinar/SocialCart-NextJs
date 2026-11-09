import Saved from "./saved";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Saved accountShell={accountShell === "true"} />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
