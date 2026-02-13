import { useState, useMemo, useEffect } from 'react';
import { useConfig } from '../context/ConfigContext';
import TestCaseCard from './TestCaseCard';

export default function TestRunner() {
    const { testCases } = useConfig();
    const [triggerRun, setTriggerRun] = useState({});
    const [groupExpanded, setGroupExpanded] = useState({});
    const [groupBy, setGroupBy] = useState('auto');
    const [orderBy, setOrderBy] = useState('endpoint');
    const [expandedTest, setExpandedTest] = useState(null);

    // Discover matrix dimensions
    const matrixKeys = useMemo(() => {
        const keys = new Set();
        testCases?.forEach(tc => {
            Object.keys(tc.matrixCombo || {}).forEach(k => keys.add(k));
        });
        return Array.from(keys);
    }, [testCases]);

    // Auto-select first matrix key
    const effectiveGroupBy = useMemo(() => {
        return groupBy === 'auto' ? matrixKeys[0] || 'none' : groupBy;
    }, [groupBy, matrixKeys]);

    // Group test cases
    const groups = useMemo(() => {
        if (!testCases || testCases.length === 0) return {};
        if (effectiveGroupBy === 'none') return { All: testCases };
        return testCases.reduce((acc, tc) => {
            const key = tc.matrixCombo?.[effectiveGroupBy] || 'Unknown';
            acc[key] = acc[key] || [];
            acc[key].push(tc);
            return acc;
        }, {});
    }, [testCases, effectiveGroupBy]);

    // Sort within groups
    const sortCases = (cases) => {
        if (!orderBy) return cases;
        return [...cases].sort((a, b) => {
            const aVal = orderBy === 'endpoint' ? a.endpoint : a.matrixCombo?.[orderBy] ?? '';
            const bVal = orderBy === 'endpoint' ? b.endpoint : b.matrixCombo?.[orderBy] ?? '';
            const aNum = parseFloat(aVal);
            const bNum = parseFloat(bVal);
            if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
            return String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
        });
    };

    const clearAll = () => {
        setGroupBy('none');
        setOrderBy('endpoint');
    };

    const runGroup = (groupKey) => {
        setTriggerRun(prev => ({ ...prev, [groupKey]: true }));
        setTimeout(() => {
            setTriggerRun(prev => ({ ...prev, [groupKey]: false }));
        }, 0);
    };

    const toggleGroup = (groupKey) => {
        setGroupExpanded(prev => ({
            ...prev,
            [groupKey]: !(groupKey in prev) || !prev[groupKey] ? false : true,
        }));
    };

    useEffect(() => {
        if (groupBy === 'auto' && matrixKeys.length > 0) setGroupBy(matrixKeys[0]);
    }, [groupBy, matrixKeys]);

    if (!testCases || testCases.length === 0) {
        return <p className="text-sm text-gray-500 italic mt-4">No test cases generated yet.</p>;
    }

    return (
        <div className="space-y-6">
            {/* Controls */}
            <div className="flex items-center gap-4 flex-wrap">
                <select
                    value={groupBy}
                    onChange={(e) => setGroupBy(e.target.value)}
                    className="border px-3 py-2 rounded text-sm text-gray-700"
                >
                    <option value="none">No Grouping</option>
                    {matrixKeys.map(k => (
                        <option key={k} value={k}>Group by {k}</option>
                    ))}
                </select>
                <select
                    value={orderBy}
                    onChange={(e) => setOrderBy(e.target.value)}
                    className="border px-3 py-2 rounded text-sm text-gray-700"
                >
                    <option value="endpoint">Order by endpoint</option>
                    {matrixKeys.map(k => (
                        <option key={k} value={k}>Order by {k}</option>
                    ))}
                </select>
                <button
                    onClick={clearAll}
                    className="text-sm text-red-600 underline hover:text-red-800 cursor-pointer"
                >
                    Clear All
                </button>
            </div>

            {/* Groups */}
            {Object.entries(groups).map(([groupKey, cases]) => {
                const sortedCases = sortCases(cases);
                const isExpanded = groupKey in groupExpanded ? groupExpanded[groupKey] : true;

                return (
                    <div key={groupKey} className="bg-white border border-gray-300 rounded-lg p-2 shadow-sm space-y-3">
                        {/* Group header */}
                        <div className="flex justify-between items-center px-3 py-2 rounded-md bg-indigo-50 border-l-4 border-indigo-500 text-indigo-900 font-medium">
                            <div className="text-base">
                                {effectiveGroupBy !== 'none' && <>{effectiveGroupBy}: </>}
                                <span className="font-mono">{groupKey}</span>
                                <span className="ml-2 text-sm text-gray-500">({cases.length} tests)</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => toggleGroup(groupKey)}
                                    className="bg-gray-500 text-white px-4 py-2 rounded text-sm hover:bg-gray-600 cursor-pointer"
                                >
                                    {isExpanded ? 'Collapse' : 'Expand'}
                                </button>
                                <button
                                    onClick={() => runGroup(groupKey)}
                                    className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 cursor-pointer"
                                >
                                    ▶️ Run All
                                </button>
                            </div>
                        </div>

                        {/* Test cases */}
                        <div className={isExpanded ? 'block' : 'hidden'}>
                            {sortedCases.map((tc, i) => (
                                <TestCaseCard
                                    key={tc.id || i}
                                    idx={i}
                                    testCase={tc}
                                    triggerRun={triggerRun[groupKey]}
                                    isExpanded={expandedTest === (tc.id || i)}
                                    setExpandedTest={() => {
                                        setExpandedTest(prev => prev === (tc.id || i) ? null : (tc.id || i));
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
