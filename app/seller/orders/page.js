import AccountShell from "../../components/account/accountShell";
import CustomerOrders from "./customerOrders";

export const metadata = { title: "Customer orders | SocialCart" };

export default function Page() {
  return <AccountShell><CustomerOrders /></AccountShell>;
}
