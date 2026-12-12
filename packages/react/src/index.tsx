import { useEffect } from 'react';
import { mountWidget, type PuruzWidgetProps } from '@puruz/widget';

export type { PuruzWidgetConfig, PuruzWidgetProps, ReportSeverity } from '@puruz/widget';

export function PuruzWidget({ projectKey, apiUrl, buttonLabel, reporterEmail, enabled = true }: PuruzWidgetProps): null {
  useEffect(
    () => mountWidget({ projectKey, apiUrl, buttonLabel, reporterEmail, enabled }),
    [projectKey, apiUrl, buttonLabel, reporterEmail, enabled]
  );
  return null;
}
