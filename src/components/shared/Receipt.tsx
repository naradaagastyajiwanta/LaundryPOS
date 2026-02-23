'use client';

import { forwardRef, useEffect, useState } from 'react';
import type { Order, AppSettings } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils/format';
import { generateOrderQR } from '@/lib/utils/qrcode-utils';

interface ReceiptProps {
  order: Order;
  settings: AppSettings;
}

const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
  ({ order, settings }, ref) => {
    const [qrDataUrl, setQrDataUrl] = useState<string>('');

    useEffect(() => {
      generateOrderQR(order.id, order.order_number).then(setQrDataUrl);
    }, [order.id, order.order_number]);

    return (
      <div
        ref={ref}
        className="print-area mx-auto w-[300px] bg-white p-4 text-xs text-black"
      >
        {/* Store Header */}
        <div className="mb-3 text-center">
          <h2 className="text-sm font-bold">{settings.store_name || 'LaundryPOS'}</h2>
          {settings.store_address && (
            <p className="text-[10px]">{settings.store_address}</p>
          )}
          {settings.store_phone && (
            <p className="text-[10px]">Tel: {settings.store_phone}</p>
          )}
        </div>

        <div className="mb-2 border-t border-dashed border-black" />

        {/* Order Info */}
        <div className="mb-2 space-y-0.5">
          <div className="flex justify-between">
            <span>No:</span>
            <span className="font-semibold">{order.order_number}</span>
          </div>
          <div className="flex justify-between">
            <span>Tanggal:</span>
            <span>{formatDateTime(order.created_at)}</span>
          </div>
          {order.customer && (
            <>
              <div className="flex justify-between">
                <span>Pelanggan:</span>
                <span>{order.customer.name}</span>
              </div>
              {order.customer.phone && (
                <div className="flex justify-between">
                  <span>Telp:</span>
                  <span>{order.customer.phone}</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="mb-2 border-t border-dashed border-black" />

        {/* Items */}
        <table className="mb-2 w-full">
          <thead>
            <tr className="border-b border-dashed border-black">
              <th className="pb-1 text-left">Item</th>
              <th className="pb-1 text-right">Qty</th>
              <th className="pb-1 text-right">Harga</th>
              <th className="pb-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="py-0.5 pr-1">
                  {item.service?.name || 'Layanan'}
                </td>
                <td className="py-0.5 text-right">
                  {item.weight ? `${item.weight}kg` : item.quantity}
                </td>
                <td className="py-0.5 text-right">
                  {formatCurrency(item.unit_price)}
                </td>
                <td className="py-0.5 text-right">
                  {formatCurrency(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mb-2 border-t border-dashed border-black" />

        {/* Totals */}
        <div className="mb-2 space-y-0.5">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          {order.discount_amount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Diskon:</span>
              <span>-{formatCurrency(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold">
            <span>TOTAL:</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
          {order.paid_amount > 0 && (
            <div className="flex justify-between">
              <span>Dibayar:</span>
              <span>{formatCurrency(order.paid_amount)}</span>
            </div>
          )}
          {order.paid_amount > order.total && (
            <div className="flex justify-between">
              <span>Kembalian:</span>
              <span>{formatCurrency(order.paid_amount - order.total)}</span>
            </div>
          )}
          {order.payment_method && (
            <div className="flex justify-between">
              <span>Metode:</span>
              <span className="uppercase">{order.payment_method}</span>
            </div>
          )}
        </div>

        <div className="mb-2 border-t border-dashed border-black" />

        {/* QR Code */}
        {qrDataUrl && (
          <div className="mb-2 flex justify-center">
            <img src={qrDataUrl} alt="Order QR" className="h-[100px] w-[100px]" />
          </div>
        )}

        {/* Footer */}
        <div className="text-center">
          {settings.receipt_footer && (
            <p className="mb-1 text-[10px]">{settings.receipt_footer}</p>
          )}
          <p className="font-semibold">Terima Kasih</p>
        </div>
      </div>
    );
  }
);

Receipt.displayName = 'Receipt';

export default Receipt;
