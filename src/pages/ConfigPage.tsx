import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SubTabs } from "@/components/SubTabs";
import SystemSettings from "./SystemSettings";
import Administrators from "./Administrators";
import CustomTrackers from "./CustomTrackers";
import SessionsPage from "./SessionsPage";

const tabs = [
  { key: "general", label: "Geral" },
  { key: "session", label: "Sessão WhatsApp" },
  { key: "admins", label: "Administradores" },
  { key: "trackers", label: "Trackers" },
];

export default function ConfigPage() {
  const [tab, setTab] = useState("general");
  return (
    <DashboardLayout title="Configurações">
      <SubTabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === "general" && <SystemSettings />}
      {tab === "session" && <SessionsPage />}
      {tab === "admins" && <Administrators />}
      {tab === "trackers" && <CustomTrackers />}
    </DashboardLayout>
  );
}
