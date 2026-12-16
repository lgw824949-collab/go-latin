import { ListingPage, listingMetadata } from "../../../components/ListingPage";

type Props = PageProps<"/cities/[slug]">;

export async function generateMetadata({ params }: Props) {
  return listingMetadata("/cities/" + encodeURIComponent((await params).slug));
}

export default async function Page({ params }: Props) {
  return <ListingPage path={"/cities/" + encodeURIComponent((await params).slug)} />;
}
