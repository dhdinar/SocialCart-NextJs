export async function GET() {
  return Response.json({
    name: "SocialCart",
    tagline: "Shopping should feel more human.",
    description:
      "A social-commerce platform for independent shops and their communities.",
    stats: [
      { label: "Independent Shops", value: "250+" },
      { label: "Curated Pieces", value: "1,400+" },
      { label: "Community Members", value: "35k+" },
      { label: "Direct To Makers", value: "100%" },
    ],
  });
}
