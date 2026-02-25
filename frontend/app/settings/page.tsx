"use client";
import { useEffect, useState } from "react";
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function SettingsPage() {
  const [s, setS] = useState<any>(null);
  const load = async () => setS(await (await fetch(`${API}/settings`)).json());
  useEffect(() => void load(), []);
  if (!s) return <p>Loading...</p>;
  const save = async () => {
    await fetch(`${API}/settings`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    alert("saved");
  };

  return <main><h2>Notification settings</h2>
    <label>Frequency (minutes)<input type="number" value={s.frequencyMinutes} onChange={e=>setS({...s, frequencyMinutes:Number(e.target.value)})} /></label><br />
    <label>Quiet start<input type="number" value={s.quietHoursStart} onChange={e=>setS({...s, quietHoursStart:Number(e.target.value)})} /></label><br />
    <label>Quiet end<input type="number" value={s.quietHoursEnd} onChange={e=>setS({...s, quietHoursEnd:Number(e.target.value)})} /></label><br />
    <label>Timezone<input value={s.timezone} onChange={e=>setS({...s, timezone:e.target.value})} /></label><br />
    <label>Max items<input type="number" value={s.maxItemsPerDigest} onChange={e=>setS({...s, maxItemsPerDigest:Number(e.target.value)})} /></label><br />
    <button onClick={save}>Save</button>
  </main>;
}
