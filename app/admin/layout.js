import AdminShell from "./_components/AdminShell";
import "./admin.css";

export const metadata = {
  title: {
    default: "Admin | SocialCart",
    template: "%s | SocialCart Admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
