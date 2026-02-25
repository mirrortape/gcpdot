"use client";
import { useEffect, useState } from "react";
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function QueuePage() {
  const [items, setItems] = useState<any[]>([]);
  const load = async () => setItems(await (await fetch(`${API}/reply-queue`)).json());
  useEffect(() => void load(), []);
  const update = async (id: string, status: string) => {
    await fetch(`${API}/reply-queue/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    await load();
  };

  return <main>
    <h2>Reply Queue</h2>
    <ul>{items.map((i) => <li key={i.id} style={{ marginBottom: 16 }}>
      <strong>{i.comment.trackedVideo.title}</strong><br />{i.comment.text}<br />Score: {i.score} ({i.reasons.join(", ")})<br />
      <a href={`https://www.youtube.com/watch?v=${i.comment.videoId}&lc=${i.comment.commentId}`} target="_blank">Reply on YouTube</a>
      <div><button onClick={()=>update(i.id,'done')}>Done</button> <button onClick={()=>update(i.id,'ignored')}>Ignore</button> <button onClick={()=>update(i.id,'snoozed')}>Snooze</button></div>
    </li>)}</ul>
  </main>;
}
