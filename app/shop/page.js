import Shop from "./shop";
import AccountShell from "../components/account/accountShell";

export default async function Page({ searchParams }) {
  const { accountShell, categoryId } = await searchParams;
  const content = (
    <Shop
      key={categoryId || "all"}
      fullCategoryId={categoryId || ""}
      accountShell={accountShell === "true"}
    />
  );
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
