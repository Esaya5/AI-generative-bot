import { Link, useRouterState } from "@tanstack/react-router";
import { Bookmark, LayoutDashboard, Sparkles } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { TOOLS } from "@/lib/tools";

export function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <span
      className={`bg-gradient-primary inline-flex shrink-0 items-center justify-center rounded-xl text-primary-foreground shadow-card ${className}`}
    >
      <Sparkles className="size-[55%]" aria-hidden />
    </span>
  );
}

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4">
        <Link to="/" onClick={close} className="flex items-center gap-3 rounded-lg outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <BrandMark className={collapsed ? "size-8" : "size-9"} />
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-sm font-bold text-foreground">AI Workplace</span>
              <span className="block truncate text-xs text-muted-foreground">Productivity Assistant</span>
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/"} tooltip="Dashboard">
                  <Link to="/" onClick={close}>
                    <LayoutDashboard />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {TOOLS.map((tool) => (
                <SidebarMenuItem key={tool.id}>
                  <SidebarMenuButton asChild isActive={pathname === tool.url} tooltip={tool.title}>
                    <Link to={tool.url} onClick={close}>
                      <tool.icon />
                      <span>{tool.short}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Library</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/saved"} tooltip="Saved Outputs">
                  <Link to="/saved" onClick={close}>
                    <Bookmark />
                    <span>Saved Outputs</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export function HeaderTitle() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const title =
    pathname === "/"
      ? "Dashboard"
      : pathname === "/saved"
        ? "Saved Outputs"
        : (TOOLS.find((t) => t.url === pathname)?.title ?? "AI Workplace Productivity Assistant");
  return <span className="truncate font-display text-sm font-semibold text-foreground">{title}</span>;
}
