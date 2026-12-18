function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
export default function FrameInspector({ frames, step, jump }) {
  const { values, depth } = frames[step];
  const previous = frames[step - 1]?.values || {};
  const indices = Object.entries(values).filter(
    ([key, n]) =>
      /^(i|j|k|l|r|lo|hi|left|right|low|high|mid|start|end|head|tail|slow|fast|index|ptr)$/i.test(key) &&
      Number.isInteger(parse(n)),
  );
  const stack = [];
  if (depth)
    for (let i = 0; i <= step; i++) {
      const level = frames[i].depth;
      if (level) {
        stack.length = level;
        stack[level - 1] = i;
      }
    }
  return (
    <div className="space-y-2">
      {depth > 0 && (
        <div className="lab-actions">
          <span className="muted">Call depth {depth}</span>
          {stack.map((index, i) => (
            <button key={i} onClick={() => jump(index)} disabled={index === step}>
              #{i + 1} · line {frames[index].line}
            </button>
          ))}
        </div>
      )}
      {Object.entries(values).map(([key, raw]) => {
        const value = parse(raw);
        if (!value || typeof value !== 'object') return null;
        const before = parse(previous[key]);
        return (
          <div className="lab-feedback" key={key}>
            <strong>{key}</strong> · {Array.isArray(value) ? 'array' : 'object'}
            <div className="flex gap-1 overflow-auto py-2">
              {Object.entries(value).map(([position, item]) => {
                const changed =
                  before !== undefined && JSON.stringify(before?.[position]) !== JSON.stringify(item);
                const pointers = Object.entries(values).filter(([, v]) => v === key + '[' + position + ']');
                const marks = Array.isArray(value)
                  ? [...pointers, ...indices.filter(([, n]) => n === position)].map(([name]) => name)
                  : [];
                return (
                  <div
                    key={position}
                    className={
                      'shrink-0 rounded-lg border p-2 text-center ' +
                      (changed ? 'border-amber-300' : 'border-violet-400/40')
                    }
                  >
                    <small>
                      {position}
                      {changed ? ' · changed' : ''}
                    </small>
                    <pre className="max-w-52 whitespace-pre-wrap break-all">{JSON.stringify(item)}</pre>
                    {marks.length > 0 && <b className="text-cyan-200">↑ {marks.join(', ')}</b>}
                  </div>
                );
              })}
            </div>
            {indices.length > 0 && Array.isArray(value) && (
              <small>Arrows show possible indices based on variable names and values.</small>
            )}
          </div>
        );
      })}
    </div>
  );
}
