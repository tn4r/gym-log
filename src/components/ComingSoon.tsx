export function ComingSoon({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="px-5 pt-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-muted">Arrives in Phase {phase}.</p>
    </div>
  );
}
