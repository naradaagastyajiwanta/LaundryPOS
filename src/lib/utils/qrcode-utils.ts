import QRCode from 'qrcode';

/**
 * Generate a QR code data URL for an order.
 */
export async function generateOrderQR(
  orderId: string,
  orderNumber: string
): Promise<string> {
  const data = JSON.stringify({ order_id: orderId, order_number: orderNumber });
  return QRCode.toDataURL(data, {
    width: 150,
    margin: 1,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });
}

/**
 * Parse QR code content back to order data.
 */
export function parseOrderQR(
  content: string
): { order_id: string; order_number: string } | null {
  try {
    const parsed = JSON.parse(content);
    if (parsed.order_id && parsed.order_number) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
