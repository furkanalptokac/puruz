import { defineComponent, onMounted, watchEffect } from 'vue';
import { mountWidget } from '@puruz/widget';

export type { PuruzWidgetConfig, PuruzWidgetProps, ReportSeverity } from '@puruz/widget';

export const PuruzWidget = defineComponent({
  name: 'PuruzWidget',
  props: {
    projectKey: { type: String, required: true },
    apiUrl: { type: String, required: true },
    buttonLabel: String,
    reporterEmail: String,
    enabled: { type: Boolean, default: true },
  },
  setup(props) {
    onMounted(() => {
      watchEffect((onCleanup) => onCleanup(mountWidget({ ...props })));
    });
    return () => null;
  },
});
