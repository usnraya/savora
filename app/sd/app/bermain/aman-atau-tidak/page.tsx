import { SafetyGame } from '@/components/student-app/sd-games';
import { AppHeader } from '@/components/student-app/ui';

export default function SafetyGamePage() {
  return (
    <>
      <AppHeader title="Aman atau Tidak?" back="/sd/app/bermain" />
      <SafetyGame />
    </>
  );
}
