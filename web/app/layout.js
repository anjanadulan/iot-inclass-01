import "./globals.css";

export const metadata = {
  title: "House Monitor | IoT Activity 1",
  description: "Monitor the four rooms, indoor climate and front door of a single-floor home.",
  robots: { index: false, follow: false },
  other: { "page-type": "software", "site-kind": "software" },
};

export const viewport = { themeColor: "#f5f6f0" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-type="software" className="m-enter">
      <body>{children}</body>
    </html>
  );
}
