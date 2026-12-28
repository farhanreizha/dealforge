import { z } from "zod";

export const updateMediaKitSchema = z.object({
  niche: z.string().trim().min(2, "Niche must be at least 2 characters").max(100),
  bio: z.string().trim().max(1000).optional(),
  youtubeHandle: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      if (!val) return null;
      return val.startsWith("@") ? val : `@${val}`;
    }),
  youtubeChannelId: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      return val ? val : null;
    }),
  subscriberCount: z.coerce.number().int().min(0).max(500_000_000).optional(),
  avgViews: z.coerce.number().int().min(0).max(500_000_000).optional(),
  engagementRate: z.coerce.number().min(0).max(100).optional(),
  rateCard: z
    .record(z.string(), z.coerce.number().int().min(0))
    .optional(),
});

export const syncYouTubeSchema = z.object({
  youtubeHandle: z.string().trim().max(100).optional(),
  youtubeChannelId: z.string().trim().max(100).optional(),
});

export type UpdateMediaKitInput = z.infer<typeof updateMediaKitSchema>;
export type SyncYouTubeInput = z.infer<typeof syncYouTubeSchema>;
