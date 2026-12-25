import { cx } from "@/lib/client/cx";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block size-9 shrink-0 bg-current text-strong mask-[url(/images/logo-ngebisnisyuk.svg)] mask-contain mask-center mask-no-repeat forced-colors:forced-color-adjust-none forced-colors:text-[LinkText]",
        className,
      )}
    />
  );
}
