import './global.css';

export const metadata = {
  title: 'quiz — learn, play, grow',
  description: 'Explore categories, challenge yourself, and learn something new.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
