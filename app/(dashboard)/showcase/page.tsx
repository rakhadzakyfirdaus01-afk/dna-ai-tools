"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Copy,
  Check,
  ArrowRight,
  Palette,
  Code2,
  Clapperboard,
  Filter,
} from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

type ShowcaseTarget = "ai-design" | "ai-code" | "ai-animation";

type ShowcaseItem = {
  id: string;
  titleId: string;
  titleEn: string;
  category: "design" | "code" | "animation";
  targetRoute: ShowcaseTarget;
  targetCategory?: string; // e.g. "game" or "web" for ai-code
  badge: string;
  tags: string[];
  gradient: string;
  icon: any;
  prompt: string;
  previewSnippet?: string;
  descId: string;
  descEn: string;
  featured?: boolean;
};

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  // AI DESIGN
  {
    id: "design-billboard",
    titleId: "Billboard Komersial 3D Times Square",
    titleEn: "3D Commercial Billboard Times Square",
    category: "design",
    targetRoute: "ai-design",
    badge: "AI Design",
    tags: ["Billboard", "Commercial", "3D", "Urban"],
    gradient: "bg-card",
    icon: Palette,
    featured: true,
    descId: "Mockup billboard anamorfik megah di pusat metropolitan saat golden hour.",
    descEn: "Colossal anamorphic billboard mockup in a metropolitan hub at golden hour.",
    prompt:
      "A magnificent, ultra-photorealistic commercial billboard mockup dominates the frame, situated atop a skyscraper in Times Square at radiant golden hour. Brushed steel frame, crisp reflections on glass, architectural photorealism, volumetric lighting, 8K UHD.",
  },
  {
    id: "design-coffee",
    titleId: "Poster Iklan Kopi Kekinian Estetik",
    titleEn: "Modern Aesthetic Specialty Coffee Poster",
    category: "design",
    targetRoute: "ai-design",
    badge: "AI Design",
    tags: ["Poster", "Coffee", "Minimalist", "Culinary"],
    gradient: "from-amber-600/20 via-yellow-600/10 to-stone-800/40",
    icon: Palette,
    featured: true,
    descId: "Poster promosi kopi cold brew dengan pencahayaan hangat dan layout bersih.",
    descEn: "Specialty cold brew coffee poster with warm studio backlight and negative space.",
    prompt:
      "Modern minimalist specialty coffee advertising poster, glass cold brew bottle with condensation droplets, rustic wood counter, warm morning sunlight streaming through window, elegant negative space for typography, studio lighting, 8K resolution.",
  },
  {
    id: "design-game-keyart",
    titleId: "Keyframe Karakter Game RPG Sinematik",
    titleEn: "Cinematic RPG Character Key Art",
    category: "design",
    targetRoute: "ai-design",
    badge: "AI Design",
    tags: ["Gaming", "Fantasy", "Cinematic", "Unreal Engine"],
    gradient: "from-purple-600/20 via-indigo-600/10 to-pink-600/20",
    icon: Palette,
    descId: "Seni kunci prajurit mitologi di atas tebing berkabut berlatar langit kosmik.",
    descEn: "Epic mythological warrior standing on a misty cliff against a cosmic starry sky.",
    prompt:
      "Cinematic widescreen keyframe of a powerful armored warrior with glowing runes overlooking a misty mountain valley at twilight, deep purple and cyan cosmic stars in the sky, Unreal Engine 5 render, dramatic rim lighting, 8K resolution, award-winning concept art.",
  },
  {
    id: "design-burger",
    titleId: "Poster Makanan Burger Gourmet Menggugah Selera",
    titleEn: "Gourmet Smash Burger Commercial Poster",
    category: "design",
    targetRoute: "ai-design",
    badge: "AI Design",
    tags: ["Food", "Burger", "Commercial", "Macro"],
    gradient: "from-red-600/20 via-amber-600/10 to-orange-600/20",
    icon: Palette,
    descId: "Foto kuliner makro burger dengan keju meleleh, saus berkilau, dan asap tipis.",
    descEn: "Appetizing commercial food photography of a juicy double gourmet smash burger.",
    prompt:
      "Commercial culinary poster for a gourmet double cheeseburger, melted sharp cheddar dripping, crisp caramelized beef edges, glistening sesame bun, soft smoke wisps, dark chalkboard studio background, 85mm macro lens, mouthwatering lighting.",
  },

  // AI CODE
  {
    id: "code-analytics-dashboard",
    titleId: "Dashboard SaaS Analitik Bisnis Real-Time",
    titleEn: "Real-Time SaaS Business Analytics Dashboard",
    category: "code",
    targetRoute: "ai-code",
    targetCategory: "web",
    badge: "AI Code",
    tags: ["Web", "Dashboard", "SaaS", "Analytics", "Tailwind"],
    gradient: "bg-card",
    icon: Code2,
    featured: true,
    descId: "Dashboard analitik modern lengkap dengan metrik KPI, grafik performa dinamis, dan filter data.",
    descEn: "Modern fullstack analytics dashboard with real-time KPI metrics, charts, and date filters.",
    prompt:
      "Buatkan aplikasi web Single-Page SaaS Business Analytics Dashboard modern bertema dark obsidian: ada kartu metrik KPI (Total Revenue, Active Users, Conversion Rate, Churn Rate), grafik visual dinamis dengan HTML5 Canvas, filter rentang tanggal dan status, tabel transaksi real-time dengan status badge dan pencarian live, serta penyimpanan data di localStorage.",
  },
  {
    id: "code-cyberpunk-portfolio",
    titleId: "Website Portofolio Dark Cyberpunk",
    titleEn: "Dark Cyberpunk Developer Portfolio Web",
    category: "code",
    targetRoute: "ai-code",
    targetCategory: "web",
    badge: "AI Code",
    tags: ["Web", "Portfolio", "Cyberpunk", "Responsive"],
    gradient: "from-purple-600/20 via-pink-600/10 to-cyan-600/20",
    icon: Code2,
    featured: true,
    descId: "Landing page portofolio developer modern bertema gelap futuristik dengan efek neon.",
    descEn: "Modern futuristic dark developer portfolio landing page with neon glow accents.",
    prompt:
      "Buatkan website landing page portofolio developer bertema dark cyberpunk modern: ada navbar fixed dengan efek blur, hero section dengan judul animasi glow neon dan tombol kontak, grid kartu showcase proyek dengan badge teknologi, serta form kontak yang rapi dan responsif.",
  },
  {
    id: "code-todo-app",
    titleId: "Aplikasi To-Do List Interaktif Modern",
    titleEn: "Modern Interactive Task Manager App",
    category: "code",
    targetRoute: "ai-code",
    targetCategory: "web",
    badge: "AI Code",
    tags: ["Web", "App", "Productivity", "LocalStorage"],
    gradient: "from-emerald-600/20 via-teal-600/10 to-slate-800/40",
    icon: Code2,
    descId: "Web app manajemen tugas lengkap dengan kategori, filter status, dan simpan lokal.",
    descEn: "Complete task management web app with categories, filters, and local persistence.",
    prompt:
      "Buatkan aplikasi To-Do List web modern: bisa tambah, edit, hapus, dan tandai tugas selesai, ada filter kategori (Semua, Kerja, Pribadi), badge prioritas (Tinggi, Sedang, Rendah), penyimpanan otomatis di localStorage, dan tampilan clean dark mode.",
  },
  {
    id: "code-compound-calc",
    titleId: "Kalkulator Investasi Bunga Majemuk",
    titleEn: "Compound Interest Investment Calculator",
    category: "code",
    targetRoute: "ai-code",
    targetCategory: "web",
    badge: "AI Code",
    tags: ["Web", "Calculator", "Finance", "Tool"],
    gradient: "bg-card",
    icon: Code2,
    descId: "Kalkulator finansial untuk menghitung pertumbuhan investasi tabungan dengan tabel.",
    descEn: "Financial calculator calculating investment compound growth with forecast table.",
    prompt:
      "Buatkan kalkulator investasi bunga majemuk (compound interest calculator) interaktif: input modal awal, setoran bulanan, bunga per tahun, dan jangka waktu tahun. Tampilkan total modal, total bunga yang didapat, dan tabel pertumbuhan dari tahun ke tahun.",
  },

  // AI DESIGN - PRODUCT STAGING
  {
    id: "studio-perfume-marble",
    titleId: "Staging Parfum di Podium Marmer Mewah",
    titleEn: "Luxury Perfume on Marble Podium",
    category: "design",
    targetRoute: "ai-design",
    badge: "AI Design",
    tags: ["Studio", "Cosmetic", "Luxury", "Marble"],
    gradient: "from-pink-600/20 via-purple-600/10 to-slate-800/40",
    icon: Palette,
    featured: true,
    descId: "Menata produk botol parfum ke atas marmer putih dengan pencahayaan mewah.",
    descEn: "Stage perfume bottle on polished white Carrara marble with studio reflections.",
    prompt:
      "Commercial product staging: place the product bottle elegantly on a polished white Carrara marble podium with gold veins, soft studio key light and gentle bounce fill, high-end luxury cosmetic photoshoot, 85mm macro lens, 8K UHD.",
  },
  {
    id: "studio-sneaker-stone",
    titleId: "Sneakers di Bebatuan Sungai & Cipratan Air",
    titleEn: "Sneakers on River Stone & Water Splash",
    category: "design",
    targetRoute: "ai-design",
    badge: "AI Design",
    tags: ["Studio", "Footwear", "Nature", "Water"],
    gradient: "bg-card",
    icon: Palette,
    descId: "Menempatkan sepatu ke atas batu alam gelap dengan tetesan air segar alami.",
    descEn: "Display sneakers on dark wet river stones with fresh natural water droplets.",
    prompt:
      "Commercial footwear staging: place the sneaker on dark wet river basalt stones, fresh morning mist, crystal clear water splash droplets, subtle green moss accents, dynamic natural outdoor lighting, 8K sharp detail.",
  },

  // AI ANIMATION
  {
    id: "anim-nebula",
    titleId: "Pusaran Nebula Kosmik Luar Angkasa",
    titleEn: "Cosmic Celestial Galaxy Nebula Spin",
    category: "animation",
    targetRoute: "ai-animation",
    badge: "AI Animation",
    tags: ["Animation", "Space", "Cosmic", "Hypnotic"],
    gradient: "from-indigo-600/20 via-purple-600/10 to-pink-600/20",
    icon: Clapperboard,
    descId: "Ide motion kosmik pusaran debu bintang ungu bercahaya di galaksi jauh.",
    descEn: "Slow hypnotic spin of a glowing purple galaxy nebula with twinkling stars.",
    prompt:
      "A cinematic, slow-motion rotation of a vast celestial nebula galaxy in deep space, swirling purple and electric blue interstellar dust clouds, glittering stars softly twinkling, volumetric cosmic lighting, 4K resolution, cinematic motion.",
  },
  {
    id: "anim-cyberpunk-drift",
    titleId: "Mobil Balap Futuristik Menembus Hujan Malam",
    titleEn: "Futuristic Supercar in Rainy Neon City",
    category: "animation",
    targetRoute: "ai-animation",
    badge: "AI Animation",
    tags: ["Animation", "Cyberpunk", "Car", "Night"],
    gradient: "from-fuchsia-600/20 via-purple-600/10 to-cyan-600/20",
    icon: Clapperboard,
    descId: "Adegan mobil sport meluncur kencang di jalanan beraspal basah kota neon.",
    descEn: "Futuristic sports car speeding across wet asphalt in a rainy neon metropolis.",
    prompt:
      "Cinematic motion shot of a sleek futuristic sports car speeding along rain-slicked asphalt in a neon-drenched cyberpunk metropolis at night, neon reflections on the puddles, taillight light trails, volumetric rain mist, 8K resolution.",
  },
];

export default function ShowcasePage() {
  const { locale } = useLanguage();
  const isEn = locale === "en";
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"all" | "design" | "code" | "studio" | "animation">("all");
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Extract all unique tags
  const allTags = useMemo(() => {
    const set = new Set<string>();
    SHOWCASE_ITEMS.forEach((item) => item.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, []);

  // Filtered items
  const filteredItems = useMemo(() => {
    return SHOWCASE_ITEMS.filter((item) => {
      const matchTab = activeTab === "all" || item.category === activeTab;
      const matchTag = selectedTag === "all" || item.tags.includes(selectedTag);
      const query = search.toLowerCase().trim();
      const matchSearch =
        !query ||
        item.titleId.toLowerCase().includes(query) ||
        item.titleEn.toLowerCase().includes(query) ||
        item.prompt.toLowerCase().includes(query) ||
        item.tags.some((t) => t.toLowerCase().includes(query));

      return matchTab && matchTag && matchSearch;
    });
  }, [activeTab, selectedTag, search]);

  function handleCopyPrompt(item: ShowcaseItem, e: React.MouseEvent) {
    e.stopPropagation();
    navigator.clipboard.writeText(item.prompt);
    setCopiedId(item.id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  }

  function handleUsePrompt(item: ShowcaseItem) {
    try {
      sessionStorage.setItem("showcase_prompt", item.prompt);
      if (item.targetCategory) {
        sessionStorage.setItem("showcase_category", item.targetCategory);
      }
    } catch {}

    router.push(`/${item.targetRoute}`);
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {isEn ? "Prompt Library" : "Galeri Prompt"}
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {isEn
              ? "Ready-to-use prompt templates for Design, Code, and Animation."
              : "Kumpulan template prompt siap pakai untuk Desain, Code Studio, dan Animasi."}
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={isEn ? "Search prompts" : "Cari prompt"}
              placeholder={
                isEn
                  ? "Search prompts..."
                  : "Cari template game, poster, website..."
              }
              className="min-h-[44px] w-full rounded-md border border-border bg-input py-2 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1 rounded-md border border-border bg-secondary p-1">
            {[
              { id: "all", label: isEn ? "All" : "Semua" },
              { id: "design", label: "AI Design" },
              { id: "code", label: "AI Code" },
              { id: "animation", label: "Animation" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setSelectedTag("all");
                }}
                className={`min-h-[36px] rounded-sm px-3 py-1 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            <Filter size={13} aria-hidden="true" /> Tags:
          </span>
          <button
            type="button"
            onClick={() => setSelectedTag("all")}
            className={`min-h-[34px] rounded-sm border px-2.5 py-1 text-xs font-medium transition ${
              selectedTag === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {isEn ? "All Tags" : "Semua"}
          </button>
          {allTags.slice(0, 8).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTag(selectedTag === t ? "all" : t)}
              className={`min-h-[34px] rounded-sm border px-2.5 py-1 text-xs font-medium transition ${
                selectedTag === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              #{t}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            const isCopied = copiedId === item.id;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-5 transition hover:border-primary"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
                      <Icon size={13} className="text-primary" aria-hidden="true" />
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-foreground">
                    {isEn ? item.titleEn : item.titleId}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {isEn ? item.descEn : item.descId}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-sm border border-border bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 rounded-md border border-border bg-secondary p-3">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-semibold uppercase tracking-wider">Prompt</span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyPrompt(item, e)}
                        className="flex min-h-[30px] items-center gap-1 text-foreground hover:text-primary"
                      >
                        {isCopied ? (
                          <>
                            <Check size={12} className="text-primary" />
                            <span className="font-semibold text-primary">{isEn ? "Copied" : "Tersalin"}</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>{isEn ? "Copy" : "Salin"}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="mt-1.5 line-clamp-3 text-xs text-foreground">
                      {item.prompt}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-border pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleUsePrompt(item)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
                  >
                    <span>{isEn ? "Use Prompt" : "Gunakan Prompt"}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredItems.length === 0 && (
          <div className="mt-12 text-center text-muted-foreground">
            <p className="text-sm font-medium">{isEn ? "No prompts found." : "Tidak ada prompt yang cocok."}</p>
            <p className="mt-1 text-xs">{isEn ? "Try another search query." : "Coba kata kunci pencarian lain."}</p>
          </div>
        )}
      </div>
    </div>
  );
}
