import { createMediaKitModule } from "@/modules/media-kit/media-kit-module";
import { db } from "@/server/db";
import { fetchYouTubeChannelStats } from "@/server/services/youtube-sync";

export { createMediaKitModule } from "@/modules/media-kit/media-kit-module";
export type {
  CreatorProfileRecord,
  GetMediaKitResult,
  MediaKitActor,
  MediaKitError,
  MediaKitErrorCode,
  MediaKitModule,
  MediaKitModuleDeps,
  MediaKitOk,
  MediaKitResult,
  SaveMediaKitResult,
  SyncYouTubeResult,
  YouTubeStatsSource,
  YouTubeSyncResult,
} from "@/modules/media-kit/media-kit-module";
export type {
  SyncYouTubeInput,
  UpdateMediaKitInput,
} from "@/modules/media-kit/schemas";

/** Default production Media Kit module: SQLite plus the live YouTube adapter (mock fallback without a key). */
export const mediaKitModule = createMediaKitModule({
  db,
  youtubeStats: (params) => fetchYouTubeChannelStats(params),
});
