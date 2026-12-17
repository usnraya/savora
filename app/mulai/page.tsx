import { redirect } from 'next/navigation';

// Old role-picker page. Accounts now come from schools, so point to the checklist instead.
export default function MulaiRedirect() {
  redirect('/persiapan');
}
