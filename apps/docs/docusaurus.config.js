import { themes } from 'prism-react-renderer';

const repository = 'https://github.com/furkanalptokac/puruz';

/** @type {import('@docusaurus/types').Config} */
export default {
  title: 'Pürüz',
  tagline: 'Self-hosted bug reports and triage',
  url: 'https://furkanalptokac.github.io',
  baseUrl: '/puruz/',
  trailingSlash: true,
  organizationName: 'furkanalptokac',
  projectName: 'puruz',
  favicon: 'logo-symbol.svg',
  staticDirectories: ['../../docs/assets'],
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  presets: [
    ['classic', {
      docs: {
        path: '../../docs',
        sidebarPath: './sidebars.js',
        editUrl: ({ docPath }) => `${repository}/edit/main/docs/${docPath}`,
      },
      blog: false,
      theme: { customCss: './src/css/theme.css' },
    }],
  ],
  themeConfig: {
    colorMode: { respectPrefersColorScheme: true },
    navbar: {
      title: 'Pürüz',
      logo: { alt: '', src: 'logo-symbol.svg' },
      items: [
        { type: 'docSidebar', sidebarId: 'guides', label: 'Guides', position: 'left' },
        { to: '/docs/api/', label: 'API reference', position: 'left' },
        { href: repository, label: 'GitHub', position: 'right' },
      ],
    },
    footer: {
      links: [
        { label: 'Documentation', to: '/docs/quickstart/' },
        { label: 'Report an issue', href: repository + '/issues' },
        { label: 'MIT License', href: repository + '/blob/main/LICENSE' },
      ],
    },
    prism: { theme: themes.github, darkTheme: themes.vsDark, additionalLanguages: ['bash', 'java'] },
  },
};
