type Node = { label: string; name?: string };

// Members are solid and connected; missing roles are dashed pieces
export function TeamCircle({ project, members, missing }: { project: string; members: Node[]; missing: string[] }) {
  const nodes: Node[] = [...members, ...missing.map((label) => ({ label }))];
  return (
    <svg viewBox="-270 -230 540 460" role="img" aria-label={`${project}: ${members.length} joined, ${missing.length} roles missing`} className="mx-auto w-full max-w-xl">
      <circle r="165" fill="none" stroke="#5CC8A1" strokeOpacity=".35" strokeDasharray="4 8" />
      {nodes.map((node, i) => {
        const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * 175;
        const y = Math.sin(angle) * 175;
        const joined = !!node.name;
        return (
          <g key={`${node.label}-${i}`} className="animate-rise">
            {joined && <line x2={x} y2={y} stroke="#5CC8A1" strokeWidth="6" />}
            <g transform={`translate(${x} ${y})`}>
              <rect x="-80" y="-28" width="160" height="56" rx="28" fill={joined ? "#0F4C45" : "#F7F8F4"} stroke="#0F4C45" strokeWidth="2" strokeDasharray={joined ? undefined : "6 5"} />
              <text textAnchor="middle" y={joined ? -3 : 5} fontSize="13" fontWeight="700" fill={joined ? "#F7F8F4" : "#0F4C45"}>{(node.name ?? node.label).slice(0, 20)}</text>
              {joined && <text textAnchor="middle" y="15" fontSize="11" fill="#C7F464">{node.label.slice(0, 24)}</text>}
            </g>
          </g>
        );
      })}
      <circle r="78" fill="#C7F464" />
      <text textAnchor="middle" y="6" fontSize="18" fontWeight="800" fill="#14231F">{(project || "Your project").slice(0, 16)}</text>
    </svg>
  );
}
