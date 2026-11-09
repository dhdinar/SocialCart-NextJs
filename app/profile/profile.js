"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useAccountSession from "../components/account/useAccountSession";
import BuyerDashboard from "./buyerDashboard";
import SellerDashboard from "./sellerDashboard";
import { DashboardLoading } from "./dashboardUi";
import "./profile.css";

export default function Profile() {
  const router = useRouter();
  const { status, identity, sessionKey } = useAccountSession();

  useEffect(() => {
    if (status === "anonymous") router.replace("/authentication/login");
  }, [status, router]);

  if (status !== "authenticated") {
    return <DashboardLoading anonymous={status === "anonymous"} />;
  }

  return identity.role === "SHOP"
    ? <SellerDashboard key={sessionKey} identity={identity} />
    : <BuyerDashboard key={sessionKey} identity={identity} />;
}
