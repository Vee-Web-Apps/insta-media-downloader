import { useState } from "react";
import { NAV } from "./utils/nav";
import Sidebar from "./layout/sidebar";
import Main from "./layout/main";

export default function App() {
  const [active, setActive] = useState(NAV[0].id);

  return (
    <div className="flex h-screen overflow-hidden bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Sidebar active={active} onNavigate={setActive} />
      <Main active={active} />
    </div>
  );
}
