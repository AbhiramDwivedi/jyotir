import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';

export const metadata: Metadata = { title: 'Compatibility' };

export default function CompatibilityPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Compatibility (Ashtakoota Guna Milan)</CardTitle>
        <CardDescription>Coming in the next update.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-base">
        <p>
          Matching will compare two birth charts with the North Indian Ashtakoota tables, apply the
          exceptions stated in Muhurta Chintamani, and show mangal dosha by the classical rule (BPHS
          80.47) with its cancellations, separately from popular tradition.
        </p>
        <p>
          Meanwhile, you can{' '}
          <Link href="/generate/" className="text-primary underline">
            generate a birth chart
          </Link>
          .
        </p>
      </CardContent>
    </Card>
  );
}
