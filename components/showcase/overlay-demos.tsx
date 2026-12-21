'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  CopyIcon,
  FilePlusIcon,
  LayoutDashboardIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SettingsIcon,
  Share2Icon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { MountWhenVisible } from '@/components/showcase/mount-when-visible'
import { ShortcutText } from '@/components/common/shortcut'
import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

import { DemoBlock, DemoGrid } from './demo-block'

export function OverlayDemos() {
  const { t } = useI18n()
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <DemoGrid>
      <DemoBlock title="Dialog" code="<Dialog><DialogTrigger render={<Button />} />...</Dialog>">
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>{t('showcase.demo.openDialog')}</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('showcase.demo.dialogTitle')}</DialogTitle>
              <DialogDescription>{t('showcase.demo.dialogDesc')}</DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="dlg-name">{t('showcase.demo.username')}</FieldLabel>
                <Input id="dlg-name" defaultValue="lin.xiao" />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>{t('common.cancel')}</DialogClose>
              <DialogClose render={<Button />} onClick={() => toast.success(t('showcase.demo.toastSaved'))}>
                {t('common.save')}
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DemoBlock>

      <DemoBlock title="AlertDialog / ConfirmDialog" code="<ConfirmDialog open onConfirm={...} />">
        <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
          <Trash2Icon data-icon="inline-start" />
          {t('showcase.demo.openAlert')}
        </Button>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={t('showcase.demo.alertTitle')}
          description={t('showcase.demo.alertDesc')}
          confirmLabel={t('common.delete')}
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 800))
            toast.success(t('showcase.demo.toastDeleted'))
          }}
        />
      </DemoBlock>

      <DemoBlock title="Sheet" code={'<Sheet><SheetContent side="right" /></Sheet>'}>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>{t('showcase.demo.openSheet')}</SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{t('showcase.demo.sheetTitle')}</SheetTitle>
              <SheetDescription>{t('showcase.demo.sheetDesc')}</SheetDescription>
            </SheetHeader>
            <div className="demo__sheet-body">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="sheet-keyword">{t('common.search')}</FieldLabel>
                  <Input id="sheet-keyword" />
                </Field>
              </FieldGroup>
            </div>
            <SheetFooter>
              <SheetClose render={<Button />}>{t('common.confirm')}</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </DemoBlock>

      <DemoBlock title="Drawer" code="<Drawer><DrawerContent /></Drawer>">
        <Drawer>
          <DrawerTrigger render={<Button variant="outline" />}>{t('showcase.demo.openDrawer')}</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{t('showcase.demo.drawerTitle')}</DrawerTitle>
              <DrawerDescription>{t('showcase.demo.drawerDesc')}</DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <Button>{t('common.confirm')}</Button>
              <DrawerClose render={<Button variant="outline" />}>{t('common.cancel')}</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </DemoBlock>

      <DemoBlock title="Popover" code="<Popover><PopoverTrigger /><PopoverContent /></Popover>">
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>{t('showcase.demo.popover')}</PopoverTrigger>
          <PopoverContent>
            <PopoverHeader>
              <PopoverTitle>{t('showcase.demo.popoverTitle')}</PopoverTitle>
              <PopoverDescription>{t('showcase.demo.dialogDesc')}</PopoverDescription>
            </PopoverHeader>
            <FieldGroup>
              <Field orientation="horizontal">
                <FieldLabel htmlFor="pop-width">{t('showcase.demo.width')}</FieldLabel>
                <Input id="pop-width" defaultValue="100%" />
              </Field>
              <Field orientation="horizontal">
                <FieldLabel htmlFor="pop-height">{t('showcase.demo.height')}</FieldLabel>
                <Input id="pop-height" defaultValue="auto" />
              </Field>
            </FieldGroup>
          </PopoverContent>
        </Popover>
      </DemoBlock>

      <DemoBlock title="Tooltip / HoverCard" code="<Tooltip><TooltipTrigger /><TooltipContent /></Tooltip>">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>{t('showcase.demo.tooltip')}</TooltipTrigger>
          <TooltipContent>{t('showcase.demo.tooltipContent')}</TooltipContent>
        </Tooltip>
        <HoverCard>
          <HoverCardTrigger render={<Button variant="link" />}>@lin.xiao</HoverCardTrigger>
          <HoverCardContent>
            <div className="demo__hover">
              <Avatar>
                <AvatarFallback>林</AvatarFallback>
              </Avatar>
              <div className="demo__hover-text">
                <span className="demo__hover-name">林晓</span>
                <span className="demo__hover-meta">Product Designer · Hangzhou</span>
              </div>
            </div>
          </HoverCardContent>
        </HoverCard>
      </DemoBlock>

      <DemoBlock title="DropdownMenu" code="<DropdownMenuItem onClick={...} />">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            {t('showcase.demo.dropdown')}
            <MoreHorizontalIcon data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('showcase.demo.file')}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => toast(t('showcase.demo.newFile'))}>
                <FilePlusIcon />
                {t('showcase.demo.newFile')}
                <DropdownMenuShortcut><ShortcutText keys={['mod', 'N']} /></DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast(t('showcase.demo.duplicate'))}>
                <CopyIcon />
                {t('showcase.demo.duplicate')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => toast(t('showcase.demo.share'))}>
                <Share2Icon />
                {t('showcase.demo.share')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
                <Trash2Icon />
                {t('common.delete')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </DemoBlock>

      <DemoBlock title="ContextMenu" code="<ContextMenu><ContextMenuTrigger /></ContextMenu>" layout="full">
        <ContextMenu>
          <ContextMenuTrigger className="demo__context-area">
            {t('showcase.demo.contextMenu')}
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuGroup>
              <ContextMenuItem onClick={() => toast(t('showcase.demo.rename'))}>
                <PencilIcon />
                {t('showcase.demo.rename')}
                <ContextMenuShortcut>F2</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem onClick={() => toast(t('showcase.demo.duplicate'))}>
                <CopyIcon />
                {t('showcase.demo.duplicate')}
              </ContextMenuItem>
            </ContextMenuGroup>
            <ContextMenuSeparator />
            <ContextMenuGroup>
              <ContextMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
                <Trash2Icon />
                {t('common.delete')}
              </ContextMenuItem>
            </ContextMenuGroup>
          </ContextMenuContent>
        </ContextMenu>
      </DemoBlock>

      <DemoBlock title="Command" code="<Command><CommandInput /><CommandList /></Command>" layout="full" wide>
        <MountWhenVisible className="demo__command-slot">
          <Command className="demo__command" defaultValue="dashboard">
            <CommandInput placeholder={t('command.placeholder')} />
            <CommandList>
              <CommandEmpty>{t('common.noResults')}</CommandEmpty>
              <CommandGroup heading={t('command.title')}>
                <CommandItem
                  value="dashboard"
                  keywords={[t('nav.dashboard')]}
                  onSelect={() => toast(t('nav.dashboard'))}
                >
                  <LayoutDashboardIcon />
                  {t('nav.dashboard')}
                </CommandItem>
                <CommandItem value="users" keywords={[t('nav.users')]} onSelect={() => toast(t('nav.users'))}>
                  <UsersIcon />
                  {t('nav.users')}
                </CommandItem>
                <CommandItem
                  value="settings"
                  keywords={[t('nav.settings')]}
                  onSelect={() => toast(t('nav.settings'))}
                >
                  <SettingsIcon />
                  {t('nav.settings')}
                  <CommandShortcut><ShortcutText keys={['mod', ',']} /></CommandShortcut>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </MountWhenVisible>
      </DemoBlock>
    </DemoGrid>
  )
}
