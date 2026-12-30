import { z } from "zod";

export const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(320, "Email address is too long.");

export const strongPasswordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(128, "Password must be under 128 characters.")
  .regex(/[a-z]/, "Include at least one lowercase letter.")
  .regex(/[A-Z]/, "Include at least one uppercase letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Display name must be at least 2 characters.")
  .max(80, "Display name must be under 80 characters.");

/**
 * `.strict()` guarantees privilege-escalation keys like `role`, `status`, or
 * `emailVerified` are rejected outright if supplied by a client.
 */
export const loginSchema = z
  .object({
    email: normalizedEmailSchema,
    password: z.string().min(1, "Enter your password.").max(128),
  })
  .strict();

export const registerSchema = z
  .object({
    name: displayNameSchema,
    email: normalizedEmailSchema,
    password: strongPasswordSchema,
  })
  .strict();

export const profileUpdateSchema = z
  .object({
    name: displayNameSchema,
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(128),
    newPassword: strongPasswordSchema,
    revokeOtherSessions: z.boolean().default(true),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: normalizedEmailSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Missing password reset token."),
    newPassword: strongPasswordSchema,
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
