export const metadata = { title: 'Swap with RouterHouse' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body style={{ margin: 0, background: '#0b0b0c', color: '#eee', fontFamily: 'system-ui, sans-serif' }}>{children}</body></html>);
}
