'use client'

import Modal from '@/components/ui/modal'
import { Button } from '@/components/ui/field'

interface ReceiptPreviewProps {
  open: boolean
  onClose: () => void
  html: string
  onPrint: () => void
}

// Small in-app "print window" that shows the receipt exactly as it would be
// printed on the thermal receipt printer (58mm paper by default).
export default function ReceiptPreview({ open, onClose, html, onPrint }: ReceiptPreviewProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Raseed Preview"
      subtitle="Thermal receipt window"
      maxWidth="max-w-md"
      footer={
        <>
          <Button type="button" onClick={onPrint}>
            Print
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Band Karo
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4 p-2">
        <div className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <iframe
            srcDoc={html}
            title="Receipt preview"
            className="block h-[420px] w-full border-0 bg-white"
          />
        </div>
        <p className="text-center text-[11px] text-slate-500">
          Test window me dikhaya gaya raseed. Print dabane par asal printer par nikalegi.
        </p>
      </div>
    </Modal>
  )
}
