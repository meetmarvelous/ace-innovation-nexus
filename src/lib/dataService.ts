import { supabase, isSupabaseConfigured } from './supabase';
import { 
  caseStudies as localCaseStudies, 
  staticInsights as localInsights, 
  associatedOrganizations as localOrganizations 
} from '../data';
import { CaseStudy, InsightArticle, AssociatedOrganization } from '../types';

function parseJsonArray<T>(data: any): T[] {
  if (Array.isArray(data)) return data;
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [];
    }
  }
  return [];
}

// =====================================================================
// ASSOCIATED ORGANIZATIONS (NETWORK BRANDS) API
// =====================================================================
export async function getAssociatedOrganizations(): Promise<AssociatedOrganization[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      let { data, error } = await supabase
        .from('associated_organizations')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });

      // Zero-downtime fallback if display_order column hasn't been added via SQL yet
      if (error && error.message?.toLowerCase().includes('display_order')) {
        const fallback = await supabase
          .from('associated_organizations')
          .select('*')
          .order('created_at', { ascending: true });
        data = fallback.data;
        error = fallback.error;
      }

      if (!error && data && data.length > 0) {
        return data.map((item, idx) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          location: item.location,
          description: item.description,
          logo: item.logo || '/logos/placeholder.svg',
          links: parseJsonArray(item.links),
          displayOrder: typeof item.display_order === 'number' ? item.display_order : idx + 1,
        }));
      }
    } catch (err) {
      console.warn('Could not fetch organizations from Supabase:', err);
    }
  }
  return localOrganizations;
}

export async function saveAssociatedOrganization(org: AssociatedOrganization): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    let targetOrder = org.displayOrder;

    // Default newly added brands to the bottom of the list (max display_order + 1)
    if (typeof targetOrder !== 'number') {
      const { data: maxRow, error: maxErr } = await supabase
        .from('associated_organizations')
        .select('display_order')
        .order('display_order', { ascending: false })
        .limit(1);

      if (!maxErr && maxRow && maxRow.length > 0 && typeof maxRow[0].display_order === 'number') {
        targetOrder = maxRow[0].display_order + 1;
      } else {
        targetOrder = 1;
      }
    }

    const basePayload = {
      id: org.id || `org-${Date.now()}`,
      name: org.name,
      category: org.category,
      location: org.location || 'Nigeria',
      description: org.description || '',
      logo: org.logo || '/logos/placeholder.svg',
      links: org.links || [],
      is_verified: true,
    };

    let { error } = await supabase
      .from('associated_organizations')
      .upsert({
        ...basePayload,
        display_order: targetOrder,
      });

    // Graceful fallback if SQL migration hasn't been executed yet
    if (error && error.message?.toLowerCase().includes('display_order')) {
      const retry = await supabase
        .from('associated_organizations')
        .upsert(basePayload);
      error = retry.error;
    }

    if (error) {
      console.error('Error saving organization:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

export async function updateAssociatedOrganizationsOrder(
  updates: { id: string; displayOrder: number }[]
): Promise<boolean> {
  if (!updates.length) return true;
  if (isSupabaseConfigured && supabase) {
    const results = await Promise.all(
      updates.map(({ id, displayOrder }) =>
        supabase
          .from('associated_organizations')
          .update({ display_order: displayOrder })
          .eq('id', id)
      )
    );
    const failed = results.find(r => r.error);
    if (failed?.error) {
      console.error('Error updating organization order:', failed.error.message);
      throw failed.error;
    }
    return true;
  }
  return false;
}

export async function deleteAssociatedOrganization(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('associated_organizations')
      .delete()
      .eq('id', id);
    if (error) {
      console.error('Error deleting organization:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

// =====================================================================
// BLOG POSTS / INSIGHT ARTICLES API
// =====================================================================
export async function getInsightArticles(options: { forAdmin?: boolean } = {}): Promise<InsightArticle[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('insight_articles')
        .select('*')
        .order('created_at', { ascending: false });

      if (!options.forAdmin) {
        query = query.eq('published', true);
      }

      const { data, error } = await query;

      if (error) {
        console.warn('Could not fetch blog posts from Supabase:', error.message);
        return [];
      }

      if (data) {
        return data.map(item => ({
          id: item.id,
          title: item.title,
          slug: item.slug || item.id,
          category: item.category,
          readTime: item.read_time || '5 Min Read',
          date: item.date,
          summary: item.summary,
          content: item.content || '',
          image: item.image,
          author: item.author,
          authorRole: item.author_role || 'Ace Team',
          authorAvatar: item.author_avatar || '',
          published: item.published === true,
          metaTitle: item.meta_title || '',
          metaDescription: item.meta_description || '',
          canonicalUrl: item.canonical_url || '',
          ogImage: item.og_image || '',
          ogTitle: item.og_title || '',
          ogDescription: item.og_description || '',
          robots: item.robots || 'index,follow',
          pageType: item.page_type || 'Article',
          featured: item.featured === true,
          keywords: parseJsonArray(item.keywords),
          viewsCount: item.views_count || 0,
          likesCount: item.likes_count || 0,
          tags: parseJsonArray(item.tags),
        }));
      }
      return [];
    } catch (err) {
      console.warn('Could not fetch blog posts from Supabase:', err);
      return [];
    }
  }
  return options.forAdmin ? localInsights : localInsights.filter(i => i.published);
}

const NEW_SEO_COLUMNS = ['og_title', 'og_description', 'robots', 'page_type', 'featured'];

export async function saveInsightArticle(article: InsightArticle): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const slug = article.slug || article.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const row: Record<string, unknown> = {
      id: article.id || `ins-${Date.now()}`,
      slug: slug,
      title: article.title,
      category: article.category,
      read_time: article.readTime || '5 Min Read',
      date: article.date || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      summary: article.summary,
      content: article.content || '',
      image: article.image || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      author: article.author || 'Ace Nexus Team',
      author_role: article.authorRole || 'Ace Team',
      author_avatar: article.authorAvatar || '',
      published: article.published === true,
      meta_title: article.metaTitle || article.title,
      meta_description: article.metaDescription || article.summary,
      canonical_url: article.canonicalUrl || '',
      og_image: article.ogImage || article.image,
      keywords: article.keywords || [],
      views_count: article.viewsCount || 0,
      likes_count: article.likesCount || 0,
      tags: article.tags || [],
      og_title: article.ogTitle || '',
      og_description: article.ogDescription || '',
      robots: article.robots || 'index,follow',
      page_type: article.pageType || 'Article',
      featured: article.featured === true,
    };

    let { error } = await supabase.from('insight_articles').upsert(row);

    // If the newer SEO columns haven't been added to the database yet
    // (see the supabase_insight_seo_fields.sql setup script), save everything else
    // instead of failing the whole post.
    if (error && (error.code === 'PGRST204' || /column/i.test(error.message))) {
      console.warn('Saving without newer SEO fields. Run the supabase_insight_seo_fields.sql setup script in Supabase:', error.message);
      for (const col of NEW_SEO_COLUMNS) delete row[col];
      ({ error } = await supabase.from('insight_articles').upsert(row));
    }

    if (error) {
      console.error('Error saving blog post:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

export async function toggleInsightVisibility(id: string, published: boolean): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('insight_articles')
      .update({ published })
      .eq('id', id);
    if (error) {
      console.error('Error toggling insight visibility:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

export async function deleteInsightArticle(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('insight_articles')
      .delete()
      .eq('id', id);
    if (error) {
      console.error('Error deleting blog post:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

// =====================================================================
// CASE STUDIES PORTFOLIO API
// =====================================================================
export async function getCaseStudies(options: { forAdmin?: boolean; throwOnError?: boolean } = {}): Promise<CaseStudy[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('case_studies')
        .select('*')
        .order('created_at', { ascending: false });

      if (!options.forAdmin) {
        query = query.eq('published', true);
      }

      const { data, error } = await query;

      if (error) {
        if (options.throwOnError) throw error;
        console.warn('Could not fetch case studies from Supabase:', error.message);
        return [];
      }

      if (data) {
        return data.map(item => ({
          id: item.id,
          title: item.title,
          client: item.client,
          category: item.category,
          summary: item.summary,
          description: item.description,
          challenge: item.challenge,
          solution: item.solution,
          image: item.image,
          project_url: item.project_url || item.url || '',
          url: item.project_url || item.url || '',
          metrics: parseJsonArray(item.metrics),
          scope: parseJsonArray(item.scope),
          team: parseJsonArray(item.team),
          published: item.published !== false,
        }));
      }
      return [];
    } catch (err) {
      if (options.throwOnError) throw err;
      console.warn('Could not fetch case studies from Supabase:', err);
      return [];
    }
  }
  return options.forAdmin ? localCaseStudies : localCaseStudies.filter(cs => cs.published !== false);
}

export async function toggleCaseStudyVisibility(id: string, published: boolean): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('case_studies')
      .update({ published })
      .eq('id', id);
    if (error) {
      console.error('Error toggling case study visibility:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

export async function saveCaseStudy(cs: CaseStudy): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('case_studies')
      .upsert({
        id: cs.id || `cs-${Date.now()}`,
        title: cs.title,
        client: cs.client,
        category: cs.category,
        summary: cs.summary,
        description: cs.description || cs.summary,
        challenge: cs.challenge || cs.summary,
        solution: cs.solution,
        image: cs.image,
        project_url: cs.project_url || cs.url || '',
        metrics: cs.metrics || [],
        scope: cs.scope || [],
        team: cs.team || [],
        published: cs.published !== false,
      });
    if (error) {
      console.error('Error saving case study:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}

export async function deleteCaseStudy(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('case_studies')
      .delete()
      .eq('id', id);
    if (error) {
      console.error('Error deleting case study:', error.message);
      throw error;
    }
    return true;
  }
  return false;
}
