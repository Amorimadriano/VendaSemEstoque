import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import CatalogPhoto from './CatalogPhoto';

type Cover = { slug: string; name: string; imageUrl: string };

export default function Hero({ cover }: { cover?: Cover }) {
  return (
    <section aria-labelledby="cover-title" className={`grid overflow-hidden rounded-3xl bg-[#193c33] text-white ${cover ? 'md:grid-cols-[1.1fr_1fr]' : ''}`}>
      <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:p-14">
        <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#e2d5ad]">
          <span aria-hidden="true" className="h-px w-8 bg-current" /> Guia de compras
        </p>
        <h1 id="cover-title" className="mt-6 font-serif text-5xl leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
          Achados que valem<br /> <em className="text-[#e2d5ad]">uma olhada.</em>
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-stone-200">
          Explore o que está em alta, compare ofertas e descubra produtos de lojas parceiras.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
          <Link href="/produtos" className="inline-flex items-center gap-3 rounded-full bg-[#faf6eb] px-5 py-3 text-[#193c33] hover:bg-white">
            Explorar catálogo <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link href="/em-alta" className="py-2 underline decoration-white/50 underline-offset-4 hover:decoration-white">Ver em alta</Link>
        </div>
      </div>
      {cover && (
        <Link href={`/produto/${cover.slug}`} className="group flex min-w-0 flex-col justify-between bg-[#eae5da] p-5 text-stone-900 sm:p-8">
          <span className="text-xs font-semibold uppercase tracking-[0.16em]">Na capa</span>
          <div className="my-4 flex h-48 items-center justify-center sm:h-60 lg:h-72">
            <CatalogPhoto key={cover.imageUrl} src={cover.imageUrl} alt="" priority className="h-full w-full object-contain mix-blend-multiply" />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-stone-400 pt-3">
            <span className="line-clamp-2 font-serif text-xl leading-tight">{cover.name}</span>
            <ArrowUpRight aria-hidden="true" className="shrink-0" />
          </div>
        </Link>
      )}
    </section>
  );
}
