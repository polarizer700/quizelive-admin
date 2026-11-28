const tones = {
  error: "border-red-200 bg-red-50 text-red-700",
  info: "border-orange-200 bg-orange-50 text-orange-800",
} as const;

export function Notice({ tone = "error", children }: { tone?: keyof typeof tones; children: string }) {
  return <p className={`rounded-lg border px-4 py-2.5 text-sm ${tones[tone]}`}>{children}</p>;
}
