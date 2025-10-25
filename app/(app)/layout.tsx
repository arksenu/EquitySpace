import {
    ResizableHandle,
    ResizablePanel,
    ResizablePanelGroup,
  } from "@/components/ui/resizable";
  import { ScrollArea } from "@/components/ui/scroll-area";
  import { SidebarNav } from "@/components/sidebar-nav";
  
  export default function AppLayout({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return (
      <ResizablePanelGroup
        direction="horizontal"
        className="min-h-screen max-h-screen items-stretch"
      >
        <ResizablePanel
          defaultSize={20}
          minSize={15}
          maxSize={25}
          className="flex-col"
        >
          <div className="flex h-[60px] items-center px-6 border-b">
            <h1 className="text-lg font-semibold">PE Platform</h1>
          </div>
          <ScrollArea className="flex-1 py-4 px-2">
            <SidebarNav />
          </ScrollArea>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={80}>
          <ScrollArea className="h-full p-6">
            {children}
          </ScrollArea>
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }