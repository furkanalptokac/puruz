export interface WidgetSettings {
  language: 'auto' | 'en' | 'tr';
  theme: 'light' | 'dark';
  accentColor: string;
  position: 'bottom-left' | 'bottom-right';
  buttonLabel: string;
  iconOnly: boolean;
  captureConsoleErrors?: boolean;
  captureNetworkErrors?: boolean;
}

export const defaults: WidgetSettings = {
  language: 'auto',
  theme: 'light',
  accentColor: '#17191d',
  position: 'bottom-right',
  buttonLabel: '',
  iconOnly: false,
};

// An older server may only return a language or have no settings endpoint.
export function parseSettings(input: unknown): WidgetSettings {
  const data = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  return {
    language: data.language === 'auto' || data.language === 'tr' ? data.language : 'en',
    theme: data.theme === 'dark' ? 'dark' : defaults.theme,
    position: data.position === 'bottom-left' ? 'bottom-left' : defaults.position,
    accentColor: typeof data.accentColor === 'string' && /^#[0-9a-f]{6}$/i.test(data.accentColor)
      ? data.accentColor.toLowerCase() : defaults.accentColor,
    captureConsoleErrors: data.captureConsoleErrors === true,
    captureNetworkErrors: data.captureNetworkErrors === true,
    iconOnly: data.iconOnly === true,
    buttonLabel: typeof data.buttonLabel === 'string' && data.buttonLabel.length <= 80
      ? data.buttonLabel.trim() : '',
  };
}

// Choose whichever text color has the higher contrast against a solid sRGB accent.
export function accentText(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return (luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05) ? '#000000' : '#ffffff';
}
