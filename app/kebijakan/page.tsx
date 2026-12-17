import { redirect } from 'next/navigation';

// Old combined policy page, now split into /privasi and /ketentuan.
export default function KebijakanRedirect() {
  redirect('/ketentuan');
}
