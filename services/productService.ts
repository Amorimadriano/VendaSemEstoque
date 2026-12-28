import { ProductQueryParams } from '@/types';
import { calculateProductScore } from '@/lib/score';
import { getSupabase } from '@/lib/supabase';

function normalizeProduct(product: any) {
  return {
    ...product,
    categoryId: product.category_id,
    marketplaceId: product.marketplace_id,
    productType: product.product_type,
    imageUrl: product.image_url,
    oldPrice: product.old_price,
    discountPercentage: product.discount_percentage,
    reviewCount: product.review_count,
    salesCount: product.sales_count || 0,
    popularityScore: product.popularity_score,
    trendScore: product.trend_score,
    commissionPercentage: product.commission_percentage,
    commissionValue: product.commission_value,
    externalProductId: product.external_product_id,
    originalUrl: product.original_url,
    affiliateUrl: product.affiliate_url,
    supplierInfo: product.supplier_info,
    targetAudience: product.target_audience,
    keyBenefits: product.key_benefits,
    keyObjections: product.key_objections,
    competitionNotes: product.competition_notes,
    deliveryTime: product.delivery_time,
    returnPolicy: product.return_policy,
    isBestSeller: product.is_best_seller,
    isTrending: product.is_trending,
    status: product.status,
    priceHistories: (product.priceHistories || product.price_history || []).map((history: any) => ({
      ...history,
      oldPrice: history.old_price,
      recordedAt: history.recorded_at,
    })),
    metrics: Array.isArray(product.metrics) ? product.metrics[0] : product.metrics,
  };
}

export async function getProducts(params: ProductQueryParams) {
  const supabase = getSupabase();
    let query = supabase.from('products').select('*, category:categories(*), marketplace:marketplaces(*), metrics:product_metrics(*)', { count: 'exact' }).eq('status', 'ACTIVE');
    if (params.categorySlug) {
      const { data: categories, error } = await supabase.from('categories').select('id').eq('slug', params.categorySlug);
      if (error) throw error;
      query = query.in('category_id', (categories || []).map((category) => category.id));
    }
    if (params.marketplaceSlug) {
      const { data: marketplaces, error } = await supabase.from('marketplaces').select('id').eq('slug', params.marketplaceSlug);
      if (error) throw error;
      query = query.in('marketplace_id', (marketplaces || []).map((marketplace) => marketplace.id));
    }
  if (params.isBestSeller) query = query.eq('is_best_seller', true);
  if (params.isTrending) query = query.eq('is_trending', true);
  if (params.minPrice !== undefined) query = query.gte('price', params.minPrice);
  if (params.maxPrice !== undefined) query = query.lte('price', params.maxPrice);
  if (params.minRating !== undefined) query = query.gte('rating', params.minRating);
  if (params.search) query = query.or(`name.ilike.%${params.search}%,description.ilike.%${params.search}%,brand.ilike.%${params.search}%`);

  switch (params.sortBy) {
    case 'price_asc': query = query.order('price', { ascending: true }); break;
    case 'price_desc': query = query.order('price', { ascending: false }); break;
    case 'discount': query = query.order('discount_percentage', { ascending: false }); break;
    case 'rating': query = query.order('rating', { ascending: false }).order('review_count', { ascending: false }); break;
    case 'commission': query = query.order('commission_percentage', { ascending: false }); break;
    default: query = query.order('popularity_score', { ascending: false }).order('trend_score', { ascending: false }); break;
  }

  const page = params.page || 1;
  const limit = params.limit || 12;
  let { data, count, error } = await query.range((page - 1) * limit, page * limit - 1);
  if (error) throw error;

  // Products imported from affiliate APIs may not have reliable boolean flags yet.
  // Keep curated sections populated using their measured ranking as a fallback.
  if ((!data || data.length === 0) && (params.isBestSeller || params.isTrending)) {
    let fallbackQuery = supabase
      .from('products')
      .select('*, category:categories(*), marketplace:marketplaces(*), metrics:product_metrics(*)', { count: 'exact' })
      .eq('status', 'ACTIVE');
    fallbackQuery = params.isBestSeller
      ? fallbackQuery.order('sales_count', { ascending: false }).order('popularity_score', { ascending: false })
      : fallbackQuery.order('trend_score', { ascending: false }).order('popularity_score', { ascending: false });
    const fallback = await fallbackQuery.range((page - 1) * limit, page * limit - 1);
    if (fallback.error) throw fallback.error;
    data = fallback.data;
    count = fallback.count;
  }

  const products = (data || []).map((product) => {
    const normalized = normalizeProduct(product);
    return { ...normalized, computedScore: calculateProductScore({
      rating: normalized.rating,
      reviewCount: normalized.reviewCount,
      popularityScore: normalized.popularityScore,
      trendScore: normalized.trendScore,
      commissionPercentage: normalized.commissionPercentage,
      salesCount: normalized.metrics?.total_conversions || normalized.salesCount,
      conversionRate: normalized.metrics?.conversion_rate || 0,
    }) };
  });
  return { products, total: count || 0, page, totalPages: Math.ceil((count || 0) / limit) || 1 };
}

export async function getProductBySlug(slug: string) {
  const supabase = getSupabase();
  const select = '*, category:categories(*), marketplace:marketplaces(*), metrics:product_metrics(*), priceHistories:price_history(*)';
  let { data: product, error } = await supabase.from('products').select(select).eq('slug', slug).maybeSingle();
  if (error) throw error;

  if (!product) {
    // Slugs terminam com o ID externo do produto. Se o nome/slug mudou numa
    // sincronização, URLs antigas (sitemap, Google) ainda resolvem pelo ID.
    const externalId = slug.match(/-(\d+)$/)?.[1];
    if (externalId) {
      const fallback = await supabase.from('products').select(select)
        .or(`slug.like.%-${externalId}%,external_product_id.eq.${externalId},external_product_id.like.${externalId}%`)
        .limit(1)
        .maybeSingle();
      if (fallback.error) throw fallback.error;
      product = fallback.data;
    }
  }
  if (!product) return null;
  const { data: similarProducts, error: similarError } = await supabase.from('products').select('*, marketplace:marketplaces(*)').eq('category_id', product.category_id).neq('id', product.id).eq('status', 'ACTIVE').limit(4);
  if (similarError) throw similarError;
  return { product: normalizeProduct(product), similarProducts: (similarProducts || []).map(normalizeProduct) };
}

export async function getCategories() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*, products(count)')
    .order('name');
  if (error) throw error;
  return (data || [])
    .map((category: any) => ({
      ...category,
      _count: { products: category.products?.[0]?.count || 0 },
    }))
    .filter((category: any) => category._count.products > 0);
}

export async function getMarketplaces() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('marketplaces')
    .select('*, products(count)')
    .order('name');
  if (error) throw error;
  return (data || [])
    .map((marketplace: any) => ({
      ...marketplace,
      _count: { products: marketplace.products?.[0]?.count || 0 },
    }))
    .filter((marketplace: any) => marketplace._count.products > 0 && marketplace.slug !== 'hotmart');
}
