import { z } from 'zod';
import { CHARACTER_NAME_MAX, HANDLE_MAX, NOTE_MAX, RESOURCE_TYPES } from './constants.js';

/** A user-facing handle: lowercase letters, digits, underscore, hyphen. */
export const handleSchema = z
  .string()
  .min(2)
  .max(HANDLE_MAX)
  .regex(/^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/, {
    message: 'lowercase letters, digits, hyphen and underscore; must start and end alphanumeric',
  });

export const emailSchema = z.string().email().max(254);
export const passwordSchema = z.string().min(8).max(200);

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  handle: handleSchema,
  displayName: z.string().min(1).max(48).optional(),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type LoginInput = z.infer<typeof loginSchema>;

export const resourceTypeSchema = z.enum(RESOURCE_TYPES);

export const characterSchema = z.object({
  name: z.string().min(1).max(CHARACTER_NAME_MAX),
  bodyId: z.string().min(1).max(32),
  bodyColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/i, 'must be a 6-digit hex color'),
  headId: z.string().min(1).max(32),
  eyesId: z.string().min(1).max(32),
  noseId: z.string().min(1).max(32),
  mouthId: z.string().min(1).max(32),
  accessoryIds: z.array(z.string().max(32)).max(8).default([]),
});
export type CharacterInput = z.infer<typeof characterSchema>;

/** A domain string with no scheme, no trailing slash, lowercased. */
export const domainSchema = z
  .string()
  .min(3)
  .max(253)
  .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i, 'enter a bare domain like example.com')
  .transform((d) => d.toLowerCase());

export const claimSiteSchema = z.object({
  domain: domainSchema,
  siteName: z.string().min(1).max(64),
  resourceType: resourceTypeSchema,
});
export type ClaimSiteInput = z.infer<typeof claimSiteSchema>;

export const updateSiteSchema = z.object({
  siteName: z.string().min(1).max(64).optional(),
  resourceType: resourceTypeSchema.optional(),
});

export const popbySchema = z.object({
  siteKey: z.string().min(8).max(64),
  emoji: z.string().min(1).max(8),
  note: z.string().max(NOTE_MAX).optional().default(''),
});
export type PopbyInput = z.infer<typeof popbySchema>;

export type ResourceBalances = Record<(typeof RESOURCE_TYPES)[number], number>;

export interface PublicCharacter {
  name: string;
  bodyId: string;
  bodyColor: string;
  headId: string;
  eyesId: string;
  noseId: string;
  mouthId: string;
  accessoryIds: string[];
}

export interface PublicUser {
  id: string;
  handle: string;
  displayName: string;
  character: PublicCharacter | null;
  balances?: ResourceBalances;
}

export interface PublicSite {
  id: string;
  domain: string;
  siteName: string;
  resourceType: (typeof RESOURCE_TYPES)[number];
  verified: boolean;
  ownerHandle: string;
}

export interface PublicVisit {
  id: string;
  emoji: string;
  note: string;
  createdAt: number;
  visitor: {
    handle: string;
    displayName: string;
    character: PublicCharacter | null;
  };
}
