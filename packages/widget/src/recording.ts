const mimeType = 'video/webm;codecs=vp8';
const limit = 30_000;
const maxBytes = 10 * 1024 * 1024;

export function canRecordScreen() {
  return typeof navigator.mediaDevices?.getDisplayMedia === 'function'
    && typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(mimeType);
}

export async function requestRecording(devices: Pick<MediaDevices, 'getDisplayMedia'>) {
  const options = {
    video: { displaySurface: 'browser', width: { max: 1920 }, height: { max: 1080 }, frameRate: { max: 15 } },
    audio: false,
    selfBrowserSurface: 'include',
    preferCurrentTab: true,
  } as const;
  return devices.getDisplayMedia(options);
}

// The picker, recorder, tracks and timers all belong to one attempt.
export async function recordScreen(wrapper: HTMLElement, signal: AbortSignal) {
  const controls = wrapper.querySelector<HTMLElement>('.pp-recording')!;
  const stop = controls.querySelector<HTMLButtonElement>('.pp-stop')!;
  const cancel = controls.querySelector<HTMLButtonElement>('.pp-cancel')!;
  const timer = controls.querySelector('time')!;
  // Hide form fields before the picker can share its first frame.
  wrapper.style.visibility = 'hidden';
  const stream = await requestRecording(navigator.mediaDevices).finally(() => wrapper.style.removeProperty('visibility'));
  let ticker: number | undefined;
  let timeout: number | undefined;
  const events = new AbortController();
  try {
    signal.throwIfAborted();
    const track = stream.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') throw new Error('No screen track');
    const recorder = new MediaRecorder(new MediaStream([track]), { mimeType, videoBitsPerSecond: 1_600_000 });
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const chunks: Blob[] = [];
      const started = performance.now();
      let bytes = 0;
      let discard = false;
      const finish = () => {
        if (recorder.state !== 'inactive') recorder.stop();
        track.stop();
      };
      const abort = () => { discard = true; finish(); };
      const listen = { signal: events.signal };
      stop.addEventListener('click', finish, listen);
      cancel.addEventListener('click', abort, listen);
      signal.addEventListener('abort', abort, listen);
      window.addEventListener('pagehide', abort, listen);
      track.addEventListener('ended', finish, listen);
      controls.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.stopPropagation(); abort(); }
      }, listen);
      recorder.ondataavailable = ({ data }) => {
        bytes += data.size;
        if (bytes > maxBytes) { finish(); return; }
        if (data.size) chunks.push(data);
        if (performance.now() - started >= limit) finish();
      };
      recorder.onerror = () => reject(new Error('Recording failed'));
      recorder.onstop = () => {
        if (discard || signal.aborted) resolve(undefined);
        else if (!bytes || bytes > maxBytes) reject(new Error('Invalid recording size'));
        else resolve(new Blob(chunks, { type: 'video/webm' }));
      };
      const tick = () => {
        const remaining = Math.max(0, Math.ceil((started + limit - performance.now()) / 1000));
        timer.textContent = '0:' + String(remaining).padStart(2, '0');
        if (!remaining) finish();
      };
      recorder.start(500);
      timeout = window.setTimeout(finish, limit);
      ticker = window.setInterval(tick, 250);
      tick();
      wrapper.classList.add('is-recording');
      stop.focus({ preventScroll: true });
    });
  } finally {
    events.abort();
    window.clearInterval(ticker);
    window.clearTimeout(timeout);
    stream.getTracks().forEach(track => track.stop());
    wrapper.classList.remove('is-recording');
  }
}
