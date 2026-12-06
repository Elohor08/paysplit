import { z } from "zod";
import { toKobo } from "./money";

// ---------- Login ----------
export const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

// ---------- Signup ----------
export const signupSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
});

const passwordRules = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/\d/, "Include a number")
  .regex(/[^A-Za-z0-9]/, "Include a special character");

export const setPasswordSchema = z
  .object({
    password: passwordRules,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

  export const profileSchema = z.object({
  country: z.string().min(1, "Select your country"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .refine((v) => {
      const digits = v.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 11;
    }, "Enter a valid phone number"),
});

export const nigeriaIdSchema = z.object({
  method: z.enum(["bvn", "nin"]),
  idNumber: z.string().regex(/^\d{11}$/, "Enter the 11-digit number"),
});

export const incomeSchema = z.object({
  employerName: z.string().trim().min(1, "Employer is required").max(120, "Too long"),
  monthlyAmount: z
    .string()
    .trim()
    .min(1, "Enter your monthly salary")
    .refine((v) => toKobo(v) > 0, "Enter a valid amount"),
  paydayDay: z.string().min(1, "Select a payday"),
});

export const walletSchema = z
  .object({
    name: z.string().trim().min(1, "Wallet name is required").max(60, "Max 60 characters"),
    categoryId: z.string().min(1, "Select a category"),
    accentColor: z.string().min(1),
    targetAmount: z.string(),
    noTarget: z.boolean(),
  })
  .refine((d) => d.noTarget || d.targetAmount.trim() === "" || toKobo(d.targetAmount) > 0, {
    message: "Enter a valid amount",
    path: ["targetAmount"],
  });

export const beneficiarySchema = z.object({
  bankCode: z.string().min(1, "Select a bank"),
  accountNumber: z.string().regex(/^\d{10}$/, "Enter the 10-digit account number"),
  categoryId: z.string().min(1, "Select a category"),
  narration: z.string().max(100, "Max 100 characters"),
});

export const ruleSchema = z
  .object({
    name: z.string().trim().min(1, "Rule name is required").max(80, "Max 80 characters"),
    priority: z.string().min(1),
    destinationType: z.enum(["wallet", "beneficiary"]),
    destinationId: z.string().min(1, "Select a destination"),
    method: z.enum(["fixed", "percentage"]),
    value: z.string().trim().min(1, "Enter a value"),
  })
  .superRefine((d, ctx) => {
    const n = Number(d.value.replace(/[₦,%\s]/g, ""));
    if (!(n > 0)) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a valid value" });
    } else if (d.method === "percentage" && n > 100) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Percentage can't exceed 100" });
    }
  });

  export const beneficiaryEditSchema = z.object({
  categoryId: z.string().min(1, "Select a category"),
  narration: z.string().max(100, "Max 100 characters"),
  paused: z.boolean(),
});

export const personalDetailsSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60, "Too long"),
  lastName: z.string().trim().min(1, "Last name is required").max(60, "Too long"),
  dialCode: z.string(),
  phone: z
    .string()
    .trim()
    .refine((v) => {
      if (!v) return true;
      const digits = v.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }, "Enter a valid phone number"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordRules,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });