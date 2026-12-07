import Admin from "./admin";

// A layout's title.template does not apply to the page in its own segment.
export const metadata = { title: "Dashboard | SocialCart Admin" };

export default function Page() {
  return <Admin />;
}
