import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

/** M3b wires buildReport here. */
export function ReadingsPlaceholder() {
  return (
    <Card className="border-dashed" data-testid="readings-placeholder">
      <CardHeader>
        <CardTitle>Readings</CardTitle>
        <CardDescription>Readings arrive in the next update.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        Personality and marriage readings, each with the classical verses behind it, are being
        reviewed before release. The chart facts below are complete.
      </CardContent>
    </Card>
  );
}
