import { useState } from 'react';
import DiffViewer from './DiffViewer';

export default function DiffEditors() {
    const [tabs, setTabs] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const addTab = () => {
        const newTab = {
            id: Date.now() + Math.random(),
            original: '',
            modified: '',
            language: 'json',
        };
        setTabs(prev => [...prev, newTab]);
        setActiveId(newTab.id);
    };

    const closeTab = (id) => {
        setTabs(prev => {
            const idx = prev.findIndex(t => t.id === id);
            const next = prev.filter(t => t.id !== id);
            if (id === activeId && next.length > 0) {
                const newIdx = idx > 0 ? idx - 1 : 0;
                setActiveId(next[newIdx].id);
            } else if (next.length === 0) {
                setActiveId(null);
            }
            return next;
        });
    };

    const updateTab = (id, field, value) => {
        setTabs(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));
    };

    const activeTab = tabs.find(t => t.id === activeId);

    const tabBar = (
        <div className="flex items-center border-b bg-gray-100 px-2 py-1 gap-1 overflow-x-auto">
            <button
                className="w-8 h-8 flex items-center justify-center text-xl text-blue-600 hover:bg-blue-200 rounded mr-1 cursor-pointer shrink-0"
                onClick={addTab}
                title="Add new diff viewer"
                type="button"
            >
                +
            </button>
            {tabs.map((tab, idx) => (
                <div
                    key={tab.id}
                    className={`flex items-center px-3 py-1 rounded-t cursor-pointer border-b-2 shrink-0 ${activeId === tab.id
                            ? 'bg-white border-blue-600 font-semibold'
                            : 'bg-gray-100 border-transparent hover:bg-gray-200'
                        }`}
                    onClick={() => setActiveId(tab.id)}
                    style={{ marginRight: 2 }}
                >
                    <span className="mr-2 text-sm">Diff {idx + 1}</span>
                    <button
                        className="ml-1 text-gray-400 hover:text-red-500 cursor-pointer"
                        onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
                        title="Close"
                        type="button"
                    >
                        ×
                    </button>
                </div>
            ))}
            <div className="flex-1" />
            <button
                className="ml-2 px-2 py-1 rounded bg-gray-200 hover:bg-gray-300 text-xs font-semibold border border-gray-300 cursor-pointer"
                onClick={() => setIsFullscreen(v => !v)}
                title={isFullscreen ? 'Exit Fullscreen' : 'Maximize'}
                type="button"
            >
                {isFullscreen ? 'Minimize' : 'Maximize'}
            </button>
        </div>
    );

    const editorContent = activeTab ? (
        <div className="flex flex-col gap-4 p-4">
            {/* Language selector */}
            <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">Language</label>
                <select
                    className="border rounded px-2 py-1 text-sm"
                    value={activeTab.language}
                    onChange={(e) => updateTab(activeId, 'language', e.target.value)}
                >
                    <option value="json">JSON</option>
                    <option value="text">Text</option>
                    <option value="xml">XML</option>
                </select>
            </div>

            {/* Input textareas */}
            <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                    <div className="text-sm font-semibold text-gray-700">Reference (Original)</div>
                    <textarea
                        className="w-full h-40 border rounded p-2 font-mono text-sm resize-y"
                        placeholder="Paste original content here"
                        value={activeTab.original}
                        onChange={(e) => updateTab(activeId, 'original', e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <div className="text-sm font-semibold text-gray-700">Compare (Modified)</div>
                    <textarea
                        className="w-full h-40 border rounded p-2 font-mono text-sm resize-y"
                        placeholder="Paste modified content here"
                        value={activeTab.modified}
                        onChange={(e) => updateTab(activeId, 'modified', e.target.value)}
                    />
                </div>
            </div>

            {/* Monaco Diff */}
            <DiffViewer
                originalValue={activeTab.original}
                modifiedValue={activeTab.modified}
                language={activeTab.language}
                editable={false}
                sortKeys={activeTab.language === 'json'}
            />
        </div>
    ) : (
        <div className="p-4 text-gray-500">
            Click <span className="font-bold">+</span> to add a new diff viewer.
        </div>
    );

    if (isFullscreen) {
        return (
            <div className="fixed inset-0 z-50 bg-white flex flex-col p-4 overflow-auto">
                {tabBar}
                {editorContent}
            </div>
        );
    }

    return (
        <>
            {tabBar}
            {editorContent}
        </>
    );
}
