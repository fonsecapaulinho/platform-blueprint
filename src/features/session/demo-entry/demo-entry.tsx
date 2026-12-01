import { startDemoSession } from "../actions";
import { demoEntryMessages } from "./demo-entry.translations";
import { Button } from "@/shared/ui/button/button";
import { AuthCard, FormHeader } from "@/shared/layout/auth-shell/auth-shell";
import styles from "@/shared/layout/auth.module.css";

/**
 * Lets the demonstration be walked through before Google OAuth is configured.
 * Writes the simulated session and nothing else — see the notice in
 * demo-session.ts.
 */
export function DemoEntry() {
  const messages = demoEntryMessages["en-US"];
  return (
    <AuthCard>
      <FormHeader title={messages.title} description={messages.description}/>
      <form action={startDemoSession} className={styles.form}>
        <Button type="submit" name="role" value="student">
          {messages.student}
        </Button>
        <Button type="submit" name="role" value="teacher" variant="secondary">
          {messages.teacher}
        </Button>
      </form>
    </AuthCard>
  );
}
