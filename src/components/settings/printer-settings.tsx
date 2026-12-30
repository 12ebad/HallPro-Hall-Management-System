'use client'

import { useEffect, useState } from 'react'
import { Check, Info, Printer, RotateCcw } from 'lucide-react'
import { Button, Input, Label, Select } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import {
  buildSampleReceiptData,
  hasLastReceipt,
  loadLastReceipt,
  loadPrinterSettings,
  printHtml,
  reprintLastReceipt,
  renderReceiptHtml,
  savePrinterSettings,
  type PaperTypeOption,
  type PrinterSettings,
} from '@/lib/printer'
import { cn } from '@/lib/utils'
import ReceiptPreview from '@/components/receipt/ReceiptPreview'

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2',
        checked ? 'bg-[#6D28D9]' : 'bg-slate-300 dark:bg-slate-600'
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}

export default function PrinterSettingsSection() {
  const { settings } = useHallData()
  const toast = useToast()
  const [printer, setPrinter] = useState<PrinterSettings>(() => loadPrinterSettings(settings))
  const [saved, setSaved] = useState(false)
  const [hasLast, setHasLast] = useState(false)
  const [lastLabel, setLastLabel] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')

  useEffect(() => {
    const loaded = loadPrinterSettings(settings)
    setPrinter(loaded)
    const last = loadLastReceipt()
    setHasLast(hasLastReceipt())
    setLastLabel(last ? `${last.receiptNo} · ${last.customerName}` : '')
  }, [settings])

  function persist(next: PrinterSettings) {
    setPrinter(next)
    savePrinterSettings(next)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1600)
  }

  function update<K extends keyof PrinterSettings>(key: K, value: PrinterSettings[K]) {
    persist({ ...printer, [key]: value })
  }

  function saveNow() {
    savePrinterSettings(printer)
    setSaved(true)
    toast.success('Printer settings saved')
    window.setTimeout(() => setSaved(false), 1600)
  }

  function testPrint() {
    savePrinterSettings(printer)
    const data = buildSampleReceiptData()
    const html = renderReceiptHtml(data, printer, printer.paperType)
    setPreviewHtml(html)
    setPreviewOpen(true)
  }

  function handlePreviewPrint() {
    const ok = printHtml(previewHtml)
    if (!ok) toast.error('Could not open print dialog')
    setPreviewOpen(false)
  }

  function reprint() {
    const ok = reprintLastReceipt()
    if (!ok) toast.info('No previous bill found')
  }

  return (
    <section id="printer" className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/70 bg-white shadow-card">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#6D28D9]">
          <Printer size={18} />
        </span>
        <div>
          <h2 className="text-sm font-bold text-slate-900">Printer Settings</h2>
          <p className="text-xs text-slate-500">
            {printer.paperType === 'a4' ? 'A4 size paper' : 'Thermal receipt printer'}
          </p>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div>
          <Label htmlFor="printer-paper-type">Paper Type</Label>
          <Select
            id="printer-paper-type"
            value={printer.paperType}
            onChange={(e) => update('paperType', e.target.value as PaperTypeOption)}
          >
            <option value="58mm">58mm Thermal</option>
            <option value="80mm">80mm Thermal</option>
            <option value="a4">A4</option>
          </Select>
          <p className="mt-1 text-[11px] text-slate-400">
            {printer.paperType === 'a4' ? 'Full page print' : `${printer.paperType} thermal paper width`}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="printer-hall-name">Hall Name</Label>
            <Input
              id="printer-hall-name"
              value={printer.hallName}
              onChange={(e) => update('hallName', e.target.value)}
              placeholder="Galaxy Wedding Halls"
            />
          </div>
          <div>
            <Label htmlFor="printer-phone">Phone</Label>
            <Input
              id="printer-phone"
              type="tel"
              value={printer.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="+92 3xx xxxxxxx"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="printer-address">Address</Label>
          <Input
            id="printer-address"
            value={printer.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder="Hall address"
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-[#F6F7FB] px-3.5 py-3 sm:gap-4 sm:px-4">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-800">Auto Print</div>
            <div className="text-[11px] text-slate-500">Open print dialog after saving a new booking</div>
          </div>
          <Toggle
            checked={printer.autoPrint}
            onChange={(value) => update('autoPrint', value)}
            label="Toggle auto print"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={saveNow}>
            {saved ? <Check size={15} /> : null}
            {saved ? 'Saved' : 'Save Settings'}
          </Button>
          <Button type="button" variant="secondary" onClick={testPrint}>
            <Printer size={15} /> Test Print
          </Button>
          <Button type="button" variant="secondary" onClick={reprint} disabled={!hasLast}>
            <RotateCcw size={15} /> Reprint Previous Bill
          </Button>
        </div>

        {lastLabel && (
          <p className="text-[11px] text-slate-400">Last printed bill: {lastLabel}</p>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-800">
          <Info size={15} className="mt-0.5 shrink-0" />
          <span>Printer print dialog me select karein, usko Windows me default set kar dein</span>
        </div>
      </div>

      {previewOpen && (
        <ReceiptPreview
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          html={previewHtml}
          onPrint={handlePreviewPrint}
        />
      )}
    </section>
  )
}
