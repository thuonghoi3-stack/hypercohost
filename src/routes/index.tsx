import { createFileRoute } from "@tanstack/react-router";
import { HlDesk } from "@/components/hl-desk";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <HlDesk />;
}
