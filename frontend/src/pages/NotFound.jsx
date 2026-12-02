import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, buttonVariants } from '../components/ui/button';

export default function NotFound({ homeLabel }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p aria-hidden="true" className="font-mono text-[clamp(4.5rem,14vw,8rem)] leading-none font-medium tracking-tight text-ink-3">
        404
      </p>
      <h1 className="text-2xl">Page not found</h1>
      <p className="max-w-[40ch] text-[15px] text-ink-2">
        Nothing lives at{' '}
        <code className="break-all rounded-chip bg-sunken px-1.5 py-0.5 font-mono text-sm text-ink">{pathname}</code>. It may have
        been deleted, or the link is wrong.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link to="/" className={buttonVariants()}>{homeLabel}</Link>
        <Button variant="ghost" onClick={() => navigate(-1)}>Go back</Button>
      </div>
    </div>
  );
}
