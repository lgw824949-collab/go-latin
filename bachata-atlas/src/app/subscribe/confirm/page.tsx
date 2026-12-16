import { MailPage } from "../../../components/Subscription";
import { requestLanguage } from "../../../lib/requestLanguage";

export const metadata = { robots: { index: false } };

export default async function Page() {
  return <MailPage lang={await requestLanguage()} page="confirm" />;
}
