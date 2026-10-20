import type { Metadata } from 'next';
import { ReportPage } from '../../components/report/report-page';
import { t } from '../../i18n';

export const metadata: Metadata = { title: t('report.birthChart') };

export default function Report() {
  return <ReportPage />;
}
