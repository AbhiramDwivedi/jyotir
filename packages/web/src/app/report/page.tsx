import type { Metadata } from 'next';
import { ReportPage } from '../../components/report/report-page';

export const metadata: Metadata = { title: 'Birth chart' };

export default function Report() {
  return <ReportPage />;
}
