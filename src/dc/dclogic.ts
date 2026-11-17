/**
 * Minimal port of the design tool's DCLogic base class. Each compiled
 * template's logic (src/dc/gen/logic/*.js) extends it: `props` in,
 * `renderVals()` out. `setState` re-renders through the useDC hook.
 */
export class DCLogic<P = Record<string, unknown>, S = Record<string, unknown>> {
  props: P;
  state: S;
  /** set by useDC on the client */
  __rerender?: () => void;
  constructor(props: P) {
    this.props = props;
    this.state = {} as S;
  }
  setState(patch: Partial<S> | ((s: S) => Partial<S>)) {
    const next = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...next };
    this.__rerender?.();
  }
  renderVals(): Record<string, unknown> {
    return {};
  }
}
