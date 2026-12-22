import type { Metadata } from "next";
import { CabinetSuiteView } from "@/modules/cabinet/components/CabinetSuiteView";

export const metadata: Metadata = {
  title: "Suite Cabinet Expert | NEXERA Cabinet",
};

export default function Page() {
  return <CabinetSuiteView />;
}
