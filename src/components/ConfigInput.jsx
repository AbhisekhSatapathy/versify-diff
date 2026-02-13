import { useState, useEffect } from 'react';
import { useConfig } from '../context/ConfigContext';

export default function ConfigInput() {
    const { setConfig } = useConfig();
    const [text, setText] = useState('');
    const [error, setError] = useState(null);
    const [restored, setRestored] = useState(false);

    // Restore from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem('versify-diff-config');
        if (saved) {
            try {
                JSON.parse(saved); // validate
                setText(saved);
                setRestored(true);
            } catch (e) {
                console.error('Error parsing saved config:', e);
                localStorage.removeItem('versify-diff-config');
            }
        }
    }, []);

    const loadConfig = () => {
        try {
            const parsed = JSON.parse(text);
            setConfig(parsed);
            setError(null);
            localStorage.setItem('versify-diff-config', text);
        } catch (e) {
            setError('Invalid JSON');
            console.error('JSON parsing error:', e.message);
        }
    };

    return (
        <div className="space-y-4 py-2">
            <textarea
                id="config-input"
                className="w-full h-60 font-mono text-sm border rounded p-3 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Paste your config JSON here..."
                value={text}
                onChange={(e) => {
                    setText(e.target.value);
                    if (restored) setRestored(false);
                }}
            />
            {restored && (
                <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded border border-green-200">
                    <span className="text-green-500" title="Config restored from previous session">✓</span>
                    Config restored from previous session
                </div>
            )}
            <button
                onClick={loadConfig}
                className="px-4 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 transition-colors cursor-pointer"
            >
                Load Config
            </button>
            {error && (
                <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded border border-red-200">
                    <span>⚠️</span>
                    <div>
                        <strong>Config Error:</strong> {error}
                    </div>
                </div>
            )}
        </div>
    );
}
