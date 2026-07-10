export default function WorkspacePanel({ title, description, children }) {
  return (
    <section className="border border-slate-700 bg-slate-900">
      <div className="border-b border-slate-700 px-5 py-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-300">
          {title}
        </h2>
        {description ? <p className="mt-2 text-sm text-slate-500">{description}</p> : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}