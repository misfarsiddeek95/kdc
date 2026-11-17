import { registry } from '@/dc/gen/registry';
import { cmsContent, mergeContent } from '@/lib/cms';
import type { Route } from '@/lib/routes';
import { routeJsonLd } from '@/lib/seo';
import { JsonLd } from './JsonLd';

const Nav = registry.Nav!.Component;
const Footer = registry.Footer!.Component;

/** The booking calendar starts from the render time; the browser moves it to "today" on load. */
function withRenderTime(props: Record<string, unknown>) {
  return { ...props, now: Date.now() };
}

/** One page: site header, the compiled design template, footer and JSON-LD. */
export async function PageView({ route }: { route: Route }) {
  const entry = registry[route.template];
  if (!entry) throw new Error(`No template ${route.template}`);
  let body;
  if (entry.client) {
    const props = route.template === 'Booking' ? withRenderTime(route.props) : route.props;
    body = <entry.Component {...props} />;
  } else {
    const bundled = new entry.Logic(route.props).renderVals() as Record<string, unknown>;
    const v = mergeContent(bundled, await cmsContent(route.template, route.props));
    body = <entry.Template v={v} />;
  }
  return (
    <>
      <Nav active={route.navActive} />
      {body}
      <Footer />
      <JsonLd json={routeJsonLd(route)} />
    </>
  );
}
