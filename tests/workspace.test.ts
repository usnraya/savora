import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Dashboard } from "../components/workspace/dashboard";
import { WorkspaceShell } from "../components/workspace/shell";

vi.mock("@/app/login/actions", () => ({ logout: async () => {} }));

const cases = [
  ["sd", "SD", "Pelajar SD"],
  ["smp", "SMP", "Pelajar SMP"],
  ["sma", "SMA", "Pelajar SMA"],
  ["sekolah", "Sekolah", "Sekolah"],
  ["pemerintah", "Pemerintah", "Pemerintah"],
] as const;

describe.each(cases)("workspace %s", (role, label, audience) => {
  it("renders the role and safety notice in the dashboard", () => {
    const html = renderToStaticMarkup(createElement(Dashboard, { role }));
    expect(html).toContain(`RUANG ${label.toUpperCase()}`);
    expect(html).toContain(`Selamat datang di ruang ${audience.toLowerCase()}`);
    expect(html).toContain("Ini adalah prototipe.");
    expect(html).toContain("tidak ada lembaga atau petugas nyata yang terlibat");
    expect(html).toContain("Jangan masukkan informasi pribadi atau sensitif");
    expect(html).toContain("Layanan tersedia");
    expect(html).not.toContain("Belum ada data untuk ditampilkan");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<main");
  });

  it("renders accessible shell navigation for the role", () => {
    const html = renderToStaticMarkup(createElement(WorkspaceShell, { role }, "Konten uji"));
    expect(html).toContain(audience);
    expect(html).toContain(`href="/${role}/dashboard"`);
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="Navigasi ruang akun"');
    expect(html).toContain('href="/bantuan?dari=portal"');
    expect(html).toContain('href="#konten"');
    expect(html).toContain('<main id="konten" tabindex="-1"');
    expect(html).toContain("Konten uji");
    expect(html).toContain("Keluar</button>");
  });
});

it("optionally wraps the dashboard in the workspace shell", () => {
  const html = renderToStaticMarkup(createElement(Dashboard, { role: "sd", shell: true }));
  expect(html).toContain('<main id="konten"');
  expect(html).toContain("Beranda akun</h1>");
});

describe("service links per role", () => {
  const links = { sd: ["/sd/app", "/lapor"], smp: ["/smp/app", "/ruang-aman", "/lapor"], sma: ["/ruang-aman", "/lapor"], sekolah: ["/sekolah/kasus"], pemerintah: ["/pemerintah/dashboard"] } as const;
  it.each(Object.entries(links))("%s offers only its own services", (role, hrefs) => {
    const html = renderToStaticMarkup(createElement(Dashboard, { role: role as keyof typeof links }));
    for (const href of hrefs) expect(html).toContain(`href="${href}"`);
    // SD never gets Safe Space (13+ and grade 7-12 only).
    if (role === "sd") expect(html).not.toContain("/ruang-aman");
    if (role !== "sekolah" && role !== "pemerintah") expect(html).not.toContain("/kasus");
  });
});
