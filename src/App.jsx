import EarlyAccessHero from "./components/EarlyAccessHero";

const API_URL = import.meta.env.VITE_API_URL;

async function joinEarlyAccess(email) {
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
