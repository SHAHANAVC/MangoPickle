import { ArrowRight, Check, MapPin, Mail, Sparkles } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

type JarOptionId = "300g" | "500g";

interface JarVariant {
  id: JarOptionId;
  label: string;
  weight: string;
  price: string;
  servings: string;
  batchCode: string;
  description: string;
}

const JAR_VARIANTS: readonly JarVariant[] = [
  {
    id: "300g",
    label: "300g Glass Jar",
    weight: "300 g net · Apothecary Glass",
    price: "₹340",
    servings: "20–24 table servings",
    batchCode: "BATCH RTG-04 · APRIL HARVEST",
    description:
      "Ideal for first-time tasting or intimate table service. Sun-cured Ratnagiri kairi wedges submerged in cold-pressed mustard oil.",
  },
  {
    id: "500g",
    label: "500g Barni Jar",
    weight: "500 g net · Collector Barni Glass",
    price: "₹520",
    servings: "38–44 table servings",
    batchCode: "BATCH RTG-04 · RESERVE CUT",
    description:
      "Generous heirloom format with extra roasted spice sediment at the base — built to mature deeper over months on your pantry shelf.",
  },
];

const FLAVOR_NOTES = [
  { label: "Raw Tartness", value: 92 },
  { label: "Mustard Oil Punch", value: 86 },
  { label: "Warm Chilli Heat", value: 68 },
  { label: "Sun-Cured Depth", value: 90 },
] as const;

const INGREDIENTS = [
  {
    name: "Ratnagiri Kairi",
    origin: "Early-April Harvest",
    detail: "Firm, crisp unripe coastal mangoes picked weeks before summer sweetness arrives.",
  },
  {
    name: "Kachi Ghani Mustard Oil",
    origin: "First Cold Press",
    detail:
      "Unrefined golden-amber mustard oil delivering natural preservation and aromatic pungency.",
  },
  {
    name: "Cracked Rai & Methi",
    origin: "Stone-Ground Coarse",
    detail: "Black mustard seeds and dry-roasted fenugreek lending nutty bitterness and texture.",
  },
  {
    name: "Bedgi & Guntur Chillies",
    origin: "Sun-Dried Whole",
    detail:
      "Blended for deep brick-crimson oil colour and a slow, rounded warmth without harsh burn.",
  },
  {
    name: "Heirloom Hing & Haldi",
    origin: "Single-Origin Spice",
    detail: "Earthy turmeric and resinous asafoetida bloomed gently into warm oil before sealing.",
  },
  {
    name: "Konkan Sea Salt",
    origin: "Solar Evaporated",
    detail: "Coarse mineral crystals drawing moisture from raw flesh during terrace sun-curing.",
  },
] as const;

const CRAFT_PILLARS = [
  {
    step: "01",
    title: "Picked Before Sweetness",
    copy: "Our orchards in Ratnagiri harvest green kairi at peak acidity so every wedge keeps a clean, snappy bite even after months in oil.",
  },
  {
    step: "02",
    title: "Terrace Sun-Curing",
    copy: "Hand-scored mango pieces rest with sea salt and turmeric in glazed ceramic barnis under coastal sun for nine days to concentrate tartness.",
  },
  {
    step: "03",
    title: "Sealed Without Shortcuts",
    copy: "No acetic acid, no synthetic preservatives — just hand-ground spices and cold-pressed mustard oil poured to the rim of glass jars.",
  },
] as const;

export function AamrasaSections() {
  const [selectedJar, setSelectedJar] = useState<JarOptionId>("500g");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const nameId = useId();
  const emailId = useId();
  const jarSelectId = useId();
  const notesId = useId();

  const activeVariant = JAR_VARIANTS.find((v) => v.id === selectedJar) ?? JAR_VARIANTS[1]!;

  const handleReserveScroll = () => {
    setSubmittedMsg(null);
    document.getElementById("shop-contact")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanName = name.trim() || "Friend";
    setSubmittedMsg(
      `Thank you, ${cleanName}. Your ${activeVariant.label} (${activeVariant.price}) tasting batch request has been noted for our next Ratnagiri dispatch.`,
    );
    setName("");
    setEmail("");
    setNotes("");
  };

  return (
    <div className="relative z-20 border-t border-border/60 bg-background text-foreground">
      {/* ── Section 1: Product Details ─────────────────────────────────────────────────────── */}
      <section
        id="product-details"
        aria-labelledby="product-heading"
        className="mx-auto max-w-6xl px-6 py-24 md:px-12 md:py-32"
      >
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <p className="text-xs uppercase tracking-[0.4em] text-primary">Small-Batch Preserve</p>
            <h2
              id="product-heading"
              className="mt-4 font-display text-4xl leading-tight md:text-6xl"
            >
              Aamrasa Raw Mango Pickle
            </h2>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
              {activeVariant.description}
            </p>

            {/* Jar size selector cards */}
            <div className="mt-8">
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Select Jar Format
              </p>
              <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label="Jar size">
                {JAR_VARIANTS.map((variant) => {
                  const active = variant.id === selectedJar;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedJar(variant.id)}
                      aria-pressed={active}
                      className={`aamrasa-card aamrasa-btn group min-h-11 rounded-lg border px-5 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                        active
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-card/50 text-muted-foreground hover:bg-card/80 hover:text-foreground"
                      }`}
                    >
                      <span className="block text-sm font-medium transition-colors group-hover:text-foreground">
                        {variant.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-primary">{variant.price}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-border/60 pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
                  Format
                </dt>
                <dd className="mt-1 text-sm text-foreground">{activeVariant.weight}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
                  Yield
                </dt>
                <dd className="mt-1 text-sm text-foreground">{activeVariant.servings}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
                  Shelf Life
                </dt>
                <dd className="mt-1 text-sm text-foreground">18 months naturally cured</dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleReserveScroll}
                className="aamrasa-btn inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-6 py-3 text-xs font-medium uppercase tracking-[0.25em] text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Reserve {activeVariant.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
                {activeVariant.batchCode}
              </span>
            </div>
          </div>

          {/* Tasting & Craft Profile card */}
          <div className="aamrasa-card rounded-xl border border-border/70 bg-card/60 p-8 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <span className="text-xs uppercase tracking-[0.35em] text-primary">
                Tasting Profile
              </span>
              <span className="font-display text-2xl text-foreground">{activeVariant.price}</span>
            </div>

            <div className="mt-6 space-y-5">
              {FLAVOR_NOTES.map((note) => (
                <div
                  key={note.label}
                  className="group/bar rounded-md p-1.5 -mx-1.5 transition-colors hover:bg-secondary/35"
                >
                  <div className="flex justify-between text-xs uppercase tracking-[0.2em]">
                    <span className="text-foreground transition-colors group-hover/bar:text-primary">
                      {note.label}
                    </span>
                    <span className="text-primary">{note.value}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300 group-hover/bar:brightness-110"
                      style={{ width: `${note.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 border-t border-border/60 pt-6 text-sm leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Best paired with steamed rice &amp; ghee, crisp parathas, curd rice, or aged
                  cheddar on sourdough. Always use a dry spoon.
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Section 2: Key Ingredients ─────────────────────────────────────────────────────── */}
      <section
        id="ingredients"
        aria-labelledby="ingredients-heading"
        className="border-t border-border/60 bg-card/25"
      >
        <div className="mx-auto max-w-6xl px-6 py-24 md:px-12 md:py-28">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.4em] text-primary">Inside Every Jar</p>
            <h2
              id="ingredients-heading"
              className="mt-4 font-display text-4xl leading-tight md:text-5xl"
            >
              Raw Konkan fruit, cold-pressed oil &amp; nine heirloom spices.
            </h2>
          </div>

          <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {INGREDIENTS.map((item) => (
              <li
                key={item.name}
                className="aamrasa-card group rounded-lg border border-border/60 bg-card/50 p-6 hover:bg-card/85"
              >
                <div className="mb-4 h-[1px] w-full origin-left scale-x-0 bg-primary/70 transition-transform duration-300 motion-reduce:transition-none group-hover:scale-x-100" />
                <p className="text-[11px] uppercase tracking-[0.3em] text-primary">{item.origin}</p>
                <h3 className="mt-2 font-display text-2xl text-foreground transition-colors duration-200 group-hover:text-primary">
                  {item.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Section 3: Brand Story ─────────────────────────────────────────────────────────── */}
      <section id="story" aria-labelledby="story-heading" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-6 py-24 md:px-12 md:py-28">
          <div className="grid gap-12 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <p className="text-xs uppercase tracking-[0.4em] text-primary">
                Heritage · Est. 1962
              </p>
              <h2
                id="story-heading"
                className="mt-4 font-display text-4xl leading-tight md:text-5xl"
              >
                A grandmother&apos;s summer ritual from Ratnagiri to your table.
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground md:col-span-5 md:text-base">
              For over six decades, our family has bottled a single summer harvest at a time — never
              rushing the cure, never masking sour coastal fruit with industrial vinegar.
            </p>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {CRAFT_PILLARS.map((pillar) => (
              <article
                key={pillar.step}
                className="aamrasa-card group rounded-xl border border-border/60 bg-card/35 p-7 hover:bg-card/70"
              >
                <div className="flex items-center justify-between border-b border-border/50 pb-4">
                  <span className="font-display text-3xl text-primary transition-transform duration-300 motion-reduce:transition-none group-hover:scale-110">
                    {pillar.step}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-primary/40 transition-colors duration-300 group-hover:bg-primary" />
                </div>
                <h3 className="mt-5 font-display text-2xl text-foreground transition-colors duration-200 group-hover:text-primary">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{pillar.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Section 4: Contact & Shop Inquiries ────────────────────────────────────────────── */}
      <section
        id="shop-contact"
        aria-labelledby="contact-heading"
        className="border-t border-border/60 bg-card/30"
      >
        <div className="mx-auto max-w-6xl px-6 py-24 md:px-12 md:py-28">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs uppercase tracking-[0.4em] text-primary">Order &amp; Contact</p>
              <h2
                id="contact-heading"
                className="mt-4 font-display text-4xl leading-tight md:text-5xl"
              >
                Bring Aamrasa to your table.
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-muted-foreground md:text-base">
                Reserve a fresh small-batch jar directly from our Ratnagiri cellar or reach out for
                festive gifting and culinary stockist enquiries.
              </p>

              <div className="mt-8 space-y-4 text-sm text-muted-foreground">
                <div className="aamrasa-card rounded-lg border border-border/60 bg-card/45 p-4">
                  <p className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <strong className="font-medium text-foreground">
                        Konkan Kitchen &amp; Cellar
                      </strong>
                      <br />
                      Pawas Coastal Road, Ratnagiri · Maharashtra 415616
                    </span>
                  </p>
                </div>
                <div className="aamrasa-card rounded-lg border border-border/60 bg-card/45 p-4">
                  <p className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <strong className="font-medium text-foreground">
                        Direct Dispatch &amp; Tasting
                      </strong>
                      <br />
                      <a
                        href="mailto:hello@aamrasa.in"
                        className="underline decoration-primary/50 underline-offset-4 hover:text-primary"
                      >
                        hello@aamrasa.in
                      </a>{" "}
                      · Tue–Sun, 10:00–19:00 IST
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="aamrasa-card rounded-xl border border-border/70 bg-card/70 p-6 sm:p-8 lg:col-span-7">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={nameId}
                      className="block text-xs uppercase tracking-[0.2em] text-muted-foreground"
                    >
                      Your Name
                    </label>
                    <input
                      id={nameId}
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Kulkarni"
                      className="mt-2 w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={emailId}
                      className="block text-xs uppercase tracking-[0.2em] text-muted-foreground"
                    >
                      Email Address
                    </label>
                    <input
                      id={emailId}
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ananya@example.com"
                      className="mt-2 w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={jarSelectId}
                    className="block text-xs uppercase tracking-[0.2em] text-muted-foreground"
                  >
                    Jar Selection
                  </label>
                  <select
                    id={jarSelectId}
                    value={selectedJar}
                    onChange={(e) => setSelectedJar(e.target.value as JarOptionId)}
                    className="mt-2 w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {JAR_VARIANTS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} — {v.price} ({v.weight})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={notesId}
                    className="block text-xs uppercase tracking-[0.2em] text-muted-foreground"
                  >
                    Delivery City or Gifting Notes
                  </label>
                  <textarea
                    id={notesId}
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="City, quantity, or bespoke gifting enquiry"
                    className="mt-2 w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    className="aamrasa-btn inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-6 py-3 text-xs font-medium uppercase tracking-[0.25em] text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Request Batch Dispatch
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs text-muted-foreground">
                    Ships across India in insulated glass crates
                  </span>
                </div>

                <div aria-live="polite" className="min-h-6">
                  {submittedMsg && (
                    <p className="flex items-start gap-2 rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-xs leading-relaxed text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{submittedMsg}</span>
                    </p>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 px-6 py-10 md:px-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="font-display text-2xl text-primary">Aamrasa</span>
            <p className="mt-1 text-xs uppercase tracking-[0.25em] text-muted-foreground">
              Est. 1962 · Ratnagiri · Konkan Coast
            </p>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-6 text-xs uppercase tracking-[0.2em] text-muted-foreground"
          >
            <a href="#product-details" className="hover:text-primary">
              Product
            </a>
            <a href="#ingredients" className="hover:text-primary">
              Ingredients
            </a>
            <a href="#story" className="hover:text-primary">
              Story
            </a>
            <a href="#shop-contact" className="hover:text-primary">
              Contact
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
