import UserProfile from "./UserProfile";
import "../../page.css";
import "../../social/social.css";

export async function generateMetadata({ params }) {
  const { username } = await params;
  return {
    title: `@${username} | SocialCart`,
    description: `Explore @${username}'s posts and the shops they follow on SocialCart.`,
  };
}

export default async function Page({ params }) {
  const { username } = await params;
  return <UserProfile key={username} username={username} />;
}
