import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false, follow: false },
};
import AdminShell from "../components/AdminShell";
import "./admin.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
