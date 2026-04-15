import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SubTabs } from "@/components/SubTabs";
import CapturedLinks from "./CapturedLinks";
import PendingProcessing from "./PendingProcessing";
import AnalyticsPage from "./AnalyticsPage";

const tabs = [
  { key: "pending", label: "Fila pendente" },
  { key: "captured", label: "Histórico" },
  { key: "analytics", label: "Analytics" },
];

export default function PipelinePage() {
  const [tab, setTab] = useState("pending");

  return (
    <DashboardLayout title="Pipeline">
      <SubTabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === "pending" && <PendingProcessing />}
      {tab === "captured" && <CapturedLinks />}
      {tab === "analytics" && <AnalyticsPage />}
    </DashboardLayout>
  );
}
