const MAX = 200;

function Lines({ text, kind, sign }) {
  if (!text) return null;
  const lines = text.split("\n");
  const shown = lines.slice(0, MAX);
  return (
    <>
      {shown.map((l, i) => (
        <div key={i} className={`dl ${kind}`}>
          <span className="sign">{sign}</span>
          {l || " "}
        </div>
      ))}
      {lines.length > MAX && <div className="dl more">… {lines.length - MAX} more lines</div>}
    </>
  );
}

export default function DiffView({ oldText = "", newText = "" }) {
  return (
    <div className="diff">
      <Lines text={oldText} kind="del" sign="-" />
      <Lines text={newText} kind="add" sign="+" />
    </div>
  );
}
