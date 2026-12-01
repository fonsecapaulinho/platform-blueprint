"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";
import styles from "../ui.module.css";
import picker from "../pickers.module.css";

export type SelectOption = { value: string; label: string; disabled?: boolean };
type SelectFieldProps = {
  id: string;
  label: string;
  options: SelectOption[];
  placeholder: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  hideLabel?: boolean;
  autoComplete?: string;
};

const EMPTY_KEY = "__blueprint_empty__";

export function SelectField({ id, label, options, placeholder, name, value, defaultValue = "", onChange,
  required, disabled, error, hideLabel, autoComplete }: SelectFieldProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const current = value ?? uncontrolledValue;
  const ref = useRef<HTMLDivElement>(null);
  const [portalContainer, setPortalContainer] = useState<Element>();
  useEffect(() => { setPortalContainer(ref.current?.closest("dialog") ?? undefined); }, []);

  return <Select ref={ref} className={hideLabel ? picker.select : `${styles.field} ${picker.select}`}
    name={name} autoComplete={autoComplete}
    selectedKey={current || null} isRequired={required} isDisabled={disabled} isInvalid={Boolean(error)}
    placeholder={placeholder} disabledKeys={options.filter(option => option.disabled).map(option => option.value)}
    onSelectionChange={key => {
      const next = key === EMPTY_KEY || key === null ? "" : String(key);
      setUncontrolledValue(next);
      onChange?.(next);
    }}>
    <Label className={hideLabel ? picker.srOnly : picker.label}>{label}</Label>
    <Button id={id} className={`${styles.input} ${picker.selectButton}`} aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}>
      <SelectValue className={picker.selectValue}/>
      <svg className={picker.chevron} width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
        <path d="m1 1 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </Button>
    {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    <Popover className={picker.selectPopover} UNSTABLE_portalContainer={portalContainer}>
      <ListBox className={picker.listbox}>
        <ListBoxItem id={EMPTY_KEY} textValue={placeholder} className={picker.option}>{placeholder}</ListBoxItem>
        {options.map(option => <ListBoxItem id={option.value} key={option.value} textValue={option.label} className={picker.option}>
          {option.label}
        </ListBoxItem>)}
      </ListBox>
    </Popover>
  </Select>;
}
