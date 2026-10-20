import type { Metadata } from 'next';
import { CompatibilityPage } from '../../components/compat/compat-page';
import { t } from '../../i18n';

export const metadata: Metadata = { title: t('compat.title') };

export default function Compatibility() {
  return <CompatibilityPage />;
}
