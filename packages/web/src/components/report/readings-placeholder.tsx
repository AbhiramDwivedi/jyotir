import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { t } from '../../i18n';

/** M3b wires buildReport here. */
export function ReadingsPlaceholder() {
  return (
    <Card className="border-dashed" data-testid="readings-placeholder">
      <CardHeader>
        <CardTitle>{t('readings.title')}</CardTitle>
        <CardDescription>{t('readings.soon')}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">{t('readings.note')}</CardContent>
    </Card>
  );
}
