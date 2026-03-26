import React from "react";
import { Link, useLocation } from "wouter";
import { 
  Tags, 
  CheckSquare, 
  Settings, 
  Bell, 
  LogOut, 
  Menu,
  Box
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  const navItems = [
    { icon: Tags, label: "Tag Management", href: "/" },
    { icon: CheckSquare, label: "Pending Approvals", href: "/approvals" },
    { icon: Settings, label: "Settings", href: "/settings" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row overflow-hidden font-sans">
      {/* Mobile Header overlay */}
      <div className="md:hidden flex items-center justify-between bg-primary p-4 text-primary-foreground shadow-md z-20">
        <div className="flex items-center gap-2">
          <Box className="w-6 h-6" />
          <span className="font-display font-bold">Last Mile</span>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2">
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Sidebar */}
      <aside 
        className={`
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 fixed md:static inset-y-0 left-0 z-10
          w-64 bg-sidebar text-sidebar-foreground flex flex-col transition-transform duration-300 ease-in-out shadow-xl md:shadow-none
        `}
      >
        <div className="h-16 hidden md:flex items-center gap-3 px-6 bg-primary text-primary-foreground shadow-sm">
          <img 
            src={`${import.meta.env.BASE_URL}images/logo.png`} 
            alt="Logo" 
            className="w-8 h-8 object-contain brightness-0 invert"
          />
          <span className="font-display font-bold text-lg tracking-tight">Last Mile</span>
        </div>

        <div className="flex-1 py-6 px-3 flex flex-col gap-2 overflow-y-auto mt-16 md:mt-0">
          <p className="px-3 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2">
            Admin Modules
          </p>
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200
                  ${isActive 
                    ? "bg-primary/20 text-sidebar-accent-foreground font-medium" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"}
                `}>
                  <item.icon className={`w-5 h-5 ${isActive ? "text-sidebar-accent-foreground" : ""}`} />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground rounded-lg cursor-pointer transition-colors">
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6 shadow-sm z-0 hidden md:flex">
          <h1 className="text-xl font-display font-semibold text-foreground">
            {navItems.find(i => i.href === location)?.label || "Dashboard"}
          </h1>
          
          <div className="flex items-center gap-6">
            <button className="relative p-2 text-muted-foreground hover:text-foreground transition-colors rounded-full hover:bg-secondary">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full border border-card"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-border">
              <div className="text-right hidden lg:block">
                <p className="text-sm font-medium leading-none text-foreground">Admin User</p>
                <p className="text-xs text-muted-foreground mt-1">Super Admin</p>
              </div>
              <Avatar className="border-2 border-primary/20 cursor-pointer hover:border-primary/50 transition-colors">
                <AvatarFallback className="bg-primary/10 text-primary font-bold">AU</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Page Content Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Sidebar overlay backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-0 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
