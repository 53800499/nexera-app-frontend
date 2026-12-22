import type { Metadata } from "next";
import { PlatformFeaturesCatalogView } from "@/modules/platform/components/PlatformFeaturesCatalogView";

export const metadata: Metadata = {
  title: "Catalogue des Fonctionnalités | NEXERA Super Admin",
};

export default function Page() {
  return <PlatformFeaturesCatalogView />;
}
