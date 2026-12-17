import { JourneySma, JourneySmp } from './art';

export { HomeScene } from '@/components/student-app/kids';

export function JourneyHero({ id }: { id: 'smp' | 'sma' }) {
  return id === 'smp' ? <JourneySmp /> : <JourneySma />;
}
