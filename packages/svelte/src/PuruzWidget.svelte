<script lang="ts">
  import { mountWidget, type PuruzWidgetProps } from '@puruz/widget';

  let { projectKey, apiUrl, buttonLabel, reporterEmail, enabled = true }: PuruzWidgetProps = $props();

  $effect(() => mountWidget({ projectKey, apiUrl, buttonLabel, reporterEmail, enabled }));
</script>
