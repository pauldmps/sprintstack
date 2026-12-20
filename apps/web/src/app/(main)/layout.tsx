'use client';

import { useGetMe } from '@sprintstack/api-client/users';
import { useProjectSwitcher } from '@sprintstack/shared/hooks/main/use-project-switcher';
import { initialsOf } from '@sprintstack/shared/initials';
import CommandPalette from '@ui/command-palette';
import Header from '@ui/header';
import Sidebar from '@ui/sidebar';
import type { CommandGroup, Option, SidebarSection, Theme } from '@ui/types';
import {
  ChartNoAxesGantt,
  LayoutDashboard,
  ListTodo,
  LogOut,
  SlidersVertical,
  SquareStack,
  SunMoon,
  UserCog,
  UserGroup,
  UserRound,
  Workflow,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { afterSignIn, authClient, hasPendingInvitation } from '@/lib/auth-client';
import { disablePush } from '@/lib/push';
import { useBell } from '@/lib/use-bell';
import ProjectProvider, { useProjectContext } from '@/providers/(main)/project';

const Shell: React.FC<React.PropsWithChildren> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const openProfile = () => router.push('/account/profile');
  const { data: session } = authClient.useSession();
  const signOut = async () => {
    // While the session still exists: this browser stops getting the person's pushes.
    await disablePush();
    await authClient.signOut();
    // A full load drops this tab's query cache, so whoever signs in next can't see it.
    window.location.assign('/signin');
  };
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Invited people have no organization until they accept, and the logo or another page can bring
  // them here first. Accepting forgets the invite, so a stale session can't send them back.
  const noOrganization = session ? !session.session.activeOrganizationId : false;
  useEffect(() => {
    if (noOrganization && hasPendingInvitation()) router.replace(afterSignIn());
  }, [noOrganization, router]);

  const { data: me } = useGetMe();
  // Follows the system until switched. Not persisted yet, so a reload goes back to the system.
  const [theme, setTheme] = useState<Theme>();
  useEffect(() => {
    setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }, []);
  const changeTheme = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
  };

  const sections: SidebarSection[] = [
    {
      items: [
        { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
        { key: 'taskboard', label: 'Taskboard', icon: ListTodo, href: '/taskboard' },
        { key: 'backlog', label: 'Backlog', icon: SquareStack, href: '/backlog' },
        { key: 'timeline', label: 'Timeline', icon: ChartNoAxesGantt, href: '/timeline' },
        { key: 'team', label: 'Team', icon: UserGroup, href: '/team' },
        {
          key: 'project-settings',
          label: 'Project settings',
          icon: SlidersVertical,
          href: '/project-settings',
        },
      ],
    },
    {
      title: 'Administration',
      items: [
        { key: 'workflows', label: 'Workflows', icon: Workflow, href: '/main/workflows' },
        { key: 'users', label: 'Users & permissions', icon: UserCog, href: '/main/users' },
      ],
    },
  ];

  const active = pathname?.split('/')[1];
  const currentLabel = sections
    .flatMap((section) => section.items)
    .find((item) => item.key === active)?.label;

  const notifications = useBell();

  const commands: CommandGroup[] = [
    {
      title: 'Pages',
      items: sections.flatMap((section) =>
        section.items.map((item) => ({
          key: item.key,
          label: item.label,
          icon: item.icon,
          onSelect: () => item.href && router.push(item.href),
        })),
      ),
    },
    {
      title: 'Actions',
      items: [
        {
          key: 'theme',
          label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
          icon: SunMoon,
          keywords: ['dark', 'light', 'appearance'],
          onSelect: () => changeTheme(theme === 'dark' ? 'light' : 'dark'),
        },
      ],
    },
  ];

  const { projectId, setProjectId } = useProjectContext();
  const { project, switcher } = useProjectSwitcher({
    selectedId: projectId,
    onSelect: setProjectId,
  });

  const account: Option[] = [
    { value: 'profile', label: 'Profile', icon: UserRound, action: openProfile },
    { value: 'sign-out', label: 'Sign out', icon: LogOut, danger: true, action: signOut },
  ];

  return (
    <div>
      <Sidebar.Provider>
        <div className="flex min-h-dvh">
          <Sidebar.Root
            logo={
              <span className="headline text-[2rem] leading-none">
                SprintStack<span className="text-brand-ink">.</span>
              </span>
            }
            logoCollapsed={<Image src="../../icon.svg" alt="SprintStack" width={32} height={32} />}
            project={switcher}
            sections={sections}
            active={active}
            user={
              session
                ? {
                    // me follows profile edits; the session keeps the name from sign-in.
                    name: me?.name ?? session.user.name,
                    email: session.user.email,
                    // GitHub accounts bring a photo; everyone else gets their initials.
                    avatar: me?.image || initialsOf(me?.name ?? session.user.name),
                    options: account,
                    searchable: false,
                  }
                : undefined
            }
            linkComponent={Link}
          />
          <div className="min-w-0 flex-1">
            <Header
              breadcrumbs={
                active === 'account'
                  ? [{ label: me?.name ?? session?.user.name ?? '' }, { label: 'Account settings' }]
                  : [
                      ...(project ? [{ label: project.name, href: '/dashboard' }] : []),
                      { label: currentLabel ?? 'Home' },
                    ]
              }
              linkComponent={Link}
              search={{ onOpen: () => setPaletteOpen(true) }}
              notifications={notifications}
              theme={theme}
              onThemeChange={changeTheme}
            />
            {children}
          </div>
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} groups={commands} />
        </div>
      </Sidebar.Provider>
    </div>
  );
};

// The selected project is shared with every page under (main), so the provider sits above the shell.
const MainLayout: React.FC<React.PropsWithChildren> = ({ children }) => (
  <ProjectProvider>
    <Shell>{children}</Shell>
  </ProjectProvider>
);

export default MainLayout;
