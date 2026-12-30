import type { BookingWithRelations } from './types'
import { bookingAdvancePaid, bookingPaymentStatus, formatDate, todayISO } from './utils'

export type PaperTypeOption = '58mm' | '80mm' | 'a4'

export interface PrinterSettings {
  hallName: string
  phone: string
  address: string
  autoPrint: boolean
  paperType: PaperTypeOption
}

export interface ReceiptExtraItem {
  label: string
  amount?: number
}

export interface ReceiptData {
  receiptNo: string
  printedAt: string
  hallName?: string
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
    paperType: '58mm',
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
      paperType:
        parsed.paperType === '58mm' || parsed.paperType === '80mm' || parsed.paperType === 'a4'
          ? parsed.paperType
          : defaults.paperType,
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
    hallName: booking.hall?.name || '',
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

interface PaperLayout {
  pageSize: string
  pageMargin: string
  bodyWidth: string
  bodyPadding: string
  fontFamily: string
  fontSize: string
  lineHeight: string
  hallNameSize: string
  smallSize: string
  dividerMargin: string
  rowGap: string
  rowMargin: string
  valueMaxWidth: string
  sectionTitleSize: string
  sectionTitleMargin: string
  itemPadding: string
  itemMargin: string
  totalSize: string
  bigSize: string
  footerSize: string
  subfooterSize: string
}

// Paper layouts per receipt paper type. Thermal paper types use a small page
// margin so the receipt fits the paper width; A4 uses a standard margin.
const PAPER_LAYOUTS: Record<PaperTypeOption, PaperLayout> = {
  '58mm': {
    pageSize: '58mm',
    pageMargin: '2mm',
    bodyWidth: '54mm',
    bodyPadding: '2mm 1mm 1mm',
    fontFamily: '"Courier New", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: '11px',
    lineHeight: '1.4',
    hallNameSize: '15px',
    smallSize: '10px',
    dividerMargin: '2mm 0',
    rowGap: '2mm',
    rowMargin: '0.7mm 0',
    valueMaxWidth: '30mm',
    sectionTitleSize: '12px',
    sectionTitleMargin: '1.5mm 0 0.7mm',
    itemPadding: '1mm',
    itemMargin: '0.5mm 0',
    totalSize: '15px',
    bigSize: '14px',
    footerSize: '11px',
    subfooterSize: '9px',
  },
  '80mm': {
    pageSize: '80mm',
    pageMargin: '3mm',
    bodyWidth: '74mm',
    bodyPadding: '3mm 2mm 2mm',
    fontFamily: '"Courier New", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    fontSize: '12px',
    lineHeight: '1.4',
    hallNameSize: '16px',
    smallSize: '10.5px',
    dividerMargin: '2mm 0',
    rowGap: '2mm',
    rowMargin: '0.7mm 0',
    valueMaxWidth: '36mm',
    sectionTitleSize: '12.5px',
    sectionTitleMargin: '1.5mm 0 0.7mm',
    itemPadding: '1mm',
    itemMargin: '0.5mm 0',
    totalSize: '16px',
    bigSize: '15px',
    footerSize: '12px',
    subfooterSize: '10px',
  },
  a4: {
    pageSize: 'A4',
    pageMargin: '15mm',
    bodyWidth: '700px',
    bodyPadding: '10mm 0 0',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    fontSize: '14px',
    lineHeight: '1.5',
    hallNameSize: '26px',
    smallSize: '12px',
    dividerMargin: '3mm 0',
    rowGap: '4mm',
    rowMargin: '1mm 0',
    valueMaxWidth: '200px',
    sectionTitleSize: '15px',
    sectionTitleMargin: '2mm 0 1mm',
    itemPadding: '2mm',
    itemMargin: '0.5mm 0',
    totalSize: '17px',
    bigSize: '16px',
    footerSize: '13px',
    subfooterSize: '11px',
  },
}

export function renderReceiptHtml(data: ReceiptData, printer: PrinterSettings, paperType?: PaperTypeOption) {
  const pt = paperType ?? printer.paperType
  const layout = PAPER_LAYOUTS[pt]

  const printerHall = printer.hallName?.trim()
  const hallName =
    data.hallName?.trim() ||
    (printerHall && !LEGACY_HALL_NAMES.has(printerHall) ? printerHall : '') ||
    DEFAULT_HALL_NAME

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
  @page { size: ${layout.pageSize}; margin: ${layout.pageMargin}; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body {
    width: ${layout.bodyWidth};
    max-width: ${layout.bodyWidth};
    margin: 0 auto;
    padding: ${layout.bodyPadding};
    font-family: ${layout.fontFamily};
    font-size: ${layout.fontSize};
    line-height: ${layout.lineHeight};
    overflow-wrap: anywhere;
    word-break: break-word;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .center { text-align: center; }
  .hall-name { font-size: ${layout.hallNameSize}; font-weight: 700; line-height: 1.2; margin-bottom: 1mm; }
  .small { font-size: ${layout.smallSize}; line-height: 1.35; }
  .divider { border-top: 1px dashed #000; margin: ${layout.dividerMargin}; }
  .row { display: flex; justify-content: space-between; gap: ${layout.rowGap}; margin: ${layout.rowMargin}; }
  .row > span:first-child { flex: 0 0 auto; }
  .value { text-align: right; max-width: ${layout.valueMaxWidth}; }
  .section-title { font-weight: 700; margin: ${layout.sectionTitleMargin}; text-decoration: underline; font-size: ${layout.sectionTitleSize}; }
  .item { margin: ${layout.itemMargin}; padding-left: ${layout.itemPadding}; }
  .total { font-size: ${layout.totalSize}; font-weight: 700; }
  .big { font-size: ${layout.bigSize}; font-weight: 700; }
  .footer { margin-top: 3mm; text-align: center; font-size: ${layout.footerSize}; font-weight: 700; }
  .subfooter { margin-top: 0.5mm; text-align: center; font-size: ${layout.subfooterSize}; }
  .cut { height: 10mm; }
  @media print {
    html, body { width: ${layout.bodyWidth}; max-width: ${layout.bodyWidth}; }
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

function printHtmlDocument(html: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false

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

export function printReceiptData(
  data: ReceiptData,
  printerOverride?: PrinterSettings,
  options: { saveLast?: boolean } = {}
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const printer = printerOverride ?? loadPrinterSettings()
  if (options.saveLast !== false) saveLastReceipt(data)
  const html = renderReceiptHtml(data, printer)
  return printHtmlDocument(html)
}

// Prints an already rendered receipt HTML (used by the in-app print window).
export function printHtml(html: string): boolean {
  return printHtmlDocument(html)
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
