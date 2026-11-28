// react-dom ships without types here (no @types/react-dom in the project): the one call the sandbox
// page makes.
declare module 'react-dom/client' {
  import type {ReactNode} from 'react';
  export function createRoot(el: Element): {render(node: ReactNode): void; unmount(): void};
}
