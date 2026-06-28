import { Logo } from "../../components/icons";
import Menu from "./menu";
import ThemeSwitcher from "./theme-switcher";

interface SidebarProps {
  active: string;
  onNavigate: (id: string) => void;
}

function Sidebar({ active, onNavigate }: SidebarProps) {
  const { version } = browser.runtime.getManifest();

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center gap-3 px-5 py-5">
        <Logo className="h-9 w-9" />
        <div>
          <div className="text-sm font-semibold leading-tight">
            Instagram Downloader
          </div>
          <div className="text-xs text-neutral-500">v{version}</div>
        </div>
      </div>
      <Menu active={active} onNavigate={onNavigate} />
      <ThemeSwitcher />
    </aside>
  );
}

export default Sidebar;
