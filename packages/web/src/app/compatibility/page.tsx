import { BASE_PATH } from '../../lib/base-path';
import type { Metadata } from 'next';
import { CompatibilityPage } from '../../components/compat/compat-page';
import { t } from '../../i18n';

export const metadata: Metadata = {
  title: t('compat.title'),
  alternates: { canonical: `${BASE_PATH}/compatibility/` },
};

export default function Compatibility() {
  return <CompatibilityPage />;
}
