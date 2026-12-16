import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import { ArrowRight, Braces, CircleDot, CodeXml, Database, Inbox, Monitor, Settings2, Video } from 'lucide-react';
import styles from './index.module.css';

const guides = [
  [CodeXml, 'Install the widget', 'Embed a script or use a React, Vue, Angular or Svelte component.', 'widget-integrations'],
  [Settings2, 'Customize the form', 'Set the language, theme, launcher and allowed sites.', 'widget-language'],
  [Monitor, 'Collect diagnostics', 'Choose what visitors can review and share with a report.', 'report-diagnostics'],
  [Inbox, 'Triage reports', 'Search the inbox, change status and add private notes.', 'triage'],
  [Database, 'Self-host Pürüz', 'Run Docker or Podman, configure HTTPS and back up your reports.', 'self-hosting'],
  [Braces, 'Use the API', 'Send a test request and explore the authenticated endpoints.', 'api'],
];

export default function Home() {
  return (
    <Layout title="Documentation" description="Run Pürüz, embed a bug report widget and manage reports in your own dashboard.">
      <main className={styles.home}>
        <section className={styles.hero}>
          <div>
            <div className={styles.eyebrow}>Developer documentation</div>
            <h1>Bug reports, <br />in context.</h1>
            <p>Let visitors report a problem where it happens. Review their screen recordings, browser details and feedback in your own Pürüz dashboard.</p>
            <Link className={styles.start} to="/docs/self-hosting/">Get started <ArrowRight size={17} /></Link>
          </div>
          <aside className={styles.example} aria-label="Example bug report">
            <div className={styles.meta}><span><CircleDot size={15} /> Open</span> <span>Checkout · #24</span></div>
            <h2>Payment button freezes</h2>
            <p>After I click Pay, the spinner keeps running and my order never completes.</p>
            <Link className={styles.clip} to="/docs/screen-recordings/">
              <Video size={18} /> Screen recording <span>0:16</span>
            </Link>
            <div className={styles.note}>Internal note <span>Reproduced on mobile.</span></div>
          </aside>
        </section>
        <h2 className={styles.heading}>Explore the guides</h2>
        <div className={styles.grid}>
          {guides.map(([Icon, title, text, slug]) => (
            <Link key={slug} className={styles.card} to={`/docs/${slug}/`}>
              <Icon size={23} strokeWidth={1.7} />
              <h3>{title} <ArrowRight size={15} /></h3>
              <p>{text}</p>
            </Link>
          ))}
        </div>
      </main>
    </Layout>
  );
}
