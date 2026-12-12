import type { messages } from './i18n';

const mb = 1024 * 1024;
const maxSide = 2560;

function drawFrame(source: CanvasImageSource, width: number, height: number) {
  if (!width || !height) throw new Error('No image frame');
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Encoding failed')), type, quality));
}

async function readImage(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * mb) {
    throw new Error('Invalid image');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return drawFrame(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function requestScreenCapture(devices: Pick<MediaDevices, 'getDisplayMedia'>) {
  // Chrome can omit the requesting tab unless it is explicitly included.
  const options = {
    video: { displaySurface: 'browser' },
    audio: false,
    selfBrowserSurface: 'include',
    preferCurrentTab: true,
  } as const;
  return devices.getDisplayMedia(options);
}

async function captureFrame(wrapper: HTMLElement, signal: AbortSignal) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  wrapper.style.visibility = 'hidden';
  let stream: MediaStream | undefined;
  const stop = () => {
    stream?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    wrapper.style.removeProperty('visibility');
  };
  signal.addEventListener('abort', stop, { once: true });
  let timeout: number | undefined;
  try {
    stream = await requestScreenCapture(navigator.mediaDevices);
    signal.throwIfAborted();
    video.srcObject = stream;
    await Promise.race([
      video.play(),
      new Promise<never>((_, reject) => {
        timeout = window.setTimeout(() => reject(new Error('No screen frame')), 5000);
      }),
    ]);
    signal.throwIfAborted();
    return drawFrame(video, video.videoWidth, video.videoHeight);
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener('abort', stop);
    stop();
  }
}

export function reportBody(payload: object, image?: Blob) {
  const json = JSON.stringify(payload);
  if (!image) return json;
  const data = new FormData();
  data.append('report', new Blob([json], { type: 'application/json' }), 'report.json');
  data.append('screenshot', image, image.type === 'image/png' ? 'screenshot.png' : 'screenshot.jpg');
  return data;
}

export function createScreenshot(form: HTMLFormElement, wrapper: HTMLElement, text: typeof messages.en,
  submit: HTMLButtonElement, signal?: AbortSignal) {
  const section = form.querySelector<HTMLElement>('.pp-attachment')!;
  const input = section.querySelector('input')!;
  const upload = section.querySelector<HTMLButtonElement>('.pp-upload')!;
  const capture = section.querySelector<HTMLButtonElement>('.pp-capture')!;
  const remove = section.querySelector<HTMLButtonElement>('.pp-remove')!;
  const preview = section.querySelector<HTMLButtonElement>('.pp-preview')!;
  const picture = preview.querySelector('img')!;
  const status = section.querySelector<HTMLElement>('[role=status]')!;
  const canCapture = typeof navigator.mediaDevices?.getDisplayMedia === 'function';
  capture.hidden = !canCapture;
  let image: Blob | undefined;
  let url: string | undefined;

  function clear() {
    image = undefined;
    picture.removeAttribute('src');
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    preview.hidden = remove.hidden = true;
    preview.setAttribute('aria-expanded', 'false');
    upload.querySelector('span')!.textContent = text.attach;
    status.textContent = '';
  }

  function lock(busy: boolean) {
    upload.disabled = capture.disabled = remove.disabled = busy;
  }

  async function prepare(file?: File) {
    if (!signal || signal.aborted || submit.disabled) return;
    lock(true);
    submit.disabled = true;
    status.textContent = text.preparingImage;
    try {
      const canvas = file ? await readImage(file) : await captureFrame(wrapper, signal);
      let blob = await encode(canvas, 'image/png');
      if (blob.size > 3 * mb) blob = await encode(canvas, 'image/jpeg', 0.85);
      if (blob.size > 3 * mb) throw new Error('Image too large');
      if (signal.aborted) return;
      const next = URL.createObjectURL(blob);
      clear();
      image = blob;
      url = next;
      picture.src = next;
      preview.hidden = remove.hidden = false;
      upload.querySelector('span')!.textContent = text.replace;
      status.textContent = text.checkImage;
    } catch {
      status.textContent = file ? text.invalidImage : text.captureCanceled;
    } finally {
      submit.disabled = false;
      lock(false);
    }
  }

  if (signal) {
    signal.addEventListener('abort', clear, { once: true });
    form.addEventListener('reset', clear);
    picture.addEventListener('error', () => {
      if (!url) return;
      clear();
      status.textContent = text.previewFailed;
    });
    capture.addEventListener('click', () => void prepare());
    upload.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      input.value = '';
      if (file) void prepare(file);
    });
    remove.addEventListener('click', () => { clear(); upload.focus(); });
    preview.addEventListener('click', () => {
      preview.setAttribute('aria-expanded', String(preview.getAttribute('aria-expanded') !== 'true'));
    });
  } else {
    lock(true);
  }
  return { lock, body: (payload: object) => reportBody(payload, image) };
}
