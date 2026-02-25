"use client";
import { useEffect, useState } from "react";
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function VideosPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [videoId, setVideoId] = useState("");
  const [title, setTitle] = useState("");

  const load = async () => setVideos(await (await fetch(`${API}/videos`)).json());
  useEffect(() => void load(), []);

  const add = async () => {
    await fetch(`${API}/videos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ videoId, title }) });
    setVideoId(""); setTitle("");
    await load();
  };

  return <main>
    <h2>Tracked videos</h2>
    <input placeholder="Video ID" value={videoId} onChange={e=>setVideoId(e.target.value)} />
    <input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
    <button onClick={add}>Track Video</button>
    <ul>{videos.map(v => <li key={v.id}>{v.title} ({v.videoId}) - tier: {v.pollTier}</li>)}</ul>
  </main>;
}
