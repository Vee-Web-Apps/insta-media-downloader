import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="w-72 p-6 font-sans">
      <h1 className="text-xl font-bold text-gray-900">Hello, WXT 👋</h1>
      <p className="mt-1 text-sm text-gray-500">
        React + TypeScript + Tailwind, running in a popup.
        <h2>Hello world!!! from velu...</h2>
      </p>
      <button
        onClick={() => setCount((c) => c + 1)}
        className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
      >
        Clicked {count} {count === 1 ? "time" : "times"}
      </button>
    </div>
  );
}
