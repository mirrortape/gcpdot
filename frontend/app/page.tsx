"use client";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function Home() {
  const connect = async () => {
    const res = await fetch(`${API}/auth/youtube`);
    const data = await res.json();
    window.open(data.url, "_blank");
  };

  return (
    <main>
      <p>Connect YouTube and start tracking comments with adaptive polling and digest notifications.</p>
      <button onClick={connect}>Connect YouTube OAuth</button>
    </main>
  );
}
