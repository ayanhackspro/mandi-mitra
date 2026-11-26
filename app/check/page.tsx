import { CheckScreen } from "@/components/CheckScreen";
import { SEED_CROPS } from "@/lib/db/seed";

export default function CheckPage() {
  return <CheckScreen crops={SEED_CROPS} />;
}
