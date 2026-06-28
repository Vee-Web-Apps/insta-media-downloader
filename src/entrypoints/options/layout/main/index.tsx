import { NAV } from "../../utils/nav";

interface MainProps {
  active: string;
}

function Main({ active }: MainProps) {
  const ActivePage = NAV.find((n) => n.id === active)!.component;

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-10 py-10">
        <ActivePage />
      </div>
    </main>
  );
}

export default Main;
