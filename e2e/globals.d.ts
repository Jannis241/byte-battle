/** Test hook the app installs on window (see CodeEditor). */
interface Window {
  __bbEditor?: {
    getValue(): string;
    setValue(code: string): void;
    toggleBreakpoint(line: number): void;
    breakpoints(): number[];
  };
}
