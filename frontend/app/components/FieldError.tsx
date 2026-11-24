type FieldErrorProps = {
  id: string;
  message?: string | null;
  className?: string;
};

export function getFieldErrorProps(id: string, message?: string | null) {
  return message ? { "aria-invalid": true, "aria-describedby": id } : {};
}

export function FieldError({ id, message, className = "mt-1 text-sm text-red-600" }: FieldErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className={className}>
      {message}
    </p>
  );
}
