import Shop from "../../shop";
import AccountShell from "../../../components/account/accountShell";

export default async function Page({ params, searchParams }) {
  const { id } = await params;
  const { accountShell } = await searchParams;
  const content = <Shop key={id} fullCategoryId={id} accountShell={accountShell === "true"} />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
