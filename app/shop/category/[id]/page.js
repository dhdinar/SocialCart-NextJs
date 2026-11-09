import Shop from "../../shop";

export default async function Page({ params }) {
  const { id } = await params;
  return <Shop key={id} fullCategoryId={id} />;
}
