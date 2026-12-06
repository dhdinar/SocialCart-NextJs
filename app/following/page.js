import Following from "./following";
import AccountShell from "../components/account/accountShell";

export const metadata = {
  title: "Following | SocialCart",
  description: "Keep your favorite SocialCart shops close, all in one place.",
};

export default async function Page({ searchParams }) {
  const { accountShell } = await searchParams;
  const content = <Following accountShell={accountShell === "true"} />;
  return accountShell === "true" ? <AccountShell>{content}</AccountShell> : content;
}
