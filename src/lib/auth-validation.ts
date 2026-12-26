import { z } from "zod";
export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  password: z.string().min(1, "Enter your password.").max(128),
});
export const signupSchema = loginSchema.extend({
  name: z.string().trim().min(1, "Enter your full name.").max(100, "Use 100 characters or fewer."),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(128),
});
export const profileNameSchema = z.object({
  name: z.string().trim().min(1, "Enter your full name.").max(100),
});
export function authErrorMessage(
  code: string | undefined,
  fallback = "Something went wrong. Please try again.",
) {
  if (code === "invalid_credentials") return "Incorrect email or password. Please try again.";
  if (code === "email_not_confirmed")
    return "Please confirm your email before logging in. Check your inbox for the confirmation link.";
  if (code === "user_already_exists" || code === "email_exists")
    return "An account with this email already exists. Please log in.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit")
    return "Too many attempts. Please wait a little before trying again.";
  if (code === "weak_password")
    return "Please choose a stronger password with at least 8 characters.";
  return fallback;
}
