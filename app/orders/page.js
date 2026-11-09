import Orders from "./orders";
import AccountShell from "../components/account/accountShell";

export default function Page() {
  return <AccountShell><Orders accountShell /></AccountShell>;
}
