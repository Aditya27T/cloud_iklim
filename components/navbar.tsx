"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/lapor", label: "Lapor Warga" },
  { href: "/simulator", label: "Simulator" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 bg-[#16324F] px-5 py-4 sm:px-8">
      <b className="text-xl text-white">SiagaIklim Cloud</b>
      <nav className="flex gap-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-4 py-3 text-white ${
              pathname === l.href ? "bg-[#6082A6]" : "hover:bg-white/10"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}