import type { Metadata } from 'next';
import { ReportPage } from '../../components/report/report-page';
import { t } from '../../i18n';
import { NOINDEX } from '../../lib/seo';

export const metadata: Metadata = { title: t('report.birthChart'), robots: NOINDEX };

export default function Report() {
  return <ReportPage />;
}
