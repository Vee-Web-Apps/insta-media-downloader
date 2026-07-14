import { APP_NAME } from "@/constants/app";
import { ExternalLinkIcon } from "@/components/icons";
import SectionHeader from "../../components/section-header";

const REPO_URL = "https://github.com/Vee-Web-Apps/insta-media-downloader";
const ISSUES_URL = `${REPO_URL}/issues`;

function About() {
  const { version } = browser.runtime.getManifest();

  return (
    <section>
      <SectionHeader title="About" description="Extension info and links." />

      <div className="flex items-center gap-4 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <img src="/icon/logo.png" className="h-8 w-8" />
        <div>
          <div className="font-semibold">{APP_NAME}</div>
          <div className="text-sm text-neutral-500">Version {version}</div>
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
        Save images and videos from Instagram to your computer. Built with WXT,
        React, TypeScript and Tailwind as a reusable extension template.
      </p>

      <div className="mt-5 flex gap-2">
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-neutral-800 dark:hover:bg-neutral-800"
        >
          <ExternalLinkIcon className="h-3.5 w-3.5" />
          GitHub
        </a>
        <a
          href={ISSUES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-neutral-800 dark:hover:bg-neutral-800"
        >
          Report an issue
        </a>
      </div>
    </section>
  );
}

export default About;
