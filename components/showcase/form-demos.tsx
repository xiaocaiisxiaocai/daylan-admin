'use client'

import { ControlStateDemos } from './control-state-demos'
import { FormExtraDemos } from './extra-demos'
import { InputKitDemos } from './kit-demos'
import { useState } from 'react'
import type { DateRange } from 'react-day-picker'
import { AtSignIcon, SearchIcon } from 'lucide-react'

import { ClientOnly } from '@/components/common/client-only'
import { DatePicker, DateRangePicker } from '@/components/common/date-picker'
import { useI18n } from '@/components/providers/preferences-provider'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

import { DemoBlock, DemoGrid } from './demo-block'

const FRAMEWORKS = ['Next.js', 'React Router', 'Astro', 'Remix', 'Vite', 'Nuxt', 'SvelteKit']
const CITY_KEYS = ['beijing', 'shanghai', 'guangzhou', 'shenzhen', 'hangzhou'] as const
const PLANS = ['planBasic', 'planPro', 'planEnterprise'] as const

export function FormDemos() {
  const { t } = useI18n()
  const [date, setDate] = useState<Date | undefined>()
  const [range, setRange] = useState<DateRange | undefined>()
  const [calendarDate, setCalendarDate] = useState<Date | undefined>(new Date())
  const [volume, setVolume] = useState(60)

  const cities = CITY_KEYS.map((key) => ({ value: key, label: t(`showcase.demo.cities.${key}`) }))

  return (
    <div className="showcase-stack">
    <DemoGrid>
      <DemoBlock title="Field / Input" code="<Field><FieldLabel /><Input /></Field>" layout="stack">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="demo-username">{t('showcase.demo.username')}</FieldLabel>
            <Input id="demo-username" placeholder="lin.xiao" />
          </Field>
          <Field>
            <FieldLabel htmlFor="demo-email">{t('showcase.demo.email')}</FieldLabel>
            <Input id="demo-email" type="email" placeholder="name@company.com" />
            <FieldDescription>{t('showcase.demo.fieldHint')}</FieldDescription>
          </Field>
          <Field data-invalid>
            <FieldLabel htmlFor="demo-required">{t('showcase.demo.website')}</FieldLabel>
            <Input id="demo-required" aria-invalid />
            <FieldError>{t('showcase.demo.fieldError')}</FieldError>
          </Field>
          <Field data-disabled>
            <FieldLabel htmlFor="demo-disabled">{t('showcase.demo.disabled')}</FieldLabel>
            <Input id="demo-disabled" disabled defaultValue="readonly@company.com" />
          </Field>
        </FieldGroup>
      </DemoBlock>

      <DemoBlock title="InputGroup" code="<InputGroup><InputGroupAddon /><InputGroupInput /></InputGroup>" layout="stack">
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput aria-label={t('common.search')} placeholder={t('showcase.demo.searchDocs')} />
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput aria-label={t('showcase.demo.website')} placeholder="example.com" />
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>¥</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput aria-label={t('showcase.demo.amount')} inputMode="decimal" placeholder="0.00" />
          <InputGroupAddon align="inline-end">
            <InputGroupText>CNY</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupInput aria-label={t('showcase.demo.email')} placeholder="name" />
          <InputGroupAddon align="inline-end">
            <AtSignIcon />
            <InputGroupText>company.com</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </DemoBlock>

      <DemoBlock title="Textarea" code="<Textarea rows={4} />" layout="stack">
        <Field>
          <FieldLabel htmlFor="demo-message">{t('showcase.demo.message')}</FieldLabel>
          <Textarea id="demo-message" rows={4} placeholder={t('showcase.demo.messagePlaceholder')} />
        </Field>
      </DemoBlock>

      <DemoBlock title="Select / NativeSelect" code="<Select items={items}>...</Select>" layout="stack">
        <Field>
          <FieldLabel htmlFor="demo-city">{t('showcase.demo.city')}</FieldLabel>
          <Select items={cities} defaultValue="hangzhou">
            <SelectTrigger id="demo-city" className="demo__full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {cities.map((city) => (
                  <SelectItem key={city.value} value={city.value}>
                    {city.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="demo-native">{`${t('showcase.demo.city')} (native)`}</FieldLabel>
          <NativeSelect id="demo-native" defaultValue="shanghai">
            {cities.map((city) => (
              <NativeSelectOption key={city.value} value={city.value}>
                {city.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </DemoBlock>

      <DemoBlock title="Combobox" code="<Combobox items={items}>...</Combobox>" layout="stack">
        <Field>
          <FieldLabel htmlFor="demo-framework">{t('showcase.demo.framework')}</FieldLabel>
          <Combobox items={FRAMEWORKS}>
            <ComboboxInput id="demo-framework" placeholder={t('showcase.demo.frameworkSearch')} />
            <ComboboxContent>
              <ComboboxEmpty>{t('common.noResults')}</ComboboxEmpty>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </Field>
      </DemoBlock>

      <DemoBlock title="Checkbox / RadioGroup" code="<RadioGroup defaultValue='pro'>" layout="stack">
        <FieldGroup>
          <Field orientation="horizontal">
            <Checkbox id="demo-remember" defaultChecked />
            <FieldLabel htmlFor="demo-remember">{t('showcase.demo.remember')}</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <Checkbox id="demo-terms" />
            <FieldLabel htmlFor="demo-terms">{t('showcase.demo.terms')}</FieldLabel>
          </Field>
          <FieldSet>
            <FieldLegend variant="label">{t('showcase.demo.plan')}</FieldLegend>
            <RadioGroup defaultValue="planPro">
              {PLANS.map((plan) => (
                <Field key={plan} orientation="horizontal">
                  <RadioGroupItem id={`demo-${plan}`} value={plan} />
                  <FieldLabel htmlFor={`demo-${plan}`}>{t(`showcase.demo.${plan}`)}</FieldLabel>
                </Field>
              ))}
            </RadioGroup>
          </FieldSet>
        </FieldGroup>
      </DemoBlock>

      <DemoBlock title="Switch / Slider" code="<Slider defaultValue={[20, 80]} />" layout="stack">
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="demo-notify">{t('showcase.demo.notify')}</FieldLabel>
              <FieldDescription>{t('settings.notifications.emailDesc')}</FieldDescription>
            </FieldContent>
            <Switch id="demo-notify" defaultChecked />
          </Field>
          <Field>
            <div className="demo__field-head">
              <FieldLabel>{t('showcase.demo.volume')}</FieldLabel>
              <span className="demo__value">{volume}</span>
            </div>
            <Slider
              value={volume}
              onValueChange={(value) => setVolume(Array.isArray(value) ? value[0] : value)}
              max={100}
              aria-label={t('showcase.demo.volume')}
            />
          </Field>
          <Field>
            <FieldLabel>{t('showcase.demo.priceRange')}</FieldLabel>
            <Slider defaultValue={[20, 80]} max={100} step={5} aria-label={t('showcase.demo.priceRange')} />
          </Field>
        </FieldGroup>
      </DemoBlock>

      <DemoBlock title="InputOTP" code="<InputOTP maxLength={6}>...</InputOTP>" layout="stack">
        <Field>
          <FieldLabel htmlFor="demo-otp">{t('showcase.demo.verifyCode')}</FieldLabel>
          <InputOTP id="demo-otp" maxLength={6}>
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>{t('showcase.demo.verifyHint')}</FieldDescription>
        </Field>
      </DemoBlock>

      <DemoBlock title="DatePicker / DateRangePicker" code="<DatePicker value={date} onChange={setDate} />" layout="stack">
        <Field>
          <FieldLabel htmlFor="demo-date">{t('common.pickDate')}</FieldLabel>
          <DatePicker id="demo-date" value={date} onChange={setDate} />
        </Field>
        <Field>
          <FieldLabel htmlFor="demo-range">{t('common.pickRange')}</FieldLabel>
          <DateRangePicker id="demo-range" value={range} onChange={setRange} />
        </Field>
      </DemoBlock>

      <DemoBlock title="Calendar" code={'<Calendar mode="single" />'} layout="center">
        <ClientOnly className="h-[261px] w-[214px]">
          <Calendar mode="single" selected={calendarDate} onSelect={setCalendarDate} className="demo__calendar" />
        </ClientOnly>
      </DemoBlock>
    </DemoGrid>
    <FormExtraDemos />
    <InputKitDemos />
    <ControlStateDemos />
    </div>
  )
}
