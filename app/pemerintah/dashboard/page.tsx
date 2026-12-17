import { ProtectDashboard } from '@/components/government/protect-dashboard';
// The shared /pemerintah layout already authorizes the trusted government role.
export default function Dashboard() {
  return <ProtectDashboard />;
}
