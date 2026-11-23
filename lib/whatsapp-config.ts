import { z } from "zod";

// This is the entire machine contract. Provider credentials never belong here.
export const whatsappConfigSchema = z.object({
  enabled: z.boolean(),
  greeting: z.string().trim().min(1).max(1000),
  handoffMessage: z.string().trim().min(1).max(1000),
  businessHours: z.string().trim().max(500),
}).strict();
export type WhatsAppConfig = z.infer<typeof whatsappConfigSchema>;
