function AdminTable({ caption, columns = [], children }) {
  return (
    <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/70 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-velvet-line/12 bg-velvet-surface/80">
              {columns.map((col) => (
                <th
                  key={col}
                  scope="col"
                  className="px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-velvet-subtle whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-velvet-line/10">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminTable;
