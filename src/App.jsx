import { ConfigProvider } from './context/ConfigContext';
import DiffEditors from './components/DiffEditors';
import ConfigInput from './components/ConfigInput';
import TestRunner from './components/TestRunner';

export default function App() {
    return (
        <ConfigProvider>
            <div className="min-h-screen flex flex-col gap-4 p-4 bg-gray-50">
                {/* Section 1: Diff Editors */}
                <details open className="border rounded bg-white shadow">
                    <summary className="cursor-pointer select-none px-3 py-2 text-lg font-semibold bg-gray-100 border-b rounded-t">
                        Diff Editors
                    </summary>
                    <div className="p-2">
                        <DiffEditors />
                    </div>
                </details>

                {/* Section 2: Config & Test Runner */}
                <details open className="border rounded bg-white shadow">
                    <summary className="cursor-pointer select-none px-3 py-2 text-lg font-semibold bg-gray-100 border-b rounded-t">
                        Paste Config and Run Tests
                    </summary>
                    <div className="p-4">
                        <ConfigInput />
                        <TestRunner />
                    </div>
                </details>
            </div>
        </ConfigProvider>
    );
}
