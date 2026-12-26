import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { createContainer, type Container } from './container';

const Ctx = createContext<Container | null>(null);

/** Creates the services once and loads saved data before showing the app. */
export function ContainerProvider({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [container] = useState(createContainer);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    container.init().finally(() => setReady(true));
  }, [container]);

  return <Ctx.Provider value={container}>{ready ? children : fallback}</Ctx.Provider>;
}

export function useServices(): Container {
  const c = useContext(Ctx);
  if (!c) throw new Error('useServices must be used inside ContainerProvider');
  return c;
}
