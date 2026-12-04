import { Link, NavLink, Outlet, useMatches } from 'react-router';
import { AccountMenu } from '@/app/layouts/account-menu';
import { navigationFor, navItemPath } from '@/app/navigation';
import { useCurrentUser } from '@/app/session';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EventStreamProvider } from '@/shared/notifications/event-stream-provider';
import { NotificationBell } from '@/shared/notifications/notification-bell';

/** Whether the page shown sets `handle: { wide: true }` on its route. */
function useWidePage(): boolean {
  return useMatches().some((match) => (match.handle as { wide?: boolean } | undefined)?.wide === true);
}

/**
 * Student portal shell, mobile first (DESIGN.md §5, §12): header plus a fixed bottom bar under
 * `md`; links in the header from `md` up. Content is one column, max-w-3xl; a wide page (Hồ sơ,
 * two columns from `lg`) widens header and content together to 80rem so they keep one edge. The
 * header holds the notification bell; the SSE stream stays open while the portal is shown (US-1.7).
 */
export function StudentLayout() {
  const user = useCurrentUser();
  const items = navigationFor('/sv', user.role);
  const wide = useWidePage();

  return (
    <EventStreamProvider>
      <div className="flex min-h-svh flex-col">
        <header className="sticky top-0 z-10 border-b bg-background">
          <div className={cn('mx-auto flex h-14 w-full max-w-3xl items-center gap-4 px-4 md:px-6', wide && 'lg:max-w-7xl')}>
            <Link to="/sv" className="min-w-0 truncate font-heading font-semibold">
              Smart Recruit Match
            </Link>
            <nav aria-label="Điều hướng chính" className="ml-auto hidden items-center gap-1 md:flex">
              {items.map((item) => (
                <Button key={item.segment} variant="ghost" asChild>
                  <NavLink
                    to={navItemPath('/sv', item)}
                    end={item.segment === ''}
                    className="aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
                  >
                    {item.title}
                  </NavLink>
                </Button>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1 md:ml-0">
              <NotificationBell />
              <AccountMenu />
            </div>
          </div>
        </header>

        <main
          className={cn(
            'mx-auto flex w-full max-w-3xl min-w-0 flex-1 flex-col gap-6 p-4 pb-24 md:p-6',
            wide && 'lg:max-w-7xl',
          )}
        >
          <Outlet />
        </main>

        <nav
          aria-label="Điều hướng chính"
          className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          <ul className="grid auto-cols-fr grid-flow-col">
            {items.map((item) => (
              <li key={item.segment} className="min-w-0">
                <NavLink
                  to={navItemPath('/sv', item)}
                  end={item.segment === ''}
                  className={({ isActive }) =>
                    cn(
                      'flex h-14 flex-col items-center justify-center gap-1 px-1 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      isActive ? 'text-primary' : 'text-muted-foreground',
                    )
                  }
                >
                  <item.icon aria-hidden="true" className="size-5" />
                  <span className="max-w-full truncate">{item.title}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </EventStreamProvider>
  );
}
