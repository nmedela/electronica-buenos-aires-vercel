import { redirect } from 'next/navigation';

export default function NewWorkOrderRedirectPage() {
  redirect('/wo/new/-1');
}
