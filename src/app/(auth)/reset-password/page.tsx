import type { Metadata } from "next";
import { AuthCard } from "@/shared/layout/auth-shell/auth-shell";
import { ResetPasswordForm } from "@/features/auth/reset-password-form/reset-password-form";

export const metadata: Metadata = { title: "New password" };
export default function ResetPage() { return <AuthCard><ResetPasswordForm/></AuthCard>; }
