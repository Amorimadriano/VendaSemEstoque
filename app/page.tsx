import Hero from '@/components/Hero';
import ProductCard from '@/components/ProductCard';
import { getProducts, getCategories } from '@/services/productService';
import Link from 'next/link';
import { Flame, Trophy, Percent, ArrowRight, Grid, Store } from 'lucide-react';

export const runtime = 'edge';
export const revalidate = 60; // ISR Revalidation

export default async function HomePage() {
  const [trendingData, bestSellerData, offerData, categories] = await Promise.all([
    getProducts({ isTrending: true, limit: 4 }),
    getProducts({ isBestSeller: true, limit: 4 }),
    getProducts({ sortBy: 'discount', limit: 4 }),
    getCategories(),
  ]);

  return (
    <div className="editorial-home space-y-12 sm:space-y-16">
      <Hero cover={[...trendingData.products, ...bestSellerData.products, ...offerData.products].find(product => product.imageUrl)} />
      <section aria-labelledby="partner-program-heading" className="rounded-2xl border border-stone-200 bg-[#f7f3e9] p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <Store className="w-5 h-5 shrink-0" aria-hidden="true" />
            Programa de Parceiros
          </p>
          <h2 id="partner-program-heading" className="text-2xl sm:text-3xl font-bold text-gray-900">Tem uma loja? Venda seus produtos no nosso site</h2>
          <p className="text-gray-700">Cadastre sua loja gratuitamente, envie produtos para aprovação e acompanhe tudo pelo painel do parceiro.</p>
          <p className="text-sm text-gray-600">Condições e comissão apresentadas antes da ativação das vendas.</p>
        </div>
        <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
          <Link href="/parceiros" className="rounded-full bg-[#193c33] hover:bg-emerald-950 text-white px-6 py-3 text-center font-bold transition-colors">
            Quero ser parceiro
          </Link>
          <Link href="/loja-parceiros" className="rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-emerald-950 px-6 py-3 text-center font-semibold transition-colors">
            Conhecer lojas parceiras
          </Link>
        </div>
      </section>

      {/* Seção 1: 🔥 Produtos em Alta */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-6 h-6 text-orange-500" />
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Produtos em Alta</h2>
          </div>
          <Link href="/em-alta" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Ver todos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trendingData.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Seção 2: 🏆 Mais Populares / Vendidos */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Mais Populares</h2>
          </div>
          <Link href="/mais-vendidos" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Ver todos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellerData.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Seção 3: 💰 Melhores Ofertas */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Percent className="w-6 h-6 text-emerald-500" />
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Maiores Descontos</h2>
          </div>
          <Link href="/ofertas" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Ver todos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {offerData.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Seção 4: Categorias em Destaque */}
      <section className="space-y-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Grid className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Explorar por Categoria</h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/produtos?category=${cat.slug}`}
              className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs hover:border-blue-500 hover:shadow-md transition-all text-center space-y-1 group"
            >
              <div className="text-sm font-bold text-gray-800 group-hover:text-blue-600 transition-colors">
                {cat.name}
              </div>
              <div className="text-xs text-gray-400">{cat._count.products} produtos</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
