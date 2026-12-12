import { isPlatformBrowser } from '@angular/common';
import { Component, effect, inject, input, PLATFORM_ID } from '@angular/core';
import { mountWidget } from '@puruz/widget';

export type { PuruzWidgetConfig, PuruzWidgetProps, ReportSeverity } from '@puruz/widget';

@Component({
  selector: 'puruz-widget',
  standalone: true,
  template: '',
})
export class PuruzWidget {
  readonly projectKey = input.required<string>();
  readonly apiUrl = input.required<string>();
  readonly buttonLabel = input<string>();
  readonly reporterEmail = input<string>();
  readonly enabled = input(true);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    effect((onCleanup) => {
      onCleanup(mountWidget({
        projectKey: this.projectKey(),
        apiUrl: this.apiUrl(),
        buttonLabel: this.buttonLabel(),
        reporterEmail: this.reporterEmail(),
        enabled: this.enabled(),
      }));
    });
  }
}
