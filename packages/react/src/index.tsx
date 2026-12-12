import { useEffect } from 'react';
import { destroy, init } from '@puruz/widget';
import type { PuruzWidgetConfig, ReportSeverity } from '@puruz/widget';

export type { PuruzWidgetConfig, ReportSeverity };

export interface PuruzWidgetProps extends PuruzWidgetConfig {
  /** Set to false to temporarily hide/unmount the widget. Defaults to true. */
  enabled?: boolean;
}

/**
 * Drop-in React wrapper around Pürüz's Shadow DOM bug report widget.
 * Renders nothing into your React DOM tree and cleans up automatically on unmount.
 */
export function PuruzWidget({
  projectKey,
  apiUrl,
  buttonLabel,
  reporterEmail,
  enabled = true,
}: PuruzWidgetProps): null {
  useEffect(() => {
    if (!enabled) {
      destroy();
      return;
    }

    init({
      projectKey,
      apiUrl,
      buttonLabel,
      reporterEmail,
    });

    return () => {
      destroy();
    };
  }, [projectKey, apiUrl, buttonLabel, reporterEmail, enabled]);

  return null;
}
