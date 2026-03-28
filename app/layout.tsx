import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Domo01',
  description: 'A story engine project',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
