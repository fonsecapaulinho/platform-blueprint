"use client";

import { useEffect, type RefObject } from "react";

/** After a failed submit, move focus to the first invalid field so the error is announced. */
export function useFocusFirstError(form: RefObject<HTMLElement | null>, trigger: unknown) {
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"], button[aria-describedby$="-error"]')?.focus();
  }, [form, trigger]);
}
