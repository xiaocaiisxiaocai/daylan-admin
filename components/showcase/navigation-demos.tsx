'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ChevronsUpDownIcon } from 'lucide-react'

import { ShortcutText } from '@/components/common/shortcut'
import { useI18n } from '@/components/providers/preferences-provider'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  Menubar,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from '@/components/ui/menubar'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { DemoBlock, DemoGrid } from './demo-block'

const VERSIONS = Array.from({ length: 24 }, (_, i) => 24 - i)

export function NavigationDemos() {
  const { t } = useI18n()
  const [page, setPage] = useState(2)
  const totalPages = 8

  const pageLink = (n: number) => (
    <PaginationItem key={n}>
      <PaginationLink
        href="#"
        isActive={page === n}
        onClick={(event) => {
          event.preventDefault()
          setPage(n)
        }}
      >
        {n}
      </PaginationLink>
    </PaginationItem>
  )

  return (
    <DemoGrid>
      <DemoBlock title="Breadcrumb" code="<Breadcrumb><BreadcrumbList>...</BreadcrumbList></Breadcrumb>">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/dashboard" />}>{t('showcase.demo.home')}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/components" />}>{t('showcase.demo.library')}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('showcase.demo.currentPage')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </DemoBlock>

      <DemoBlock title="Pagination" code="<Pagination><PaginationContent>...</PaginationContent></Pagination>">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                text={t('table.prev')}
                aria-disabled={page === 1}
                onClick={(event) => {
                  event.preventDefault()
                  setPage((p) => Math.max(1, p - 1))
                }}
              />
            </PaginationItem>
            {[1, 2, 3].map(pageLink)}
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            {pageLink(totalPages)}
            <PaginationItem>
              <PaginationNext
                href="#"
                text={t('table.next')}
                aria-disabled={page === totalPages}
                onClick={(event) => {
                  event.preventDefault()
                  setPage((p) => Math.min(totalPages, p + 1))
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </DemoBlock>

      <DemoBlock title="Tabs" code={'<Tabs defaultValue="account"><TabsList variant="line" /></Tabs>'} layout="stack">
        <Tabs defaultValue="account">
          <TabsList>
            <TabsTrigger value="account">{t('showcase.demo.tabAccount')}</TabsTrigger>
            <TabsTrigger value="password">{t('showcase.demo.tabPassword')}</TabsTrigger>
          </TabsList>
          <TabsContent value="account" className="demo__tab-panel">
            {t('showcase.demo.tabAccountBody')}
          </TabsContent>
          <TabsContent value="password" className="demo__tab-panel">
            {t('showcase.demo.tabPasswordBody')}
          </TabsContent>
        </Tabs>
        <Tabs defaultValue="day">
          <TabsList variant="line">
            <TabsTrigger value="day">{t('showcase.demo.day')}</TabsTrigger>
            <TabsTrigger value="week">{t('showcase.demo.week')}</TabsTrigger>
            <TabsTrigger value="month">{t('showcase.demo.month')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </DemoBlock>

      <DemoBlock title="NavigationMenu" code="<NavigationMenu><NavigationMenuList>...</NavigationMenuList></NavigationMenu>">
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>{t('showcase.demo.gettingStarted')}</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="demo__nav-menu">
                  {(['introduction', 'installation', 'docs'] as const).map((key) => (
                    <li key={key}>
                      <NavigationMenuLink render={<Link href="/design-system" />}>
                        {t(`showcase.demo.${key}`)}
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink render={<Link href="/components" />}>{t('showcase.demo.library')}</NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </DemoBlock>

      <DemoBlock title="Menubar" code="<Menubar><MenubarMenu>...</MenubarMenu></Menubar>">
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>{t('showcase.demo.file')}</MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarItem>
                  {t('showcase.demo.newFile')}
                  <MenubarShortcut><ShortcutText keys={['mod', 'N']} /></MenubarShortcut>
                </MenubarItem>
                <MenubarItem>{t('showcase.demo.duplicate')}</MenubarItem>
              </MenubarGroup>
              <MenubarSeparator />
              <MenubarGroup>
                <MenubarItem>{t('showcase.demo.share')}</MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>{t('showcase.demo.editMenu')}</MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarItem>
                  {t('showcase.demo.undo')}
                  <MenubarShortcut><ShortcutText keys={['mod', 'Z']} /></MenubarShortcut>
                </MenubarItem>
                <MenubarItem>
                  {t('showcase.demo.redo')}
                  <MenubarShortcut><ShortcutText keys={['mod', 'shift', 'Z']} /></MenubarShortcut>
                </MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>{t('showcase.demo.viewMenu')}</MenubarTrigger>
            <MenubarContent>
              <MenubarGroup>
                <MenubarItem>{t('header.toggleSidebar')}</MenubarItem>
              </MenubarGroup>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </DemoBlock>

      <DemoBlock title="Collapsible" code="<Collapsible><CollapsibleTrigger /><CollapsibleContent /></Collapsible>" layout="full">
        <Collapsible className="demo__collapsible">
          <div className="demo__collapsible-head">
            <span>{t('showcase.demo.collapsibleTitle')}</span>
            <CollapsibleTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t('common.more')} />}>
              <ChevronsUpDownIcon />
            </CollapsibleTrigger>
          </div>
          <div className="demo__collapsible-item">@base-ui/react</div>
          <CollapsibleContent className="demo__collapsible-content">
            <div className="demo__collapsible-item">react-hook-form</div>
            <div className="demo__collapsible-item">zod</div>
          </CollapsibleContent>
        </Collapsible>
      </DemoBlock>

      <DemoBlock title="ScrollArea" code={'<ScrollArea className="h-48">...</ScrollArea>'} layout="full">
        <ScrollArea className="demo__scroll">
          <div className="demo__scroll-inner">
            {VERSIONS.map((n) => (
              <div key={n}>
                <div className="demo__scroll-item">{t('showcase.demo.scrollItem', { n })}</div>
                <Separator />
              </div>
            ))}
          </div>
        </ScrollArea>
      </DemoBlock>

      <DemoBlock title="Resizable" code={'<ResizablePanelGroup orientation="horizontal">'} layout="full" wide>
        <ResizablePanelGroup orientation="horizontal" className="demo__resizable">
          <ResizablePanel defaultSize="30%" minSize="20%">
            <div className="demo__panel">{t('showcase.demo.panelA')}</div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize="70%">
            <div className="demo__panel">{t('showcase.demo.panelB')}</div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </DemoBlock>
    </DemoGrid>
  )
}
