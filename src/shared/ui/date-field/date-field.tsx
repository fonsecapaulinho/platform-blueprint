"use client";

import { parseDate, type CalendarDate } from "@internationalized/date";
import { useRef, useState } from "react";
import { Button, Calendar, CalendarCell, CalendarGrid, CalendarHeading, Dialog, DialogTrigger, I18nProvider, Popover } from "react-aria-components";
import { Icon } from "../icon/icon";
import styles from "../ui.module.css";
import picker from "../pickers.module.css";

type DateFieldProps = {
  id: string;
  name: string;
  label: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  autoComplete?: string;
  lang?: string;
  error?: string;
};

function calendarDate(value: string | undefined): CalendarDate | undefined {
  return value ? parseDate(value) : undefined;
}

export function DateField({ id, name, label, value, defaultValue = "", onChange, min, max, required, autoComplete, lang, error }: DateFieldProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dialog = ref.current?.closest("dialog") ?? undefined;
  const current = value ?? uncontrolledValue;
  const unsupportedYear = Boolean(current && !/^\d{4}-\d{2}-\d{2}$/.test(current));
  const description = [error && `${id}-error`, unsupportedYear && `${id}-calendar-hint`].filter(Boolean).join(" ") || undefined;
  const update = (next: string) => {
    setUncontrolledValue(next);
    onChange?.(next);
  };

  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <div ref={ref} className={picker.dateWrap}>
      <input id={id} name={name} type="date" className={`${styles.input} ${picker.dateInput}`}
        value={current} onChange={event => update(event.target.value)} min={min} max={max} required={required}
        autoComplete={autoComplete} lang={lang} aria-invalid={error ? true : undefined}
        aria-describedby={description}/>
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <Button className={picker.calendarButton} aria-label={`Choose ${label.toLowerCase()}`} isDisabled={unsupportedYear}
          aria-describedby={unsupportedYear ? `${id}-calendar-hint` : undefined}>
          <Icon name="calendar"/>
        </Button>
        <Popover className={picker.calendarPopover} placement="bottom end"
          UNSTABLE_portalContainer={dialog}>
          <I18nProvider locale={lang ?? "en-US"}>
          <Dialog className={picker.calendarDialog} aria-label={`Choose ${label.toLowerCase()}`}>
            <Calendar aria-label={label} className={picker.calendar} value={unsupportedYear ? null : calendarDate(current) ?? null}
              minValue={calendarDate(min)} maxValue={calendarDate(max)}
              onChange={date => { update(date.toString()); setOpen(false); }}>
              <header className={picker.calendarHeader}>
                <Button slot="previous" className={picker.calendarNav} aria-label="Previous month">‹</Button>
                <CalendarHeading className={picker.calendarHeading}/>
                <Button slot="next" className={picker.calendarNav} aria-label="Next month">›</Button>
              </header>
              <CalendarGrid className={picker.calendarGrid}>
                {date => <CalendarCell date={date} className={picker.calendarCell}/>}
              </CalendarGrid>
            </Calendar>
          </Dialog>
          </I18nProvider>
        </Popover>
      </DialogTrigger>
    </div>
    {unsupportedYear && <p id={`${id}-calendar-hint`} className={styles.hint}>The calendar supports years from 0001 to 9999.</p>}
    {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
  </div>;
}
