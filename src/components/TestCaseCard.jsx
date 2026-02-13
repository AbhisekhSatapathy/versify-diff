import { useState, useReducer, useEffect, useRef } from 'react';
import ResponsePanel from './ResponsePanel';
import DiffViewer from './DiffViewer';

function initialState(testCase) {
    return {
        loading: false,
        reference: {
            json: null,
            meta: {
                ok: false,
                status: 0,
                statusText: 'Not run',
                headers: testCase.referenceRequest.headers || {},
            },
        },
        compare: {
            json: null,
            meta: {
                ok: false,
                status: 0,
                statusText: 'Not run',
                headers: testCase.compareRequest.headers || {},
            },
        },
    };
}

function reducer(state, action) {
    switch (action.type) {
        case 'START':
            return {
                ...state,
                loading: true,
                reference: { ...state.reference, meta: { ...state.reference.meta, ok: false, status: 0, statusText: 'Running' } },
                compare: { ...state.compare, meta: { ...state.compare.meta, ok: false, status: 0, statusText: 'Running' } },
            };
        case 'SET_REFERENCE': return { ...state, reference: action.payload };
        case 'SET_COMPARE': return { ...state, compare: action.payload };
        case 'FINISH': return { ...state, loading: false };
        default: return state;
    }
}

export default function TestCaseCard({ testCase, idx, triggerRun, isExpanded, setExpandedTest }) {
    const [state, dispatch] = useReducer(reducer, testCase, initialState);
    const cardRef = useRef(null);

    useEffect(() => {
        if (triggerRun) runTest();
    }, [triggerRun]);

    useEffect(() => {
        if (isExpanded && cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            if (rect.top < 0 || rect.bottom > window.innerHeight) {
                cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    }, [isExpanded]);

    const runTest = async () => {
        dispatch({ type: 'START' });
        try {
            const [refRes, cmpRes] = await Promise.all([
                fetch('/api/proxy/reference', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        url: testCase.referenceRequest.url,
                        headers: testCase.referenceRequest.headers,
                    }),
                }),
                fetch('/api/proxy/compare', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        url: testCase.compareRequest.url,
                        headers: testCase.compareRequest.headers,
                    }),
                }),
            ]);

            const refData = await refRes.json();
            const cmpData = await cmpRes.json();

            const refMeta = {
                status: refData.status,
                statusText: refData.statusText,
                ok: refData.ok,
                headers: testCase.referenceRequest.headers,
                error: refData.error || null,
            };
            const cmpMeta = {
                status: cmpData.status,
                statusText: cmpData.statusText,
                ok: cmpData.ok,
                headers: testCase.compareRequest.headers,
                error: cmpData.error || null,
            };

            if (refData.ok && refData.status === 204) {
                dispatch({ type: 'SET_REFERENCE', payload: { json: null, meta: { ...refMeta, status: 204, statusText: 'No Content Found' } } });
            } else if (refData.ok && refData.data !== null) {
                dispatch({ type: 'SET_REFERENCE', payload: { json: refData.data, language: refData.language, meta: refMeta } });
            } else {
                refMeta.error = refData.error || `HTTP ${refData.status}: ${refData.statusText}`;
                dispatch({ type: 'SET_REFERENCE', payload: { json: null, language: 'text', meta: refMeta } });
            }

            if (cmpData.ok && cmpData.status === 204) {
                dispatch({ type: 'SET_COMPARE', payload: { json: null, meta: { ...cmpMeta, status: 204, statusText: 'No Content Found' } } });
            } else if (cmpData.ok && cmpData.data !== null) {
                dispatch({ type: 'SET_COMPARE', payload: { json: cmpData.data, language: cmpData.language, meta: cmpMeta } });
            } else {
                cmpMeta.error = cmpData.error || `HTTP ${cmpData.status}: ${cmpData.statusText}`;
                dispatch({ type: 'SET_COMPARE', payload: { json: null, language: 'text', meta: cmpMeta } });
            }
        } catch (error) {
            dispatch({
                type: 'SET_REFERENCE',
                payload: { json: null, meta: { ...state.reference.meta, error: error.message, ok: false } },
            });
            dispatch({
                type: 'SET_COMPARE',
                payload: { json: null, meta: { ...state.compare.meta, error: error.message, ok: false } },
            });
        } finally {
            dispatch({ type: 'FINISH' });
        }
    };

    return (
        <div ref={cardRef} className="border mb-4 rounded shadow bg-white hover:bg-gray-50 transition-colors duration-150">
            {/* Header */}
            <div
                className="flex justify-between items-center p-4 cursor-pointer"
                onClick={setExpandedTest}
            >
                <div className="flex-1 text-sm font-mono font-semibold text-blue-700 flex flex-wrap items-center gap-2">
                    {isExpanded ? '▼' : '▶'} {idx + 1}:
                    <span className="bg-gray-200 text-gray-800 px-2 py-0.5 rounded text-xs font-mono">
                        /{testCase.endpoint}
                    </span>
                    {Object.entries(testCase.matrixCombo).map(([key, value]) => (
                        <span
                            key={key}
                            className="bg-gray-200 text-gray-800 px-2 py-0.5 rounded text-xs font-mono"
                        >
                            {key}: {value}
                        </span>
                    ))}
                </div>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        runTest();
                        if (!isExpanded) setExpandedTest();
                    }}
                    disabled={state.loading}
                    className="bg-blue-600 text-white px-3 py-1 rounded text-sm cursor-pointer hover:bg-blue-700 ml-4 disabled:opacity-50"
                >
                    {state.loading ? 'Running...' : 'Run'}
                </button>
            </div>

            {/* Expanded content */}
            {isExpanded && (
                <div className="mt-3 space-y-4 text-sm text-gray-800 bg-gray-100 rounded p-3">
                    <ResponsePanel
                        title="Reference"
                        url={testCase.referenceRequest.url}
                        meta={state.reference.meta}
                        highlightColor="blue"
                    />
                    <ResponsePanel
                        title="Compare"
                        url={testCase.compareRequest.url}
                        meta={state.compare.meta}
                        highlightColor="yellow"
                    />
                    {state.reference.json && state.compare.json && (
                        <DiffViewer
                            originalValue={state.reference.json}
                            modifiedValue={state.compare.json}
                            language={state.reference.language}
                            editable={false}
                            sortKeys={state.reference.language === 'json'}
                        />
                    )}
                </div>
            )}
        </div>
    );
}
