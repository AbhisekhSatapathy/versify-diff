import { createContext, useContext, useState } from 'react';

const ConfigContext = createContext(null);

export function ConfigProvider({ children }) {
    const [config, setConfig] = useState(null);
    const [testCases, setTestCases] = useState([]);

    const loadConfig = (configObj) => {
        setConfig(configObj);
        // Generate test cases from config
        const cases = generateTestCases(configObj);
        setTestCases(cases);
    };

    return (
        <ConfigContext.Provider value={{ config, testCases, setConfig: loadConfig }}>
            {children}
        </ConfigContext.Provider>
    );
}

export function useConfig() {
    const ctx = useContext(ConfigContext);
    if (!ctx) throw new Error('useConfig must be used within ConfigProvider');
    return ctx;
}

function generateTestCases(config) {
    if (!config) return [];

    // Support flat test cases array (pre-built)
    if (config.testCases && Array.isArray(config.testCases)) {
        return config.testCases.map((tc, idx) => ({
            id: tc.id || `tc-${idx}`,
            endpoint: tc.endpoint || '',
            matrixCombo: tc.matrixCombo || {},
            referenceRequest: {
                url: tc.referenceRequest?.url || tc.referenceUrl || '',
                headers: tc.referenceRequest?.headers || tc.headers || {},
            },
            compareRequest: {
                url: tc.compareRequest?.url || tc.compareUrl || '',
                headers: tc.compareRequest?.headers || tc.headers || {},
            },
        }));
    }

    // ─── Scenario + Endpoint Template format ─────────────────────────
    // Config shape:
    //   referenceURL, compareURL, globals, scenarios[].matrix,
    //   endpoints.{name}.template, endpoints.{name}.headers,
    //   endpoints.{name}.reference (var overrides), endpoints.{name}.compare (var overrides)

    const referenceBaseUrl = config.referenceURL || config.referenceBaseUrl || '';
    const compareBaseUrl = config.compareURL || config.compareBaseUrl || '';
    const globals = config.globals || {};
    const scenarios = config.scenarios || [];
    const endpointsDef = config.endpoints || {};

    if (!referenceBaseUrl || !compareBaseUrl) {
        return [];
    }

    const cases = [];
    let id = 0;

    // For each scenario, expand its matrix into combos
    for (const scenario of scenarios) {
        const matrix = scenario.matrix || {};
        const matrixKeys = Object.keys(matrix);
        const combos = matrixKeys.length > 0
            ? cartesian(matrixKeys.map(k => matrix[k].map(v => ({ [k]: v }))))
            : [[]]; // single empty combo if no matrix

        // For each endpoint definition
        for (const [epName, epDef] of Object.entries(endpointsDef)) {
            const template = epDef.template || '';
            const epHeaders = epDef.headers || {};
            const refOverrides = epDef.reference || {};
            const cmpOverrides = epDef.compare || {};

            for (const combo of combos) {
                const matrixVars = combo.length > 0 ? Object.assign({}, ...combo) : {};

                // Build variable contexts: matrix vars + globals + per-side overrides
                const refVars = { ...globals, ...matrixVars, ...refOverrides };
                const cmpVars = { ...globals, ...matrixVars, ...cmpOverrides };

                // Resolve the full URL: baseUrl + resolved template
                const refPath = resolveTemplate(template, refVars);
                const cmpPath = resolveTemplate(template, cmpVars);

                const refUrl = `${referenceBaseUrl.replace(/\/+$/, '')}${refPath}`;
                const cmpUrl = `${compareBaseUrl.replace(/\/+$/, '')}${cmpPath}`;

                cases.push({
                    id: `tc-${id++}`,
                    endpoint: epName,
                    matrixCombo: matrixVars,
                    referenceRequest: {
                        url: refUrl,
                        headers: resolveHeaders(epHeaders, refVars),
                    },
                    compareRequest: {
                        url: cmpUrl,
                        headers: resolveHeaders(epHeaders, cmpVars),
                    },
                });
            }
        }
    }

    return cases;
}

function cartesian(arrays) {
    if (arrays.length === 0) return [[]];
    return arrays.reduce(
        (acc, curr) => acc.flatMap(a => curr.map(c => [...a, c])),
        [[]]
    );
}

function resolveTemplate(template, vars) {
    let result = template;
    for (const [key, value] of Object.entries(vars)) {
        result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    }
    return result;
}

function resolveHeaders(headers, vars) {
    const resolved = {};
    for (const [key, value] of Object.entries(headers)) {
        let val = String(value);
        for (const [k, v] of Object.entries(vars)) {
            val = val.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
        }
        resolved[key] = val;
    }
    return resolved;
}
