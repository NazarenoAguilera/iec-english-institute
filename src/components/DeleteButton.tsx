"use client";

export function DeleteButton({
  action,
  confirmMessage,
  label = "Eliminar",
  className = "text-xs font-medium text-red-500 hover:text-red-700 hover:underline",
}: {
  action: () => Promise<void> | void;
  confirmMessage: string;
  label?: string;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) {
          e.preventDefault();
        }
      }}
    >
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
