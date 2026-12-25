'use client'

import { DataExtraDemos } from './extra-demos'
import Image from 'next/image'
import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts'
import { ShieldCheckIcon } from 'lucide-react'

import { StatusBadge } from '@/components/common/status-badge'
import { useI18n } from '@/components/providers/preferences-provider'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency } from '@/lib/format'

import { DemoBlock, DemoGrid } from './demo-block'

const INVOICES = [
  { id: 'INV-2401', customer: '星河科技', status: 'success', amount: 12800 },
  { id: 'INV-2402', customer: '远山设计', status: 'warning', amount: 4320 },
  { id: 'INV-2403', customer: '青柠零售', status: 'danger', amount: 980 },
] as const

const CHART_DATA = [
  { month: 'Jan', value: 186 },
  { month: 'Feb', value: 305 },
  { month: 'Mar', value: 237 },
  { month: 'Apr', value: 273 },
  { month: 'May', value: 209 },
  { month: 'Jun', value: 314 },
]

const FAQ = ['faq1', 'faq2', 'faq3'] as const

export function DataDemos() {
  const { t, locale } = useI18n()
  const chartConfig = { value: { label: t('dashboard.stats.revenue'), color: 'var(--chart-1)' } } satisfies ChartConfig
  const statusLabel = { success: t('showcase.demo.published'), warning: t('showcase.demo.draft'), danger: t('showcase.demo.alertErrorTitle') }

  return (
    <div className="showcase-stack">
    <DemoGrid>
      <DemoBlock title="Table" code="<Table><TableHeader />...</Table>" layout="full" wide>
        <Table>
          <TableCaption>{t('showcase.demo.cardDesc')}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>{t('showcase.demo.desc.orderNo')}</TableHead>
              <TableHead>{t('showcase.demo.desc.customer')}</TableHead>
              <TableHead>{t('common.status')}</TableHead>
              <TableHead className="cell-number">{t('showcase.demo.desc.amount')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {INVOICES.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="cell-mono">{row.id}</TableCell>
                <TableCell>{row.customer}</TableCell>
                <TableCell>
                  <StatusBadge tone={row.status}>{statusLabel[row.status]}</StatusBadge>
                </TableCell>
                <TableCell className="cell-number">{formatCurrency(row.amount, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DemoBlock>

      <DemoBlock title="Card" code="<Card><CardHeader /><CardContent /><CardFooter /></Card>" layout="full">
        <Card>
          <CardHeader>
            <CardTitle>{t('showcase.demo.cardTitle')}</CardTitle>
            <CardDescription>{t('showcase.demo.cardDesc')}</CardDescription>
            <CardAction>
              <StatusBadge tone="success" pulse>
                {t('showcase.demo.statusOnline')}
              </StatusBadge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="demo__body">{t('showcase.demo.cardBody')}</p>
          </CardContent>
          <CardFooter className="demo__card-footer">
            <Button variant="outline" size="sm">
              {t('common.cancel')}
            </Button>
            <Button size="sm">{t('showcase.open')}</Button>
          </CardFooter>
        </Card>
      </DemoBlock>

      <DemoBlock title="Item" code={'<Item variant="outline">...</Item>'} layout="stack">
        <Item variant="outline">
          <ItemMedia variant="icon">
            <ShieldCheckIcon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{t('showcase.demo.itemTitle')}</ItemTitle>
            <ItemDescription>{t('showcase.demo.itemDesc')}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button size="sm" variant="outline">
              {t('showcase.demo.enable')}
            </Button>
          </ItemActions>
        </Item>
        <Item variant="muted" size="sm">
          <ItemContent>
            <ItemTitle>{t('settings.notifications.digest')}</ItemTitle>
            <ItemDescription>{t('settings.notifications.digestDesc')}</ItemDescription>
          </ItemContent>
        </Item>
      </DemoBlock>

      <DemoBlock title="Accordion" code="<Accordion><AccordionItem value='a' />...</Accordion>" layout="full">
        <Accordion defaultValue={['faq1']}>
          {FAQ.map((key) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger>{t(`showcase.demo.${key}q`)}</AccordionTrigger>
              <AccordionContent>{t(`showcase.demo.${key}a`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </DemoBlock>

      <DemoBlock title="Carousel" code="<Carousel><CarouselContent>...</CarouselContent></Carousel>" layout="center">
        <Carousel className="demo__carousel" opts={{ loop: true }}>
          <CarouselContent>
            {[1, 2, 3, 4, 5].map((n) => (
              <CarouselItem key={n}>
                <div className="demo__slide">{t('showcase.demo.slide', { n })}</div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </DemoBlock>

      <DemoBlock title="AspectRatio" code="<AspectRatio ratio={16 / 9}>...</AspectRatio>" layout="full">
        <AspectRatio ratio={16 / 9} className="demo__media">
          <Image
            src="/images/showcase-workspace.webp"
            alt={t('showcase.demo.cardTitle')}
            fill
            sizes="(min-width: 1024px) 480px, 100vw"
            className="demo__media-img"
          />
        </AspectRatio>
      </DemoBlock>

      <DemoBlock title="Chart" code="<ChartContainer config={config}><BarChart /></ChartContainer>" layout="full">
        <ChartContainer config={chartConfig} className="demo__chart">
          <BarChart accessibilityLayer data={CHART_DATA}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={4} />
          </BarChart>
        </ChartContainer>
      </DemoBlock>
    </DemoGrid>
    <DataExtraDemos />
    </div>
  )
}
