export interface YouTubeSyncResult {
  youtubeChannelId: string;
  youtubeHandle: string;
  subscriberCount: number;
  avgViews: number;
  engagementRate: number;
  source: "youtube_api" | "mock_fallback";
  syncedAt: string;
}

export function buildMockYouTubeStats(
  handleOrChannel: string,
  now = new Date()
): YouTubeSyncResult {
  const normalized = handleOrChannel.trim() || "@creator";
  const handle = normalized.startsWith("@") ? normalized : `@${normalized.replace(/^UC/, "")}`;

  // Deterministic hash so the same handle produces consistent, realistic stats
  let hash = 0;
  for (let i = 0; i < handle.length; i += 1) {
    hash = (hash * 31 + handle.charCodeAt(i)) % 1_000_000;
  }

  const subscriberCount = 45_000 + (hash % 420_000);
  const avgViews = Math.round(subscriberCount * (0.28 + (hash % 22) / 100));
  const engagementRate = Number((3.8 + (hash % 45) / 10).toFixed(1));
  const channelId = normalized.startsWith("UC")
    ? normalized
    : `UC${String(hash).padStart(6, "0")}DFMOCK`;

  return {
    youtubeChannelId: channelId,
    youtubeHandle: handle,
    subscriberCount,
    avgViews,
    engagementRate,
    source: "mock_fallback",
    syncedAt: now.toISOString(),
  };
}

interface YouTubeChannelsApiResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      customUrl?: string;
    };
    statistics?: {
      subscriberCount?: string;
      viewCount?: string;
      videoCount?: string;
    };
  }>;
}

export interface YouTubeFetchDeps {
  /** Defaults to `process.env.YOUTUBE_API_KEY`. An empty value selects the mock adapter. */
  apiKey?: string;
  /** Defaults to global `fetch`; inject a stub to exercise the response parser offline. */
  fetchImpl?: typeof fetch;
  /** Defaults to `new Date()`. */
  now?: () => Date;
}

export async function fetchYouTubeChannelStats(
  params: {
    youtubeChannelId?: string | null;
    youtubeHandle?: string | null;
  },
  deps: YouTubeFetchDeps = {}
): Promise<YouTubeSyncResult> {
  const apiKey = (deps.apiKey ?? process.env.YOUTUBE_API_KEY)?.trim();
  const doFetch = deps.fetchImpl ?? fetch;
  const getNow = deps.now ?? (() => new Date());
  const handleInput = params.youtubeHandle?.trim() || "";
  const channelIdInput = params.youtubeChannelId?.trim() || "";
  const fallbackKey = handleInput || channelIdInput || "@dealforgecreator";

  if (!apiKey) {
    return buildMockYouTubeStats(fallbackKey, getNow());
  }

  try {
    const query = new URLSearchParams({
      part: "snippet,statistics",
      key: apiKey,
    });

    if (channelIdInput && channelIdInput.startsWith("UC")) {
      query.set("id", channelIdInput);
    } else if (handleInput) {
      query.set("forHandle", handleInput.replace(/^@/, ""));
    } else {
      return buildMockYouTubeStats(fallbackKey, getNow());
    }

    const res = await doFetch(
      `https://www.googleapis.com/youtube/v3/channels?${query.toString()}`,
      { cache: "no-store" }
    );

    if (!res.ok) {
      return buildMockYouTubeStats(fallbackKey, getNow());
    }

    const data = (await res.json()) as YouTubeChannelsApiResponse;
    const channel = data.items?.[0];
    if (!channel?.statistics) {
      return buildMockYouTubeStats(fallbackKey, getNow());
    }

    const parsedSubscribers = Number.parseInt(
      channel.statistics.subscriberCount ?? "0",
      10
    );
    const parsedTotalViews = Number.parseInt(
      channel.statistics.viewCount ?? "0",
      10
    );
    const parsedVideoCount = Number.parseInt(
      channel.statistics.videoCount ?? "1",
      10
    );

    const subscriberCount =
      Number.isFinite(parsedSubscribers) && parsedSubscribers >= 0
        ? parsedSubscribers
        : 0;
    const totalViews =
      Number.isFinite(parsedTotalViews) && parsedTotalViews >= 0
        ? parsedTotalViews
        : 0;
    const videoCount =
      Number.isFinite(parsedVideoCount) && parsedVideoCount > 0
        ? parsedVideoCount
        : 1;

    const avgViews = Math.round(totalViews / videoCount);
    const engagementRate =
      subscriberCount > 0
        ? Number(
            Math.min(18, Math.max(1.2, (avgViews / subscriberCount) * 14)).toFixed(
              1
            )
          )
        : 4.5;

    const resolvedHandle = channel.snippet?.customUrl
      ? channel.snippet.customUrl.startsWith("@")
        ? channel.snippet.customUrl
        : `@${channel.snippet.customUrl}`
      : handleInput || "@creator";

    return {
      youtubeChannelId: channel.id || channelIdInput || "UC_UNKNOWN",
      youtubeHandle: resolvedHandle,
      subscriberCount,
      avgViews,
      engagementRate: Number.isFinite(engagementRate) ? engagementRate : 4.5,
      source: "youtube_api",
      syncedAt: getNow().toISOString(),
    };
  } catch {
    return buildMockYouTubeStats(fallbackKey, getNow());
  }
}
