import type { InputHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, Check, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type AuthFieldProps = {
  id: string;
  name?: string;
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder: string;
  icon: LucideIcon;
  error?: string;
  helper?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode'];
  autoCapitalize?: string;
  maxLength?: number;
  spellCheck?: boolean;
};

/** 登录 / 注册表单输入框：常驻标签 + 图标 + 错误提示 */
export function AuthField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  icon: Icon,
  error,
  helper,
  trailing,
  disabled,
  autoComplete,
  inputMode,
  autoCapitalize,
  maxLength,
  spellCheck,
}: AuthFieldProps) {
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-foreground/80">
        {label}
      </label>
      <div className="group relative">
        <Icon
          className={cn(
            'pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 transition-colors',
            error ? 'text-destructive' : 'text-foreground/45 group-focus-within:text-primary',
          )}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <input
          id={id}
          name={name ?? id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          required
          aria-required="true"
          disabled={disabled}
          autoComplete={autoComplete}
          inputMode={inputMode}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          spellCheck={spellCheck}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-[52px] w-full rounded-[14px] border bg-card/90 pr-12 pl-11 text-[15px] text-ink shadow-field transition-[border-color,box-shadow,background-color] duration-200 outline-none placeholder:text-placeholder focus:bg-card focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60',
            error
              ? 'border-destructive/70 focus:border-destructive focus:ring-destructive/12'
              : 'border-field hover:border-primary/45 focus:border-primary focus:ring-primary/12',
          )}
        />
        {trailing}
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <div id={`${id}-helper`} className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {helper}
        </div>
      ) : null}
    </div>
  );
}

type AuthCheckboxProps = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  error?: string;
  children: ReactNode;
  afterLabel?: ReactNode;
};

/** 自定义勾选框，保留原生 checkbox 的键盘与读屏语义 */
export function AuthCheckbox({
  id,
  checked,
  onChange,
  disabled,
  error,
  children,
  afterLabel,
}: AuthCheckboxProps) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <label
          htmlFor={id}
          className={cn(
            'group inline-flex items-center gap-2.5 text-[13px] text-foreground/80 select-none',
            disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
          )}
        >
          <input
            id={id}
            type="checkbox"
            className="peer sr-only"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <span
            className={cn(
              'flex size-[18px] shrink-0 items-center justify-center rounded-[6px] border transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/50 peer-focus-visible:ring-offset-2',
              checked
                ? 'border-primary bg-primary text-white'
                : 'border-field bg-card group-hover:border-primary/60',
              error && !checked ? 'border-destructive' : '',
            )}
            aria-hidden="true"
          >
            <Check
              className={cn('size-3 transition-opacity duration-150', checked ? 'opacity-100' : 'opacity-0')}
              strokeWidth={3}
            />
          </span>
          <span>{children}</span>
        </label>
        {afterLabel}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
