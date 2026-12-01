import EarlyAccessHero from "./components/EarlyAccessHero";

// Set VITE_API_URL in .env (e.g. VITE_API_URL=http://localhost:5000) once your Express backend exists.
const API_URL = import.meta.env.VITE_API_URL;

async function joinEarlyAccess(email) {
  // Demo mode: no backend yet, so just pretend the request worked.
  if (!API_URL) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return;
  }

  const res = await fetch(`${API_URL}/api/early-access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(
      data.message || "Could not join the list. Please try again.",
    );
  }
}

export default function App() {
  return <EarlyAccessHero onSubmit={joinEarlyAccess} />;
}
