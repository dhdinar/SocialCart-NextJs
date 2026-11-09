import OrderDetails from "./orderDetails";
import AccountShell from "../../components/account/accountShell";

export default async function Page({ params }) {
  const { id } = await params;
  return <AccountShell><OrderDetails key={id} id={id} accountShell /></AccountShell>;
}
