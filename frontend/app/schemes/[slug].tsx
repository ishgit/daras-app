import { useLocalSearchParams } from "expo-router";
import { DetailScreen } from "@/src/components/DetailScreen";

export default function SchemeDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <DetailScreen kind="schemes" slug={slug ?? ""} />;
}
