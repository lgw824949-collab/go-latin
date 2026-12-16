import { ListingPage, listingMetadata } from "../../../components/ListingPage";

type Props = PageProps<"/months/[ym]">;

export async function generateMetadata({ params }: Props) {
  return listingMetadata("/months/" + encodeURIComponent((await params).ym));
}

export default async function Page({ params }: Props) {
  return <ListingPage path={"/months/" + encodeURIComponent((await params).ym)} />;
}
