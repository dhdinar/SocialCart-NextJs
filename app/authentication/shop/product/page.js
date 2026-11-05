import ProductCreate from "./productCreate";
import AccountShell from "../../../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <ProductCreate />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
