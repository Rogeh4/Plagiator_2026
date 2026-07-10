export default function PlaceholderBlock({ title, note }) {
  return (
    <div className="border border-slate-700 bg-slate-800 px-4 py-4">
      <div className="text-sm font-medium text-slate-200">{title}</div>
      {note ? <div className="mt-2 text-sm text-slate-500">{note}</div> : null}
    </div>
  );
}