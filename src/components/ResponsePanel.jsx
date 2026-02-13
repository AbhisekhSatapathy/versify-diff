export default function ResponsePanel({ title, url, meta, highlightColor }) {
    const statusClass = meta.ok ? 'text-green-600' : 'text-red-600';
    const bgClass = `bg-${highlightColor}-50`;
    const borderClass = `border-${highlightColor}-400`;
    const titleClass = `text-${highlightColor}-700`;

    // Parse query params from URL
    const query = (() => {
        try {
            const parts = url.split('?');
            if (parts.length < 2) return {};
            const params = {};
            new URLSearchParams(parts[1]).forEach((v, k) => { params[k] = v; });
            return params;
        } catch { return {}; }
    })();

    return (
        <div className={`${bgClass} border-l-4 ${borderClass} p-3 rounded text-sm`}>
            <div className={`font-semibold ${titleClass} mb-1 flex justify-between`}>
                <span>{title}</span>
                <span className={statusClass}>
                    {meta.ok ? '✓' : '✗'} {meta.status} {meta.statusText}
                </span>
            </div>
            <div className="text-xs space-y-2">
                <div className="mb-1">
                    🔗 <a href={url} className="text-blue-600 underline break-all" target="_blank" rel="noreferrer">{url}</a>
                </div>
                {Object.keys(query).length > 0 && (
                    <div>
                        ❓ Query:
                        <pre className="bg-white p-1 rounded border text-xs overflow-x-auto">
                            {JSON.stringify(query, null, 2)}
                        </pre>
                    </div>
                )}
                {meta.headers && Object.keys(meta.headers).length > 0 && (
                    <div>
                        📄 Headers:
                        <pre className="bg-white p-1 rounded border text-xs overflow-x-auto">
                            {JSON.stringify(meta.headers, null, 2)}
                        </pre>
                    </div>
                )}
                {meta.error && (
                    <div className="text-red-600">⚠️ Error: {meta.error}</div>
                )}
            </div>
        </div>
    );
}
