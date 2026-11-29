import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL } from '@/config/api';
import { timeAgo } from '@/components/news/NewsCard';

interface NewsItem {
  title: string;
  url: string;
  publisher: string;
  publishedDate: string;
  text: string;
}

/** Latest headlines for one ticker, from /api/news/{ticker}. */
export function CompanyNewsPanel({ symbol, limit = 10 }: { symbol: string; limit?: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['workspace', 'news', symbol],
    queryFn: async (): Promise<NewsItem[]> => {
      const res = await fetch(`${API_BASE_URL}/api/news/${encodeURIComponent(symbol)}`);
      if (!res.ok) throw new Error(`Could not load news for ${symbol}`);
      return res.json();
    },
    refetchInterval: 5 * 60_000,
  });

  if (isLoading) return <p className="p-4 text-sm text-muted-foreground">Loading news...</p>;
  if (error) return <p className="p-4 text-sm text-negative">{(error as Error).message}</p>;
  if (!data?.length) return <p className="p-4 text-sm text-muted-foreground">No recent news for {symbol}.</p>;

  return (
    <ul className="divide-y divide-border">
      {data.slice(0, limit).map((item) => (
        <li key={item.url || item.title} className="px-4 py-3">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-foreground hover:text-primary"
          >
            {item.title}
          </a>
          <p className="mt-1 text-xs text-muted-foreground">
            {item.publisher}
            {item.publishedDate ? ` · ${timeAgo(item.publishedDate)}` : ''}
          </p>
        </li>
      ))}
    </ul>
  );
}
