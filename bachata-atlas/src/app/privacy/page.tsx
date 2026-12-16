import { MailPage } from "../../components/Subscription";
import { requestLanguage } from "../../lib/requestLanguage";

export default async function Page() {
  return <MailPage lang={await requestLanguage()} page="privacy" contact={process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim()} />;
}
