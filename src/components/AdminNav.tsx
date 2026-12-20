"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/products/new", label: "Add product", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/categories", label: "Categories" },
];

export default function AdminNav() {
  const path = usePathname();
  // "Products" should not light up while "Add product" is open.
  const active = (l: (typeof LINKS)[number]) => (l.exact ? path === l.href : path.startsWith(l.href) && !(l.href === "/admin/products" && path === "/admin/products/new"));
  return (
    <>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(l) ? "page" : undefined}>{l.label}</Link>
      ))}
    </>
  );
}
