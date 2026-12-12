# Screen recordings

## Report a problem

Choose **Record screen** in the installed widget, then approve the tab, window or screen in the browser picker. The widget requests the current tab first and never requests audio, a microphone or a camera. The form is hidden during capture. The floating controls may appear in the recording.

Reproduce the issue and choose **Stop** or stop sharing from the browser. The widget counts down from 30 seconds. The × button discards the attempt. Review the video for sensitive information, record again, remove it or submit the report. Canceling a replacement keeps the previous clip. A report can contain one recording **or** one [screenshot](screenshots.md). Remove an existing attachment to switch types.

Recording requires a secure context, [display capture](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) and a [MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) that supports VP8 WebM. The action is hidden on unsupported browsers. You can still attach an image or submit text alone. The widget requests up to 1920 × 1080 and 15 fps. Browser timers can be delayed in background tabs. The API checks the recorded timestamps and size before accepting the file.

The recording stays in browser memory until submission. Sharing technical details is independent of the attachment. A failed submission keeps the clip available for retry. Successful submission, removal and widget teardown release the preview. Reloading the page discards unsent work.

## Review a recording

Open the report as the project owner and choose **Play recording**. The dashboard fetches the clip on demand with the owner's bearer token. Switching reports cancels a pending fetch and releases the previous object URL. Use the browser's video controls for playback and full screen.

## Deployment and API

Deploy the API with Flyway V10 first, then update the dashboard and rebuild the widget and adapters. Allow `blob:` in `media-src` wherever content security policy restricts video previews. Configure the proxy to accept up to 10400 KiB per multipart request, including headers and boundaries.

`POST /api/v1/ingest` accepts the original JSON requests. For a video, send `multipart/form-data` with the same public key and origin rules as a screenshot. The `report` part is the existing JSON payload, limited to 96 KiB. Send one `recording` file with content type `video/webm`, up to 10 MiB. Use a silent VP8 WebM produced by the widget.

```sh
curl https://api.example.org/api/v1/ingest \
  -H 'X-Puruz-Key: YOUR_PUBLIC_KEY' \
  -H 'Origin: https://app.example.org' \
  -F 'report={"title":"Checkout failed","description":"Payment did not complete."};type=application/json' \
  -F 'recording=@recording.webm;type=video/webm'
```

The API checks the streaming [WebM](https://www.webmproject.org/docs/container/) container, a single VP8 video track, dimensions, frame timestamps, keyframe headers and byte limit. It stores the original bytes without decoding or transcoding. Other encoders and container features may be unsupported. Invalid or mixed files return `400`, oversized requests return `413` and storage failures return `503`. The public response contains only the report ID, status and creation time.

Owner list, detail and status responses include `hasRecording`. Fetch `GET /api/v1/projects/{projectId}/reports/{reportId}/recording` with the owner's bearer token. The API returns the complete `video/webm` file with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. Missing authentication returns `401`. Missing, unowned or mismatched resources return `404`. The public widget key cannot read recordings.

The API uses the same [private file storage](storage.md) and deletion queue as screenshots. Deleting a report or project removes the recording reference and schedules file deletion after commit. Include both the database and the files in backups.
