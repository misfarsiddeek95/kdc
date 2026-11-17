import { z } from 'zod';

export const TAG_PATTERN = /^[a-z0-9:-]{1,100}$/;

export const webhookSchema = z.union([
  z.object({ tags: z.array(z.string().regex(TAG_PATTERN)).min(1).max(25), mode: z.enum(['background', 'immediate']).default('immediate') }),
  z.object({ template: z.string().regex(/^[a-z0-9-]{1,64}$/), variant: z.string().regex(/^[a-z0-9-]{1,64}$/).optional(), mode: z.enum(['background', 'immediate']).default('immediate') }),
  z.object({ all: z.literal(true), mode: z.enum(['background', 'immediate']).default('immediate') }),
]);
export type WebhookBody = z.infer<typeof webhookSchema>;

export function tagsFor(body: WebhookBody): string[] {
  if ('tags' in body) return body.tags;
  if ('all' in body) return ['cms'];
  return body.variant ? [`content:${body.template}:${body.variant}`] : [`content:${body.template}`];
}
