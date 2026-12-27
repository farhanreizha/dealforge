import { z } from "zod";
import { CAMPAIGN_STATUSES } from "@/server/db/schema";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const baseCampaignFields = {
  brandName: z.string().trim().min(2, "Brand name must be at least 2 characters").max(120),
  title: z.string().trim().min(4, "Campaign title must be at least 4 characters").max(160),
  category: z.string().trim().min(2, "Category is required").max(80),
  brief: z.string().trim().min(15, "Campaign brief must be at least 15 characters").max(3000),
  totalBudget: z.coerce
    .number()
    .int("Budget must be a whole number")
    .min(1_000_000, "Minimum campaign budget is Rp1,000,000"),
  startDate: z.string().regex(isoDateRegex, "Start date must use YYYY-MM-DD format"),
  endDate: z.string().regex(isoDateRegex, "End date must use YYYY-MM-DD format"),
};

export const createCampaignSchema = z
  .object(baseCampaignFields)
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const updateCampaignSchema = z
  .object({
    brandName: baseCampaignFields.brandName.optional(),
    title: baseCampaignFields.title.optional(),
    category: baseCampaignFields.category.optional(),
    brief: baseCampaignFields.brief.optional(),
    totalBudget: baseCampaignFields.totalBudget.optional(),
    startDate: baseCampaignFields.startDate.optional(),
    endDate: baseCampaignFields.endDate.optional(),
    status: z.enum(CAMPAIGN_STATUSES).optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    {
      message: "End date must be on or after start date",
      path: ["endDate"],
    }
  );

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
