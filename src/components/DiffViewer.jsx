import { useState, useEffect, useRef, memo } from 'react';
import { DiffEditor } from '@monaco-editor/react';

function sortKeysDeep(obj) {
    if (Array.isArray(obj)) {
        const sorted = obj.map(sortKeysDeep);
        if (sorted.every(item => typeof item === 'string')) return sorted.slice().sort();
        if (sorted.every(item => typeof item === 'object' && item !== null && !Array.isArray(item))) {
            return sorted.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
        }
        return sorted;
    }
    if (obj !== null && typeof obj === 'object') {
        return Object.keys(obj).sort().reduce((acc, key) => {
            acc[key] = sortKeysDeep(obj[key]);
            return acc;
        }, {});
    }
    return obj;
}

function formatValue(value, language, shouldSort) {
    if (language !== 'json') {
        return typeof value === 'string' ? value : String(value ?? '');
    }
    let parsed = value;
    if (typeof value === 'string') {
        try { parsed = JSON.parse(value); } catch { return value; }
    }
    const result = shouldSort ? sortKeysDeep(parsed) : parsed;
    return JSON.stringify(result, null, 2);
}

function DiffViewer({
    originalValue,
    modifiedValue,
    language = 'json',
    editable = false,
    sortKeys = false,
}) {
    const [sort, setSort] = useState(sortKeys);
    const [folding, setFolding] = useState(true);
    const [editing, setEditing] = useState(editable);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const containerRef = useRef(null);
    const origEditorRef = useRef(null);
    const modEditorRef = useRef(null);

    const formattedOriginal = formatValue(originalValue, language, sort);
    const formattedModified = formatValue(modifiedValue, language, sort);

    // Scroll pass-through
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const onWheel = (e) => {
            const editors = [origEditorRef.current, modEditorRef.current].filter(Boolean);
            const canScroll = editors.some((editor) => {
                try {
                    const top = editor.getScrollTop();
                    const scrollH = editor.getScrollHeight?.() || 0;
                    const layoutInfo = editor.getLayoutInfo?.() || {};
                    const h = layoutInfo.height || 0;
                    const maxScroll = Math.max(0, scrollH - h);
                    return e.deltaY > 0 ? top < maxScroll - 1 : e.deltaY < 0 ? top > 1 : false;
                } catch { return false; }
            });

            if (!canScroll) {
                window.scrollBy({ top: e.deltaY, behavior: 'auto' });
                e.preventDefault();
            }
        };

        el.addEventListener('wheel', onWheel, { passive: false, capture: true });
        return () => el.removeEventListener('wheel', onWheel, { capture: true });
    }, []);

    const wrapperClass = isFullscreen
        ? 'fixed inset-0 z-50 bg-white flex flex-col gap-4 p-4 border rounded shadow-lg transition-all duration-200'
        : 'flex flex-col gap-4 p-2 border rounded bg-white shadow-sm';

    return (
        <div className={wrapperClass}>
            {/* Toolbar */}
            <div className="flex justify-between items-center flex-wrap gap-4">
                <h3 className="text-lg font-semibold">Diff Viewer</h3>
                <div className="flex gap-2 items-center">
                    <button
                        className="px-2 py-1 rounded bg-gray-200 hover:bg-gray-300 text-xs font-semibold border border-gray-300 cursor-pointer"
                        onClick={() => setIsFullscreen(v => !v)}
                        title={isFullscreen ? 'Exit Fullscreen' : 'Maximize'}
                    >
                        {isFullscreen ? 'Minimize' : 'Maximize'}
                    </button>
                    <div className="flex gap-6 text-sm font-medium">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={sort}
                                onChange={() => setSort(v => !v)}
                                className="accent-blue-600"
                                disabled={!sortKeys}
                            />
                            Sort JSON Keys
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={folding}
                                onChange={() => setFolding(v => !v)}
                                className="accent-blue-600"
                            />
                            Folding
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={editing}
                                onChange={() => setEditing(v => !v)}
                                className="accent-blue-600"
                            />
                            Editing
                        </label>
                    </div>
                </div>
            </div>

            {/* Labels */}
            <div className="grid grid-cols-2 text-sm font-semibold text-gray-700 px-2">
                <div className="text-left">Reference (Original)</div>
                <div className="text-left">Compare (Modified)</div>
            </div>

            {/* Monaco Diff Editor */}
            <div
                ref={containerRef}
                className={isFullscreen
                    ? 'w-full h-[90vh] border rounded overflow-hidden'
                    : 'w-full h-[80vh] border rounded overflow-hidden'
                }
            >
                <DiffEditor
                    original={formattedOriginal}
                    modified={formattedModified}
                    language={language}
                    height="100%"
                    theme="vs-light"
                    options={{
                        renderSideBySide: true,
                        originalEditable: editing,
                        readOnly: !editing,
                        automaticLayout: true,
                        minimap: { enabled: false },
                        wordWrap: 'on',
                        scrollBeyondLastLine: false,
                        ignoreTrimWhitespace: false,
                        renderIndicators: true,
                        inDiffEditor: true,
                        diffWordWrap: 'on',
                        lineNumbers: 'on',
                        folding: true,
                        showFoldingControls: 'always',
                        hideUnchangedRegions: {
                            enabled: folding,
                            revealLineCount: 40,
                            minimumLineCount: 1,
                            contextLineCount: 1,
                        },
                    }}
                    onMount={(editor) => {
                        const orig = editor.getOriginalEditor();
                        const mod = editor.getModifiedEditor();
                        origEditorRef.current = orig;
                        modEditorRef.current = mod;
                        orig.updateOptions({ wordWrap: 'on', folding: true, showFoldingControls: 'mouseover' });
                        mod.updateOptions({ wordWrap: 'on', folding: true, showFoldingControls: 'mouseover' });
                    }}
                />
            </div>
        </div>
    );
}

export default memo(DiffViewer);
