'use client';

import React, { useEffect } from 'react';

export function MuiLinearProgress() {
  return <div className="mui-linear-bar" role="progressbar" aria-label="Cargando" />;
}

export function MuiBackdrop({ open }: { open: boolean }) {
  if (!open) {
    return null;
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" />
    </div>
  );
}

interface MuiButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'contained' | 'text' | 'outlined';
  color?: 'primary' | 'secondary' | 'navy';
  size?: 'small' | 'medium' | 'large';
  startIcon?: React.ReactNode;
}

export function MuiButton({
  variant = 'contained',
  color = 'primary',
  size = 'medium',
  startIcon,
  className = '',
  children,
  disabled,
  ...props
}: MuiButtonProps) {
  const sizeClasses =
    size === 'large'
      ? 'px-5 py-2.5 text-sm'
      : size === 'small'
        ? 'px-2.5 py-1 text-xs'
        : 'px-4 py-2 text-sm';

  let variantClasses = '';
  if (variant === 'contained') {
    if (color === 'secondary') {
      variantClasses = 'bg-[#f50057] text-white hover:bg-[#c51162] shadow';
    } else if (color === 'navy') {
      variantClasses = 'bg-[#0f2174] text-white hover:bg-[#193099] shadow';
    } else {
      variantClasses = 'bg-[#3f51b5] text-white hover:bg-[#303f9f] shadow';
    }
  } else if (variant === 'outlined') {
    variantClasses =
      color === 'secondary'
        ? 'border border-[#f50057] text-[#f50057] hover:bg-[#f50057]/10'
        : 'border border-[#3f51b5] text-[#3f51b5] hover:bg-[#3f51b5]/10';
  } else {
    variantClasses =
      color === 'secondary'
        ? 'text-[#f50057] hover:bg-[#f50057]/10'
        : 'text-[#3f51b5] hover:bg-[#3f51b5]/10';
  }

  return (
    <button
      type={props.type ?? 'button'}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded font-medium uppercase tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {startIcon}
      {children}
    </button>
  );
}

interface MuiTextFieldProps {
  id?: string;
  name?: string;
  label: string;
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  type?: string;
  disabled?: boolean;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  startAdornment?: string;
  min?: string | number;
  className?: string;
}

export function MuiTextField({
  id,
  name,
  label,
  value,
  onChange,
  type = 'text',
  disabled = false,
  placeholder,
  multiline = false,
  rows = 3,
  startAdornment,
  min,
  className = '',
}: MuiTextFieldProps) {
  const stringVal = value === null || value === undefined ? '' : String(value);

  return (
    <div className={`relative w-full ${className}`}>
      <label
        htmlFor={id ?? name}
        className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-white px-1 text-xs text-black/60"
      >
        {label}
      </label>
      <div
        className={`flex w-full items-center rounded border border-black/25 bg-white transition-colors focus-within:border-[#3f51b5] focus-within:ring-1 focus-within:ring-[#3f51b5] ${
          disabled ? 'bg-black/[0.03] text-black/45' : ''
        }`}
      >
        {startAdornment && (
          <span className="select-none pl-3 text-sm text-black/55">{startAdornment}</span>
        )}
        {multiline ? (
          <textarea
            id={id ?? name}
            name={name}
            rows={rows}
            value={stringVal}
            disabled={disabled}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="w-full resize-y bg-transparent px-3 py-2.5 text-sm text-black/85 outline-none disabled:cursor-not-allowed"
          />
        ) : (
          <input
            id={id ?? name}
            name={name}
            type={type}
            min={min}
            value={stringVal}
            disabled={disabled}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-transparent px-3 py-2.5 text-sm text-black/85 outline-none disabled:cursor-not-allowed"
          />
        )}
      </div>
    </div>
  );
}

interface MuiSelectOption {
  value: string | number;
  label: string;
}

export function MuiSelect({
  id,
  name,
  label,
  value,
  options,
  onChange,
  disabled = false,
  className = '',
}: {
  id?: string;
  name?: string;
  label: string;
  value: string | number;
  options: MuiSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative w-full ${className}`}>
      <label
        htmlFor={id ?? name}
        className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-white px-1 text-xs text-black/60"
      >
        {label}
      </label>
      <select
        id={id ?? name}
        name={name}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-black/25 bg-white px-3 py-2.5 text-sm text-black/85 outline-none transition-colors focus:border-[#3f51b5] focus:ring-1 focus:ring-[#3f51b5] disabled:cursor-not-allowed disabled:bg-black/[0.03]"
      >
        {options.map((opt) => (
          <option key={String(opt.value)} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function MuiSwitch({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <label className="inline-flex cursor-pointer flex-col items-start gap-1">
      {label && <span className="text-xs text-black/60">{label}</span>}
      <span className="relative inline-flex items-center">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-4 w-9 rounded-full bg-black/30 transition-colors peer-checked:bg-[#3f51b5]/50 peer-disabled:opacity-50" />
        <span className="absolute -left-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-transform peer-checked:translate-x-4 peer-checked:bg-[#3f51b5]" />
      </span>
    </label>
  );
}

export function MuiDialog({
  open,
  title,
  onClose,
  maxWidth = 'md',
  children,
  actions,
}: {
  open: boolean;
  title: React.ReactNode;
  onClose: () => void;
  maxWidth?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const widthClass =
    maxWidth === 'sm' ? 'max-w-md' : maxWidth === 'lg' ? 'max-w-5xl' : 'max-w-3xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className={`mui-dialog-shadow flex max-h-[90vh] w-full flex-col rounded bg-white ${widthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-black/10 px-6 py-4 text-lg font-medium text-black/85">
          {title}
        </div>
        <div className="overflow-y-auto px-6 py-4">{children}</div>
        {actions && (
          <div className="flex items-center justify-end gap-2 border-t border-black/10 px-6 py-3">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title = 'Atención',
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title?: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <MuiDialog
      open={open}
      title={title}
      onClose={onCancel}
      maxWidth="sm"
      actions={
        <>
          <MuiButton variant="text" color="primary" onClick={onCancel}>
            No
          </MuiButton>
          <MuiButton variant="text" color="primary" onClick={onConfirm}>
            Sí
          </MuiButton>
        </>
      }
    >
      <p className="text-sm text-black/70">{message}</p>
    </MuiDialog>
  );
}

export function MuiSnackbar({
  open,
  message,
  severity = 'success',
  onClose,
}: {
  open: boolean;
  message: string;
  severity?: 'success' | 'error' | 'info';
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = setTimeout(onClose, 2500);
    return () => clearTimeout(timer);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const bgClass =
    severity === 'error'
      ? 'bg-[#d32f2f]'
      : severity === 'info'
        ? 'bg-[#1976d2]'
        : 'bg-[#43a047]';

  return (
    <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
      <div
        className={`flex items-center gap-3 rounded px-4 py-3 text-sm font-medium text-white shadow-lg ${bgClass}`}
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onClose}
          className="ml-2 cursor-pointer text-white/85 hover:text-white"
          aria-label="Cerrar"
        >
          <i className="material-icons !text-base">close</i>
        </button>
      </div>
    </div>
  );
}

export function MuiPagination({
  page,
  total,
  limit,
  onChange,
}: {
  page: number; // 1-based display page
  total: number;
  limit: number;
  onChange: (newPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/10 px-4 py-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-black/75 hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-35"
          aria-label="Página anterior"
        >
          <i className="material-icons !text-lg">chevron_left</i>
        </button>

        {start > 1 && (
          <>
            <button
              type="button"
              onClick={() => onChange(1)}
              className="h-8 min-w-8 cursor-pointer rounded-full px-2 text-sm text-black/80 hover:bg-black/10"
            >
              1
            </button>
            {start > 2 && <span className="px-1 text-black/50">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`h-8 min-w-8 cursor-pointer rounded-full px-2 text-sm transition-colors ${
              p === page
                ? 'bg-black/15 font-medium text-black'
                : 'text-black/80 hover:bg-black/10'
            }`}
          >
            {p}
          </button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-black/50">…</span>}
            <button
              type="button"
              onClick={() => onChange(totalPages)}
              className="h-8 min-w-8 cursor-pointer rounded-full px-2 text-sm text-black/80 hover:bg-black/10"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-black/75 hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-35"
          aria-label="Página siguiente"
        >
          <i className="material-icons !text-lg">chevron_right</i>
        </button>
      </div>

      <span className="text-sm text-black/75">Total: {total}</span>
    </div>
  );
}
