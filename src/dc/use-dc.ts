'use client';
/* The design logic is a small class with its own state (like a React class
   component). This hook hosts one instance per mounted component and
   re-renders when it calls setState. Mutating the instance is intentional. */
/* eslint-disable react-hooks/immutability, react-hooks/exhaustive-deps */
import { useEffect, useReducer, useState } from 'react';
import type { DCLogic } from './dclogic';

type Instance = DCLogic & { componentDidMount?: () => void };
type LogicCtor = new (props: any) => Instance; // eslint-disable-line @typescript-eslint/no-explicit-any

export function useDC(Logic: LogicCtor, props: Record<string, unknown>) {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const [inst] = useState(() => new Logic(props));
  inst.props = props;
  inst.__rerender = rerender;
  useEffect(() => {
    inst.componentDidMount?.();
  }, []);
  return inst.renderVals();
}
