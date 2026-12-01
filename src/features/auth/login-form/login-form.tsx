"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import { Button } from "@/shared/ui/button/button";
import { GoogleIcon } from "@/shared/brand/google-icon/google-icon";
import { TextField } from "@/shared/ui/text-field/text-field";
import { PasswordField } from "@/shared/ui/password-field/password-field";
import { Feedback } from "@/shared/ui/feedback/feedback";
import { Icon } from "@/shared/ui/icon/icon";
import { AuthCard, FormHeader } from "@/shared/layout/auth-shell/auth-shell";
import { useLocale } from "@/shared/layout/locale-provider/locale-provider";
import { mockAuthService } from "../mock-auth-service";
import { loginMessages } from "./login-form.translations";
import { emailError } from "../validation";
import styles from "@/shared/layout/auth.module.css";
import { signInWithGoogle } from "@/features/auth/actions";
import { startDemoSession } from "@/features/session/actions";

type LoginProps = { enableFlip?: boolean; googleError?: "not-configured" | "failed" };
type LoginRole = "student" | "teacher";

export function LoginForm({ googleError, enableFlip = false }: LoginProps) {
  const [role, setRole] = useState<LoginRole>("student");
  return <AuthCard enableFlip={enableFlip} flipped={role === "teacher"}
    back={<LoginFace role="teacher" onRoleChange={setRole} googleError={googleError}/>}>
    <LoginFace role="student" onRoleChange={setRole} googleError={googleError}/>
  </AuthCard>;
}

function LoginFace({ googleError, role, onRoleChange }: LoginProps & { role: LoginRole; onRoleChange: (role: LoginRole) => void }) {
  const { locale } = useLocale();
  const messages = loginMessages[locale];
  const lock = useRef(false);

  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState("");
  useEffect(() => { document.title = `${messages.documentTitle} | BLUEPRINT`; }, [messages.documentTitle]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    const nextErrors = {
      email: emailError(email, { required: messages.emailRequired, invalid: messages.invalidEmail }),
      password: password ? undefined : messages.passwordRequired,
    };
    setErrors(nextErrors); setFailure("");
    if (nextErrors.email || nextErrors.password) {
      (form.elements.namedItem(nextErrors.email ? "email" : "password") as HTMLInputElement)?.focus();
      return;
    }
    lock.current = true; setPending(true);
    try {
      const result = await mockAuthService.signIn({ email, password, role });
      if (!result.ok) { setFailure(messages.loginFailed); return; }
      const session = new FormData();
      session.set("role", role);
      await startDemoSession(session);
    } catch (error) { unstable_rethrow(error); setFailure(messages.requestFailed); }
    finally { lock.current = false; setPending(false); }
  }

  return <>
    <FormHeader title={messages.title} description={messages.description}/>
    {googleError && <Feedback tone="error">{googleError === "not-configured" ? messages.googleNotConfigured : messages.googleFailed}</Feedback>}
    <form action={signInWithGoogle} className={styles.oauthForm}>
      <input type="hidden" name="flow" value="sign-in"/>
      <input type="hidden" name="role" value={role}/>
      <Button type="submit" variant="secondary" className={styles.googleButton}>
        <GoogleIcon/>{messages.google}
      </Button>
    </form>
    <div className={styles.divider}><span>{messages.divider}</span></div>
    <form onSubmit={submit} className={styles.form} noValidate aria-label={`${messages.formLabel} (${messages[role]})`}>
      <div>
        <span className={styles.roleLabel} id={`${role}-role-label`}>{messages.roleLabel}</span>
        <div className={styles.rolePicker} role="group" aria-labelledby={`${role}-role-label`}>
          <button type="button" onClick={() => { onRoleChange("student"); setFailure(""); setErrors({}); }} aria-pressed={role === "student"}>{messages.student}</button>
          <button type="button" onClick={() => { onRoleChange("teacher"); setFailure(""); setErrors({}); }} aria-pressed={role === "teacher"}>{messages.teacher}</button>
        </div>
      </div>
      <TextField id={`${role}-email`} name="email" label={messages.email} type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={254} placeholder={messages.emailPlaceholder} required error={errors.email}/>
      <PasswordField id={`${role}-password`} name="password" label={messages.password} autoComplete="current-password" placeholder={messages.passwordPlaceholder} maxLength={128} required error={errors.password}/>
      <div className={styles.forgot}><Link prefetch={false} href="/forgot-password">{messages.forgotPassword}</Link></div>
      {failure && <Feedback tone="error">{failure}</Feedback>}
      <Button type="submit" pending={pending}>{pending ? messages.pending : messages.submit}{!pending && <Icon name="arrow"/>}</Button>
      <span role="status" className={styles.statusText}>{pending ? messages.status : ""}</span>
    </form>
    <p className={styles.signupPrompt}>{messages.signupPrompt} <Link prefetch={false} href="/sign-up">{messages.signupLink}</Link></p>
  </>;
}
