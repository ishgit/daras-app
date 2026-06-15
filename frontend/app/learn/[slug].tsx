import { useLocalSearchParams } from "expo-router";
import { DetailScreen } from "@/src/components/DetailScreen";

export default function LearnDetailRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <DetailScreen kind="learn" slug={slug ?? ""} />;
}
