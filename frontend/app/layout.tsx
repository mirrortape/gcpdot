export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body style={{ fontFamily: 'sans-serif', maxWidth: 900, margin: '0 auto', padding: 24 }}>
        <h1>YouTube Comment Radar MVP</h1>
        <nav style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
          <a href="/">Home</a><a href="/videos">Videos</a><a href="/queue">Reply Queue</a><a href="/settings">Settings</a>
        </nav>
        {children}
      </body>
    </html>
  );
}
