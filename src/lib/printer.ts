import type { BookingWithRelations } from './types'
import { bookingAdvancePaid, bookingPaymentStatus, formatDate, todayISO } from './utils'

export interface PrinterSettings {
  hallName: string
  phone: string
  address: string
  autoPrint: boolean
}

export interface ReceiptExtraItem {
  label: string
  amount?: number
}

export interface ReceiptData {
  receiptNo: string
  printedAt: string
  customerName: string
  customerPhone: string
  bookingDate: string
  dayNight: 'Day' | 'Night'
  startTime: string
  endTime: string
  guests: string
  waiters: string
  itemsUsed: string[]
  extraItems: ReceiptExtraItem[]
  total: number
  advance: number
  remaining: number
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid'
  currency: string
}

export const PRINTER_SETTINGS_KEY = 'hallpro_printer_settings_v1'
export const LAST_RECEIPT_KEY = 'hallpro_last_receipt_v1'
export const DEFAULT_HALL_NAME = 'Galaxy Wedding Halls'
const LEGACY_HALL_NAMES = new Set(['HallPro', 'EverAfter Wedding Halls'])

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function loadPrinterSettings(fallback?: {
  business_name?: string
  contact_number?: string
  address?: string
}): PrinterSettings {
  function resolveHallName(...values: Array<string | undefined>) {
    for (const value of values) {
      const name = value?.trim()
      if (name && !LEGACY_HALL_NAMES.has(name)) return name
    }
    return DEFAULT_HALL_NAME
  }

  const defaults: PrinterSettings = {
    hallName: resolveHallName(fallback?.business_name),
    phone: fallback?.contact_number || '',
    address: fallback?.address || '',
    autoPrint: false,
  }
  if (!canUseStorage()) return defaults
  try {
    const raw = window.localStorage.getItem(PRINTER_SETTINGS_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as Partial<PrinterSettings>
    return {
      hallName: resolveHallName(parsed.hallName, fallback?.business_name),
      phone: typeof parsed.phone === 'string' ? parsed.phone : defaults.phone,
      address: typeof parsed.address === 'string' ? parsed.address : defaults.address,
      autoPrint: typeof parsed.autoPrint === 'boolean' ? parsed.autoPrint : false,
    }
  } catch {
    return defaults
  }
}

export function savePrinterSettings(settings: PrinterSettings) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(PRINTER_SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // ignore quota errors
  }
}

export function loadLastReceipt(): ReceiptData | null {
  if (!canUseStorage()) return null
  try {
    const raw = window.localStorage.getItem(LAST_RECEIPT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ReceiptData>
    if (!parsed || typeof parsed.receiptNo !== 'string' || typeof parsed.customerName !== 'string') return null
    return parsed as ReceiptData
  } catch {
    return null
  }
}

export function saveLastReceipt(data: ReceiptData) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(LAST_RECEIPT_KEY, JSON.stringify(data))
  } catch {
    // ignore quota errors
  }
}

export function hasLastReceipt(): boolean {
  return loadLastReceipt() !== null
}

function makeReceiptNumber(bookingId: string, eventDate: string) {
  const idPart = bookingId.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase() || '000000'
  const datePart = eventDate.replace(/-/g, '') || '00000000'
  return `HP-${datePart}-${idPart}`
}

function formatPrintedAt() {
  return new Date().toLocaleString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function buildReceiptData(booking: BookingWithRelations): ReceiptData {
  const total = booking.total_amount || 0
  const advance = bookingAdvancePaid(booking)
  const remaining = Math.max(0, total - advance)
  return {
    receiptNo: makeReceiptNumber(booking.id, booking.event_date),
    printedAt: formatPrintedAt(),
    customerName: booking.customer_name || 'Customer',
    customerPhone: booking.customer_phone || '',
    bookingDate: booking.event_date,
    dayNight: booking.start_time >= '17:00' ? 'Night' : 'Day',
    startTime: booking.start_time,
    endTime: booking.end_time,
    guests: '—',
    waiters: '—',
    itemsUsed: [
      booking.hall?.name
        ? `${booking.hall.name} — ${booking.event_type}`
        : booking.event_type,
    ],
    extraItems: booking.notes?.trim() ? [{ label: booking.notes.trim() }] : [],
    total,
    advance,
    remaining,
    paymentStatus: bookingPaymentStatus(total, advance),
    currency: 'PKR',
  }
}

export function buildSampleReceiptData(): ReceiptData {
  return {
    receiptNo: 'TEST-0001',
    printedAt: formatPrintedAt(),
    customerName: 'Test Customer',
    customerPhone: '0300-0000000',
    bookingDate: todayISO(),
    dayNight: 'Night',
    startTime: '18:00',
    endTime: '23:00',
    guests: '250',
    waiters: '6',
    itemsUsed: ['Grand Ballroom — Wedding'],
    extraItems: [{ label: 'Stage Decor', amount: 15000 }],
    total: 120000,
    advance: 40000,
    remaining: 80000,
    paymentStatus: 'Partial',
    currency: 'PKR',
  }
}

function esc(value: string) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function money(amount: number, currency: string) {
  const formatted = Math.round(amount).toLocaleString('en-PK')
  return currency === 'PKR' ? `Rs. ${formatted}` : `${currency} ${formatted}`
}

export function renderReceiptHtml(data: ReceiptData, printer: PrinterSettings) {
  const name = printer.hallName?.trim()
  const hallName = name && !LEGACY_HALL_NAMES.has(name) ? name : DEFAULT_HALL_NAME

  const itemsHtml = data.itemsUsed
    .filter((item) => item.trim().length > 0)
    .map((item) => `<div class="item">- ${esc(item)}</div>`)
    .join('')

  const extrasHtml =
    data.extraItems.length === 0
      ? `<div class="row"><span>Extra Items</span><span class="value">None</span></div>`
      : data.extraItems
          .map(
            (item) =>
              `<div class="row"><span>${esc(item.label)}</span><span class="value">${
                typeof item.amount === 'number' ? esc(money(item.amount, data.currency)) : '—'
              }</span></div>`
          )
          .join('')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Receipt ${esc(data.receiptNo)}</title>
<style>
  @page { size: 58mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body {
    width: 48mm;
    max-width: 48mm;
    margin: 0 auto;
    padding: 2mm 0 0;
    font-family: "Courier New", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    line-height: 1.4;
    overflow-wrap: anywhere;
    word-break: break-word;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .center { text-align: center; }
  .hall-name { font-size: 15px; font-weight: 700; line-height: 1.2; margin-bottom: 1mm; }
  .small { font-size: 10px; line-height: 1.35; }
  .divider { border-top: 1px dashed #000; margin: 2mm 0; }
  .row { display: flex; justify-content: space-between; gap: 2mm; margin: 0.7mm 0; }
  .row > span:first-child { flex: 0 0 auto; }
  .value { text-align: right; max-width: 30mm; }
  .section-title { font-weight: 700; margin: 1.5mm 0 0.7mm; text-decoration: underline; }
  .item { margin: 0.5mm 0; padding-left: 1mm; }
  .total { font-size: 15px; font-weight: 700; }
  .big { font-size: 14px; font-weight: 700; }
  .footer { margin-top: 3mm; text-align: center; font-size: 11px; font-weight: 700; }
  .subfooter { margin-top: 0.5mm; text-align: center; font-size: 9px; }
  .cut { height: 10mm; }
  @media print {
    html, body { width: 48mm; max-width: 48mm; }
    body { margin: 0 auto; }
  }
</style>
</head>
<body>
  <div class="center">
    <div class="hall-name">${esc(hallName)}</div>
    ${printer.phone ? `<div class="small">Ph: ${esc(printer.phone)}</div>` : ''}
    ${printer.address ? `<div class="small">${esc(printer.address)}</div>` : ''}
  </div>

  <div class="divider"></div>
  <div class="row"><span>Receipt No:</span><span class="value">${esc(data.receiptNo)}</span></div>
  <div class="row"><span>Printed:</span><span class="value">${esc(data.printedAt)}</span></div>

  <div class="divider"></div>
  <div class="row"><span>Customer:</span><span class="value">${esc(data.customerName)}</span></div>
  <div class="row"><span>Phone:</span><span class="value">${esc(data.customerPhone || '-')}</span></div>

  <div class="divider"></div>
  <div class="row"><span>Booking Date:</span><span class="value">${esc(formatDate(data.bookingDate))}</span></div>
  <div class="row"><span>Shift:</span><span class="value">${esc(data.dayNight)}</span></div>
  <div class="row"><span>Time:</span><span class="value">${esc(data.startTime)} - ${esc(data.endTime)}</span></div>
  <div class="row"><span>Total Guests:</span><span class="value">${esc(data.guests)}</span></div>
  <div class="row"><span>Waiters:</span><span class="value">${esc(data.waiters)}</span></div>

  <div class="divider"></div>
  <div class="section-title">Items Used</div>
  ${itemsHtml || '<div class="item">- None</div>'}
  <div class="section-title">Extra Items</div>
  ${extrasHtml}

  <div class="divider"></div>
  <div class="row total"><span>Total Amount</span><span class="value">${esc(money(data.total, data.currency))}</span></div>
  <div class="row"><span>Advance</span><span class="value">${esc(money(data.advance, data.currency))}</span></div>
  <div class="row big"><span>Remaining Balance</span><span class="value">${esc(money(data.remaining, data.currency))}</span></div>
  <div class="row"><span>Payment Status</span><span class="value">${esc(data.paymentStatus)}</span></div>

  <div class="divider"></div>
  <div class="footer">Thank You</div>
  <div class="subfooter">Please visit again</div>
  <div class="cut"></div>
</body>
</html>`
}

export function printReceiptData(
  data: ReceiptData,
  printerOverride?: PrinterSettings,
  options: { saveLast?: boolean } = {}
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const printer = printerOverride ?? loadPrinterSettings()
  if (options.saveLast !== false) saveLastReceipt(data)
  const html = renderReceiptHtml(data, printer)

  document.getElementById('hallpro-print-frame')?.remove()
  const frame = document.createElement('iframe')
  frame.id = 'hallpro-print-frame'
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;'
  document.body.appendChild(frame)

  const win = frame.contentWindow
  const doc = win?.document
  if (!win || !doc) {
    frame.remove()
    return false
  }

  doc.open()
  doc.write(html)
  doc.close()

  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    window.setTimeout(() => {
      if (document.body.contains(frame)) frame.remove()
    }, 300)
  }
  win.addEventListener('afterprint', cleanup)

  try {
    win.focus()
    win.print()
  } catch (err) {
    console.error('[printer] print failed:', err)
    frame.remove()
    return false
  }

  window.setTimeout(() => {
    if (document.body.contains(frame)) frame.remove()
  }, 60000)
  return true
}

export function printBookingReceipt(booking: BookingWithRelations, printerOverride?: PrinterSettings) {
  const data = buildReceiptData(booking)
  return printReceiptData(data, printerOverride)
}

export function printTestReceipt(printerOverride?: PrinterSettings) {
  return printReceiptData(buildSampleReceiptData(), printerOverride, { saveLast: false })
}

export function reprintLastReceipt() {
  const last = loadLastReceipt()
  if (!last) return false
  return printReceiptData(last, undefined, { saveLast: false })
}
